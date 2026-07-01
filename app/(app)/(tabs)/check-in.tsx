import { useState, useMemo } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CategoryList, UnitList, ConditionList, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { useTransactions } from '@/hooks/use-transactions';
import { useProjects } from '@/hooks/use-projects';
import { useAuthStore } from '@/stores/auth-store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { Card } from '@/components/ui/card';
import { QRScanner } from '@/components/qr-scanner';
import type { Material } from '@/lib/supabase';

const schema = z.object({
  name:                z.string().min(1, 'Material name is required'),
  category:            z.string().min(1, 'Category is required'),
  material_type:       z.enum(['DURABLE', 'CONSUMABLE']),
  tracking_type:       z.enum(['NONE', 'GPS_TRACKER']),
  unit:                z.string().min(1, 'Unit is required'),
  quantity:            z.coerce.number().positive('Quantity must be greater than 0'),
  location:            z.string().optional(),
  condition:           z.string().min(1, 'Condition is required'),
  low_stock_threshold: z.coerce.number().min(0),
  notes:               z.string().optional(),
  project_id:          z.string().optional(),
  description:         z.string().optional(),
});

type FormData = z.infer<typeof schema>;

type Mode = 'manual' | 'camera' | 'restock';

export default function CheckInScreen() {
  const C = useTheme();
  const router = useRouter();
  const { materials, createMaterial, getMaterial, updateQuantity } = useMaterials();
  const { logTransaction }  = useTransactions();
  const { activeProjects }  = useProjects();
  const user = useAuthStore((s) => s.user);

  const [mode, setMode]                   = useState<Mode>('manual');
  const [submitting, setSubmitting]       = useState(false);
  const [existingMaterial, setExistingMaterial] = useState<Material | null>(null);
  const [restockQty, setRestockQty]       = useState('1');
  const [restockNotes, setRestockNotes]   = useState('');
  const [dismissedFuzzy, setDismissedFuzzy] = useState(false);

  const { control, handleSubmit, formState: { errors }, setValue, reset } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { material_type: 'DURABLE', tracking_type: 'NONE', quantity: 1, low_stock_threshold: 5, condition: 'new' },
  });

  const nameValue = useWatch({ control, name: 'name' }) ?? '';

  const activeMaterials = useMemo(() => materials.filter((m) => !m.is_deleted), [materials]);

  // Fuzzy matches for "Did you mean?" panel
  const fuzzyMatches = useMemo(() => {
    if (nameValue.length < 3 || dismissedFuzzy) return [];
    const q = nameValue.toLowerCase();
    return activeMaterials.filter((m) => m.name.toLowerCase().includes(q)).slice(0, 3);
  }, [nameValue, activeMaterials, dismissedFuzzy]);

  async function handleQRScan(data: string) {
    try {
      const parsed = JSON.parse(data);
      if (parsed.id) {
        // Existing material QR — find it and go to restock flow
        const mat = await getMaterial(parsed.id);
        if (mat) {
          setExistingMaterial(mat);
          setRestockQty('1');
          setRestockNotes('');
          setMode('restock');
          return;
        }
        Alert.alert('Not Found', 'This QR code was not found in inventory. You can create a new item below.');
      }
      // No id field — pre-fill name from QR data
      if (parsed.name) setValue('name', parsed.name);
    } catch {}
    setMode('manual');
  }

  async function handleRestock() {
    if (!existingMaterial || !user) return;
    const qty = parseFloat(restockQty);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a quantity greater than 0.');
      return;
    }
    setSubmitting(true);
    try {
      const before = existingMaterial.available_quantity;
      const after  = before + qty;
      await updateQuantity(existingMaterial.id, 'RESTOCK', qty);
      await logTransaction({
        material_id: existingMaterial.id,
        project_id: null,
        action: 'CHECK_IN',
        quantity: qty,
        notes: restockNotes || null,
        before_quantity: before,
        after_quantity: after,
      });
      Alert.alert(
        'Quantity Added ✅',
        `Added ${qty} ${existingMaterial.unit} to "${existingMaterial.name}". New available: ${after}.`,
        [{ text: 'Done', onPress: () => { setMode('manual'); setExistingMaterial(null); } }]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to add quantity. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmit(data: FormData) {
    if (!user) return;
    setSubmitting(true);
    try {
      const qrCodeId = `MAT-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      const material = await createMaterial({
        name: data.name, category: data.category, description: data.description ?? null,
        unit: data.unit, material_type: data.material_type, tracking_type: data.tracking_type,
        trak4_device_id: null, last_seen_lat: null, last_seen_lng: null, last_seen_at: null,
        total_quantity: data.quantity, available_quantity: data.quantity, checked_out_quantity: 0,
        low_stock_threshold: data.low_stock_threshold, location: data.location ?? null,
        condition: data.condition as Material['condition'], qr_code_url: null,
        qr_code_id: qrCodeId, added_by: user.id,
      });
      await logTransaction({
        material_id: material.id, project_id: data.project_id ?? null,
        action: 'CHECK_IN', quantity: data.quantity,
        notes: data.notes ?? null, before_quantity: 0, after_quantity: data.quantity,
      });
      reset();
      setDismissedFuzzy(false);
      router.push(`/(app)/check-in/success?materialId=${material.id}&qrId=${qrCodeId}&name=${encodeURIComponent(data.name)}`);
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to add material. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Camera / QR scan mode ──────────────────────────────────────────────────
  if (mode === 'camera') {
    return (
      <View style={{ flex: 1 }}>
        <QRScanner
          onScan={handleQRScan}
          onClose={() => setMode('manual')}
          label="Scan existing QR — finds the item and adds quantity"
        />
      </View>
    );
  }

  // ── Restock existing material ──────────────────────────────────────────────
  if (mode === 'restock' && existingMaterial) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.background }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 20, paddingHorizontal: 20 }}>
          <Pressable onPress={() => { setMode('manual'); setExistingMaterial(null); }} style={{ marginBottom: 12 }}>
            <Text style={{ color: '#ffffff90', fontWeight: '600', fontSize: 13 }}>← Back</Text>
          </Pressable>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>Add to Existing Item</Text>
          <Text style={{ fontSize: 13, color: '#ffffff70', marginTop: 4 }}>Increase quantity of an existing material</Text>
        </View>

        <View style={{ padding: 20, gap: 16 }}>
          <Card>
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: C.textPrimary }}>{existingMaterial.name}</Text>
              <Text style={{ fontSize: 13, color: C.textMuted }}>{existingMaterial.category}</Text>
              <View style={{ flexDirection: 'row', gap: 20, marginTop: 8 }}>
                {[
                  { label: 'Available',   value: existingMaterial.available_quantity  },
                  { label: 'Checked Out', value: existingMaterial.checked_out_quantity },
                  { label: 'Total',       value: existingMaterial.total_quantity       },
                ].map((s) => (
                  <View key={s.label}>
                    <Text style={{ fontSize: 20, fontWeight: '800', color: C.textPrimary }}>{s.value}</Text>
                    <Text style={{ fontSize: 11, color: C.textMuted }}>{s.label}</Text>
                    <Text style={{ fontSize: 11, color: C.textMuted }}>{existingMaterial.unit}</Text>
                  </View>
                ))}
              </View>
            </View>
          </Card>

          <Input
            label="Quantity to Add *"
            value={restockQty}
            onChangeText={setRestockQty}
            keyboardType="numeric"
            placeholder="1"
          />
          <Input
            label="Notes (optional)"
            value={restockNotes}
            onChangeText={setRestockNotes}
            placeholder="Any relevant notes..."
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />

          <View style={{ marginTop: 8, paddingBottom: 32 }}>
            <Button
              label="Add Quantity"
              onPress={handleRestock}
              loading={submitting}
              fullWidth
              size="lg"
            />
          </View>
        </View>
      </ScrollView>
    );
  }

  // ── Manual entry (new material) ────────────────────────────────────────────
  const projectOptions = [
    { label: 'None', value: '' },
    ...activeProjects.map((p) => ({
      label: p.job_number ? `[${p.job_number}] ${p.project_name}` : p.project_name,
      value: p.id,
    })),
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled" style={{ backgroundColor: C.background }}>
        {/* Header */}
        <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 20, paddingHorizontal: 20 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>Check In Material</Text>
          <Text style={{ fontSize: 13, color: '#ffffff70', marginTop: 4 }}>Add new inventory to the system</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            {(['manual', 'camera'] as const).map((m) => (
              <Pressable key={m} onPress={() => setMode(m)}
                style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8,
                  backgroundColor: mode === m ? C.orange : 'rgba(255,255,255,0.15)' }}>
                <Text style={{ color: mode === m ? C.background : '#fff', fontWeight: '600', fontSize: 13 }}>
                  {m === 'manual' ? '✏️ Manual Entry' : '📷 Scan QR'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ padding: 20, gap: 16 }}>
          {/* Name field + fuzzy match panel */}
          <View style={{ gap: 0 }}>
            <Controller control={control} name="name" render={({ field: { onChange, value } }) => (
              <Input
                label="1. Material Name *"
                value={value}
                onChangeText={(t) => { onChange(t); setDismissedFuzzy(false); }}
                placeholder="e.g. Extension Ladder 24ft"
                error={errors.name?.message}
              />
            )} />

            {/* "Did you mean?" fuzzy matches */}
            {fuzzyMatches.length > 0 && (
              <View style={{
                backgroundColor: C.surface, borderRadius: Radius.md,
                borderWidth: 1, borderColor: C.border, marginTop: 8, overflow: 'hidden',
              }}>
                <View style={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: C.textMuted }}>
                    EXISTING ITEMS — DID YOU MEAN?
                  </Text>
                </View>
                {fuzzyMatches.map((m) => (
                  <Pressable
                    key={m.id}
                    onPress={() => { setExistingMaterial(m); setRestockQty('1'); setRestockNotes(''); setMode('restock'); }}
                    style={({ pressed }) => ({
                      flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12,
                      paddingVertical: 10, gap: 10,
                      backgroundColor: pressed ? C.border : 'transparent',
                      borderTopWidth: 1, borderTopColor: C.border,
                    })}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary }}>{m.name}</Text>
                      <Text style={{ fontSize: 12, color: C.textMuted }}>{m.category} · {m.available_quantity} {m.unit} available</Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: C.textPrimary }}>Add to this →</Text>
                  </Pressable>
                ))}
                <Pressable
                  onPress={() => setDismissedFuzzy(true)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 12, paddingVertical: 10,
                    borderTopWidth: 1, borderTopColor: C.border,
                    backgroundColor: pressed ? C.border : 'transparent',
                  })}
                >
                  <Text style={{ fontSize: 13, color: C.textMuted, fontWeight: '600' }}>
                    None of these — create new item
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          <Controller control={control} name="category" render={({ field: { onChange, value } }) => (
            <Select label="2. Category *" value={value} options={CategoryList} onSelect={onChange}
              placeholder="Select category..." error={errors.category?.message} />
          )} />
          <Controller control={control} name="material_type" render={({ field: { onChange, value } }) => (
            <Toggle label="3. Material Type *" value={value}
              options={[{ label: '🔧 Durable', value: 'DURABLE' }, { label: '📦 Consumable', value: 'CONSUMABLE' }]}
              onSelect={onChange} />
          )} />
          <Controller control={control} name="tracking_type" render={({ field: { onChange, value } }) => (
            <Toggle label="4. Tracking Type *" value={value}
              options={[{ label: 'None', value: 'NONE' }, { label: 'GPS Tracker', value: 'GPS_TRACKER' }]}
              onSelect={onChange} />
          )} />
          <Controller control={control} name="unit" render={({ field: { onChange, value } }) => (
            <Select label="5. Unit Type *" value={value} options={UnitList} onSelect={onChange}
              placeholder="Select unit..." error={errors.unit?.message} />
          )} />
          <Controller control={control} name="quantity" render={({ field: { onChange, value } }) => (
            <Input label="6. Quantity Being Added *" value={String(value)} onChangeText={onChange}
              placeholder="0" keyboardType="numeric" error={errors.quantity?.message} />
          )} />
          <Controller control={control} name="location" render={({ field: { onChange, value } }) => (
            <Input label="7. Storage Location" value={value} onChangeText={onChange}
              placeholder="e.g. Warehouse A, Truck 3, Job Site" />
          )} />
          <Controller control={control} name="condition" render={({ field: { onChange, value } }) => (
            <Select label="8. Condition *" value={value} options={ConditionList} onSelect={onChange}
              placeholder="Select condition..." error={errors.condition?.message} />
          )} />
          <Controller control={control} name="low_stock_threshold" render={({ field: { onChange, value } }) => (
            <Input label="9. Low Stock Alert Threshold" value={String(value)} onChangeText={onChange}
              placeholder="5" keyboardType="numeric"
              hint="Alert when available quantity falls below this number" />
          )} />
          <Controller control={control} name="notes" render={({ field: { onChange, value } }) => (
            <Input label="10. Notes (optional)" value={value} onChangeText={onChange}
              placeholder="Any relevant notes..." multiline numberOfLines={3}
              style={{ minHeight: 80, textAlignVertical: 'top' }} />
          )} />
          {activeProjects.length > 0 && (
            <Controller control={control} name="project_id" render={({ field: { onChange, value } }) => (
              <Select label="11. Assign to Project (optional)" value={value ?? ''} options={projectOptions}
                onSelect={onChange} placeholder="No project selected" />
            )} />
          )}
          <View style={{ marginTop: 8, paddingBottom: 32 }}>
            <Button label="Log Material & Generate QR" onPress={handleSubmit(onSubmit as any)}
              loading={submitting} fullWidth size="lg" />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
