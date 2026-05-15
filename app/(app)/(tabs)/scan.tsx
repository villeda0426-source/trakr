import { useState } from 'react';
import { View, Text, ScrollView, Alert, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Radius, ConditionList } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { QRScanner } from '@/components/qr-scanner';
import { useMaterials } from '@/hooks/use-materials';
import { useTransactions } from '@/hooks/use-transactions';
import { useProjects } from '@/hooks/use-projects';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Material } from '@/lib/supabase';

type ActionMode = 'CHECK_OUT' | 'RETURN';

export default function ScanScreen() {
  const C = useTheme();
  const router = useRouter();
  const { getMaterial, updateQuantity } = useMaterials();
  const { logTransaction, getLastCheckout } = useTransactions();
  const { activeProjects }  = useProjects();

  const [scanning, setScanning]     = useState(true);
  const [material, setMaterial]     = useState<Material | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>('CHECK_OUT');
  const [quantity, setQuantity]     = useState('1');
  const [projectId, setProjectId]   = useState('');
  const [returnCondition, setReturnCondition] = useState('good');
  const [notes, setNotes]           = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastCheckoutJob, setLastCheckoutJob] = useState<{ project_name: string; job_number: string | null } | null>(null);

  async function handleScan(data: string) {
    setScanning(false);
    try {
      const parsed = JSON.parse(data);
      const mat = await getMaterial(parsed.id);
      if (mat) {
        setMaterial(mat);
        if (mat.checked_out_quantity > 0) {
          const lastTx = await getLastCheckout(mat.id);
          setLastCheckoutJob(lastTx?.project ?? null);
        } else {
          setLastCheckoutJob(null);
        }
      } else {
        Alert.alert('Not Found', 'Could not find this material in the system.');
      }
    } catch {
      Alert.alert('Invalid QR', 'This QR code is not recognized.');
    }
  }

  async function handleAction() {
    if (!material) return;
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) { Alert.alert('Enter a valid quantity'); return; }
    if (actionMode === 'CHECK_OUT' && qty > material.available_quantity) {
      Alert.alert('Insufficient Stock', `Only ${material.available_quantity} ${material.unit} available.`);
      return;
    }
    setSubmitting(true);
    try {
      const before = material.available_quantity;
      const after  = actionMode === 'CHECK_OUT' ? before - qty : before + qty;
      await updateQuantity(material.id, actionMode, qty);
      await logTransaction({ material_id: material.id, project_id: projectId || null, action: actionMode,
        quantity: qty, notes: notes || null, before_quantity: before, after_quantity: after });
      Alert.alert(
        actionMode === 'CHECK_OUT' ? 'Checked Out! ✅' : 'Returned! ✅',
        `${qty} ${material.unit} of "${material.name}" ${actionMode === 'CHECK_OUT' ? 'checked out' : 'returned'} successfully.`,
        [{ text: 'Done', onPress: () => { setMaterial(null); setScanning(true); setQuantity('1'); setNotes(''); setProjectId(''); setLastCheckoutJob(null); } }]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Action failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (scanning) {
    return (
      <View style={{ flex: 1 }}>
        <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>Scan QR Code</Text>
          <Text style={{ fontSize: 13, color: '#ffffff70', marginTop: 4 }}>Check out or return a material</Text>
        </View>
        <QRScanner onScan={handleScan} label="Scan material QR code" />
      </View>
    );
  }

  if (!material) return null;

  const isLowStock = material.available_quantity <= material.low_stock_threshold;
  const projectOptions = [
    { label: 'No Project', value: '' },
    ...activeProjects.map((p) => ({
      label: p.job_number ? `[${p.job_number}] ${p.project_name}` : p.project_name,
      value: p.id,
    })),
  ];

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}>
      <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 20, paddingHorizontal: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>Material Found</Text>
        <Pressable onPress={() => { setMaterial(null); setScanning(true); }} style={{ marginTop: 8 }}>
          <Text style={{ color: '#ffffff90', fontWeight: '600', fontSize: 13 }}>← Scan Different QR</Text>
        </Pressable>
      </View>

      <View style={{ padding: 16, gap: 14 }}>
        <Card>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: C.textPrimary, flex: 1 }}>{material.name}</Text>
              {isLowStock && <Badge variant="low_stock" />}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Badge variant={material.material_type.toLowerCase()} />
              <Badge variant={material.condition ?? 'good'} />
            </View>
            <View style={{ flexDirection: 'row', gap: 20, marginTop: 4 }}>
              {[
                { label: 'Available',   value: material.available_quantity,   color: isLowStock ? C.error : C.textPrimary },
                { label: 'Checked Out', value: material.checked_out_quantity,  color: C.textPrimary },
                { label: 'Total',       value: material.total_quantity,        color: C.textSecondary },
              ].map((s) => (
                <View key={s.label}>
                  <Text style={{ fontSize: 11, color: C.textMuted }}>{s.label}</Text>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: s.color }}>{s.value}</Text>
                  <Text style={{ fontSize: 12, color: C.textMuted }}>{material.unit}</Text>
                </View>
              ))}
            </View>
            {material.location && <Text style={{ fontSize: 13, color: C.textMuted }}>📍 {material.location}</Text>}
          </View>
        </Card>

        {/* Action selector */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {(['CHECK_OUT', 'RETURN'] as ActionMode[]).map((a) => (
            <Pressable key={a} onPress={() => setActionMode(a)}
              style={{ flex: 1, paddingVertical: 14, borderRadius: Radius.md,
                backgroundColor: actionMode === a ? C.navy : C.surface, alignItems: 'center' }}>
              <Text style={{ fontSize: 18 }}>{a === 'CHECK_OUT' ? '↗️' : '↩️'}</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: actionMode === a ? '#fff' : C.textPrimary, marginTop: 4 }}>
                {a === 'CHECK_OUT' ? 'Check Out' : 'Return'}
              </Text>
            </Pressable>
          ))}
        </View>

        {actionMode === 'RETURN' && lastCheckoutJob && (
          <View style={{
            backgroundColor: C.surface, borderRadius: Radius.md,
            borderWidth: 1, borderColor: C.border, padding: 12,
            flexDirection: 'row', alignItems: 'center', gap: 10,
          }}>
            <Text style={{ fontSize: 18 }}>🏗️</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: C.textMuted, letterSpacing: 0.5 }}>
                LAST CHECKED OUT TO
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary, marginTop: 2 }}>
                {lastCheckoutJob.job_number
                  ? `[${lastCheckoutJob.job_number}] ${lastCheckoutJob.project_name}`
                  : lastCheckoutJob.project_name}
              </Text>
            </View>
          </View>
        )}

        <Card>
          <View style={{ gap: 14 }}>
            <Input label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder="1" />
            {actionMode === 'CHECK_OUT' && (
              <Select label="Project / Job Site" value={projectId} options={projectOptions}
                onSelect={setProjectId} placeholder="Select project (optional)" />
            )}
            {actionMode === 'RETURN' && (
              <Select label="Condition on Return" value={returnCondition} options={ConditionList}
                onSelect={setReturnCondition} placeholder="Select condition" />
            )}
            <Input label="Notes (optional)" value={notes} onChangeText={setNotes}
              placeholder="Any relevant notes..." multiline numberOfLines={2}
              style={{ minHeight: 60, textAlignVertical: 'top' }} />
            <Button label={actionMode === 'CHECK_OUT' ? 'Confirm Check Out' : 'Confirm Return'}
              onPress={handleAction} loading={submitting} fullWidth size="lg"
              variant={actionMode === 'RETURN' ? 'return' : 'primary'} />
          </View>
        </Card>

        <Pressable onPress={() => router.push(`/(app)/material/${material.id}`)} style={{ alignItems: 'center', paddingVertical: 12 }}>
          <Text style={{ color: C.textSecondary, fontWeight: '600', fontSize: 14 }}>View Full Material Details →</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
