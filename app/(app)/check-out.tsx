import { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, TextInput, FlatList, Pressable, Alert } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Radius, ConditionList } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { useTransactions } from '@/hooks/use-transactions';
import { useProjects } from '@/hooks/use-projects';
import { QRScanner } from '@/components/qr-scanner';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Material } from '@/lib/supabase';

type Phase = 'search' | 'scan' | 'form';

export default function CheckOutScreen() {
  const C = useTheme();
  const { materialId, action } = useLocalSearchParams<{ materialId?: string; action?: string }>();
  const isReturn = action === 'RETURN';
  const router = useRouter();

  const { materials, getMaterial, updateQuantity } = useMaterials();
  const { logTransaction }  = useTransactions();
  const { activeProjects }  = useProjects();

  const [phase, setPhase]       = useState<Phase>(materialId ? 'form' : 'search');
  const [selected, setSelected] = useState<Material | null>(null);
  const [query, setQuery]       = useState('');

  const [quantity, setQuantity]             = useState('1');
  const [projectId, setProjectId]           = useState('');
  const [checkedOutBy, setCheckedOutBy]     = useState('');
  const [returnCondition, setReturnCondition] = useState('good');
  const [notes, setNotes]                   = useState('');
  const [quantityError, setQuantityError]   = useState<string | null>(null);
  const [submitting, setSubmitting]         = useState(false);

  const actionLabel = isReturn ? 'Return Material' : 'Check Out Material';
  const themeColor  = C.textPrimary;

  useEffect(() => {
    if (materialId && typeof materialId === 'string') {
      getMaterial(materialId).then((mat) => {
        if (mat) { setSelected(mat); setPhase('form'); }
      });
    }
  }, [materialId]);

  const activeMaterials = useMemo(() => materials.filter((m) => !m.is_deleted), [materials]);

  const searchResults = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return activeMaterials;
    return activeMaterials.filter((m) =>
      m.name.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      (m.location ?? '').toLowerCase().includes(q)
    );
  }, [activeMaterials, query]);

  function pickMaterial(mat: Material) {
    setSelected(mat); setPhase('form'); setQuantity('1'); setQuantityError(null);
  }

  async function handleScan(data: string) {
    try {
      const parsed = JSON.parse(data);
      const mat = await getMaterial(parsed.id);
      if (mat) pickMaterial(mat);
      else Alert.alert('Not Found', 'Could not find this material in the system.');
    } catch {
      Alert.alert('Invalid QR', 'This QR code is not recognized.');
    }
  }

  async function handleSubmit() {
    if (!selected) return;
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) { setQuantityError('Enter a valid quantity'); return; }
    if (!isReturn && qty > selected.available_quantity) {
      setQuantityError(`Only ${selected.available_quantity} ${selected.unit} available`); return;
    }
    if (!isReturn && !checkedOutBy.trim()) {
      Alert.alert('Required', 'Please enter who is checking out this material.'); return;
    }
    setQuantityError(null);
    setSubmitting(true);
    try {
      const txAction = isReturn ? 'RETURN' : 'CHECK_OUT';
      const before   = selected.available_quantity;
      const after    = isReturn ? before + qty : before - qty;
      await updateQuantity(selected.id, txAction as any, qty);
      const noteParts: string[] = [];
      if (!isReturn && checkedOutBy.trim()) noteParts.push(`Checked out by: ${checkedOutBy.trim()}`);
      if (isReturn && returnCondition !== 'good') noteParts.push(`Returned condition: ${returnCondition}`);
      if (notes.trim()) noteParts.push(notes.trim());
      await logTransaction({
        material_id: selected.id, project_id: isReturn ? null : (projectId || null),
        action: txAction as any, quantity: qty,
        notes: noteParts.length > 0 ? noteParts.join('. ') : null,
        before_quantity: before, after_quantity: after,
      });
      const successTitle = isReturn ? 'Returned! ✅' : 'Checked Out! ✅';
      const successMsg   = isReturn
        ? `${qty} ${selected.unit} of "${selected.name}" returned to inventory.`
        : `${qty} ${selected.unit} of "${selected.name}" sent to job site.`;
      Alert.alert(successTitle, successMsg, [{ text: 'Done', onPress: resetForm }]);
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Action failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    if (materialId) { router.back(); return; }
    setSelected(null); setPhase('search'); setQuantity('1'); setProjectId('');
    setCheckedOutBy(''); setNotes(''); setReturnCondition('good'); setQuantityError(null);
  }

  // ── Scan phase ───────────────────────────────────────────────────────────────
  if (phase === 'scan') {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ headerTitle: actionLabel }} />
        <QRScanner onScan={handleScan} onClose={() => setPhase('search')} label="Scan material QR code" />
      </View>
    );
  }

  // ── Search phase ─────────────────────────────────────────────────────────────
  if (phase === 'search') {
    return (
      <View style={{ flex: 1, backgroundColor: C.background }}>
        <Stack.Screen options={{ headerTitle: actionLabel }} />
        <View style={{ backgroundColor: C.surface, padding: 12, borderBottomWidth: 1, borderBottomColor: C.border, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: C.background,
              borderRadius: Radius.md, paddingHorizontal: 12, borderWidth: 1.5, borderColor: C.border }}>
              <Text style={{ fontSize: 16, marginRight: 8 }}>🔍</Text>
              <TextInput value={query} onChangeText={setQuery}
                placeholder="Search by name, category, or location..."
                placeholderTextColor={C.textMuted}
                style={{ flex: 1, color: C.textPrimary, fontSize: 14, paddingVertical: 11 }}
                autoFocus returnKeyType="search" />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Text style={{ color: C.textMuted, fontSize: 14, paddingLeft: 6 }}>✕</Text>
                </Pressable>
              )}
            </View>
            <Pressable onPress={() => setPhase('scan')}
              style={({ pressed }) => ({
                backgroundColor: C.orange, borderRadius: Radius.md, paddingHorizontal: 14,
                alignItems: 'center', justifyContent: 'center', gap: 2, opacity: pressed ? 0.85 : 1,
              })}>
              <Text style={{ fontSize: 18 }}>📷</Text>
              <Text style={{ color: C.background, fontSize: 10, fontWeight: '700' }}>SCAN</Text>
            </Pressable>
          </View>
          <Text style={{ fontSize: 12, color: C.textMuted, paddingLeft: 2 }}>
            {searchResults.length} material{searchResults.length !== 1 ? 's' : ''}
            {query ? ` matching "${query}"` : ' available'}
          </Text>
        </View>

        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12, gap: 8, paddingBottom: 40 }}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const isLowStock = item.available_quantity <= item.low_stock_threshold;
            const noStock    = !isReturn && item.available_quantity <= 0;
            return (
              <Pressable onPress={() => { if (!noStock) pickMaterial(item); }}
                style={({ pressed }) => ({
                  backgroundColor: C.surface, borderRadius: Radius.lg, padding: 14,
                  flexDirection: 'row', alignItems: 'center', gap: 12,
                  opacity: noStock ? 0.4 : pressed ? 0.85 : 1,
                  borderWidth: isLowStock && !noStock ? 1.5 : 0, borderColor: C.error,
                })}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: C.textPrimary, flex: 1 }} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {noStock && <Badge variant="needs_repair" label="No Stock" size="sm" />}
                    {isLowStock && !noStock && <Badge variant="low_stock" size="sm" />}
                  </View>
                  <Text style={{ fontSize: 12, color: C.textMuted }}>{item.category}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 1 }}>
                  <Text style={{ fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'],
                    color: noStock ? C.error : isLowStock ? C.warning : C.textPrimary }}>
                    {item.available_quantity}
                  </Text>
                  <Text style={{ fontSize: 11, color: C.textMuted }}>{item.unit}</Text>
                  <Text style={{ fontSize: 11, color: C.textMuted }}>avail</Text>
                </View>
                <Text style={{ color: C.textMuted, fontSize: 20 }}>›</Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60, gap: 8 }}>
              <Text style={{ fontSize: 40 }}>📦</Text>
              <Text style={{ fontSize: 15, fontWeight: '600', color: C.textPrimary }}>No materials found</Text>
              <Text style={{ fontSize: 13, color: C.textMuted, textAlign: 'center' }}>
                {query ? 'Try a different search term' : 'No active materials in inventory'}
              </Text>
            </View>
          }
        />
      </View>
    );
  }

  // ── Form phase ────────────────────────────────────────────────────────────────
  if (!selected) return null;

  const isLowStock = selected.available_quantity <= selected.low_stock_threshold;
  const projectOptions = [
    { label: 'No Project', value: '' },
    ...activeProjects.map((p) => ({ label: p.project_name, value: p.id })),
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Stack.Screen options={{ headerTitle: actionLabel }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }}
        contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: C.background }}>
        <Card>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: C.textPrimary, flex: 1, lineHeight: 22 }}>
                {selected.name}
              </Text>
              {isLowStock && <Badge variant="low_stock" />}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Badge variant={selected.material_type.toLowerCase()} />
              {selected.condition && <Badge variant={selected.condition} />}
            </View>
            <View style={{ flexDirection: 'row', gap: 20, paddingTop: 4, borderTopWidth: 1, borderTopColor: C.border, marginTop: 4 }}>
              {[
                { label: 'Available',   value: selected.available_quantity,  color: isLowStock ? C.error : C.success },
                { label: 'Checked Out', value: selected.checked_out_quantity, color: C.textPrimary },
                { label: 'Total',       value: selected.total_quantity,       color: C.textPrimary },
              ].map((s) => (
                <View key={s.label} style={{ alignItems: 'center' }}>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: s.color, fontVariant: ['tabular-nums'] }}>{s.value}</Text>
                  <Text style={{ fontSize: 11, color: C.textMuted }}>{s.label}</Text>
                  <Text style={{ fontSize: 11, color: C.textMuted }}>{selected.unit}</Text>
                </View>
              ))}
            </View>
            {!materialId && (
              <Pressable onPress={() => { setSelected(null); setPhase('search'); }} hitSlop={8}>
                <Text style={{ color: themeColor, fontWeight: '600', fontSize: 13 }}>← Choose a different material</Text>
              </Pressable>
            )}
          </View>
        </Card>

        <Input label={isReturn ? 'Quantity to Return *' : 'Quantity to Check Out *'}
          value={quantity} onChangeText={(v) => { setQuantity(v); setQuantityError(null); }}
          keyboardType="decimal-pad" placeholder="1" error={quantityError ?? undefined} />

        {isReturn && (
          <Select label="Condition on Return" value={returnCondition}
            options={ConditionList} onSelect={setReturnCondition} />
        )}

        {!isReturn && (
          <>
            <Select label="Project / Job Site" value={projectId} options={projectOptions}
              onSelect={setProjectId} placeholder="Select project (optional)" />
            <Input label="Checked Out By *" value={checkedOutBy} onChangeText={setCheckedOutBy}
              placeholder="Name of person taking this material"
              autoCapitalize="words" autoCorrect={false} />
          </>
        )}

        <Input label="Notes (optional)" value={notes} onChangeText={setNotes}
          placeholder="Any relevant notes..." multiline numberOfLines={3}
          style={{ minHeight: 72, textAlignVertical: 'top' }} />

        <View style={{ marginTop: 4 }}>
          <Button label={isReturn ? '↩️  Confirm Return' : '📤  Confirm Check Out'}
            onPress={handleSubmit} loading={submitting} fullWidth size="lg"
            variant={isReturn ? 'return' : 'primary'} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
