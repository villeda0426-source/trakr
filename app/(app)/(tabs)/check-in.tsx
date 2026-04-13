import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CategoryList, UnitList, ConditionList } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { useTransactions } from '@/hooks/use-transactions';
import { useProjects } from '@/hooks/use-projects';
import { useAuthStore } from '@/stores/auth-store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import { QRScanner } from '@/components/qr-scanner';
import type { Material } from '@/lib/supabase';

const schema = z.object({
  name:                z.string().min(1, 'Material name is required'),
  category:            z.string().min(1, 'Category is required'),
  material_type:       z.enum(['DURABLE', 'CONSUMABLE']),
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

export default function CheckInScreen() {
  const C = useTheme();
  const router = useRouter();
  const { createMaterial } = useMaterials();
  const { logTransaction }  = useTransactions();
  const { activeProjects }  = useProjects();
  const user = useAuthStore((s) => s.user);

  const [mode, setMode]           = useState<'manual' | 'camera'>('manual');
  const [submitting, setSubmitting] = useState(false);

  const { control, handleSubmit, formState: { errors }, setValue, reset } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { material_type: 'DURABLE', quantity: 1, low_stock_threshold: 5, condition: 'new' },
  });

  function handleQRScan(data: string) {
    try {
      const parsed = JSON.parse(data);
      if (parsed.name) setValue('name', parsed.name);
    } catch {}
    setMode('manual');
  }

  async function onSubmit(data: FormData) {
    if (!user) return;
    setSubmitting(true);
    try {
      const qrCodeId = `MAT-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      const material = await createMaterial({
        name: data.name, category: data.category, description: data.description ?? null,
        unit: data.unit, material_type: data.material_type,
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
      router.push(`/(app)/check-in/success?materialId=${material.id}&qrId=${qrCodeId}&name=${encodeURIComponent(data.name)}`);
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to add material. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (mode === 'camera') {
    return (
      <View style={{ flex: 1 }}>
        <QRScanner onScan={handleQRScan} onClose={() => setMode('manual')} label="Scan existing QR code to pre-fill material info" />
      </View>
    );
  }

  const projectOptions = [
    { label: 'None', value: '' },
    ...activeProjects.map((p) => ({ label: p.project_name, value: p.id })),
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
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>
                  {m === 'manual' ? '✏️ Manual Entry' : '📷 Scan QR'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ padding: 20, gap: 16 }}>
          <Controller control={control} name="name" render={({ field: { onChange, value } }) => (
            <Input label="1. Material Name *" value={value} onChangeText={onChange}
              placeholder="e.g. Extension Ladder 24ft" error={errors.name?.message} />
          )} />
          <Controller control={control} name="category" render={({ field: { onChange, value } }) => (
            <Select label="2. Category *" value={value} options={CategoryList} onSelect={onChange}
              placeholder="Select category..." error={errors.category?.message} />
          )} />
          <Controller control={control} name="material_type" render={({ field: { onChange, value } }) => (
            <Toggle label="3. Material Type *" value={value}
              options={[{ label: '🔧 Durable', value: 'DURABLE' }, { label: '📦 Consumable', value: 'CONSUMABLE' }]}
              onSelect={onChange} />
          )} />
          <Controller control={control} name="unit" render={({ field: { onChange, value } }) => (
            <Select label="4. Unit Type *" value={value} options={UnitList} onSelect={onChange}
              placeholder="Select unit..." error={errors.unit?.message} />
          )} />
          <Controller control={control} name="quantity" render={({ field: { onChange, value } }) => (
            <Input label="5. Quantity Being Added *" value={String(value)} onChangeText={onChange}
              placeholder="0" keyboardType="numeric" error={errors.quantity?.message} />
          )} />
          <Controller control={control} name="location" render={({ field: { onChange, value } }) => (
            <Input label="6. Storage Location" value={value} onChangeText={onChange}
              placeholder="e.g. Warehouse A, Truck 3, Job Site" />
          )} />
          <Controller control={control} name="condition" render={({ field: { onChange, value } }) => (
            <Select label="7. Condition *" value={value} options={ConditionList} onSelect={onChange}
              placeholder="Select condition..." error={errors.condition?.message} />
          )} />
          <Controller control={control} name="low_stock_threshold" render={({ field: { onChange, value } }) => (
            <Input label="8. Low Stock Alert Threshold" value={String(value)} onChangeText={onChange}
              placeholder="5" keyboardType="numeric"
              hint="Alert when available quantity falls below this number" />
          )} />
          <Controller control={control} name="notes" render={({ field: { onChange, value } }) => (
            <Input label="9. Notes (optional)" value={value} onChangeText={onChange}
              placeholder="Any relevant notes..." multiline numberOfLines={3}
              style={{ minHeight: 80, textAlignVertical: 'top' }} />
          )} />
          {activeProjects.length > 0 && (
            <Controller control={control} name="project_id" render={({ field: { onChange, value } }) => (
              <Select label="10. Assign to Project (optional)" value={value ?? ''} options={projectOptions}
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
