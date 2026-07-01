import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PieChart } from 'react-native-chart-kit';
import { useWindowDimensions } from 'react-native';
import { format } from 'date-fns';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { useTransactions } from '@/hooks/use-transactions';
import { useAuthStore } from '@/stores/auth-store';
import { QRDisplay } from '@/components/qr-display';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TransactionRow } from '@/components/transaction-row';
import { Card } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { Material } from '@/lib/supabase';
import type { TransactionWithDetails } from '@/hooks/use-transactions';

export default function MaterialDetailScreen() {
  const C = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isAdmin = useAuthStore((s) => s.isAdmin);
  const { getMaterial, updateMaterial, softDeleteMaterial } = useMaterials();
  const { getMaterialTransactions }         = useTransactions();

  const [material, setMaterial]         = useState<Material | null>(null);
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [loading, setLoading]           = useState(true);
  const [trackerId, setTrackerId]       = useState('');
  const [savingTracker, setSavingTracker] = useState(false);

  useEffect(() => { load(); }, [id]);

  async function load() {
    setLoading(true);
    const [mat, txns] = await Promise.all([getMaterial(id), getMaterialTransactions(id)]);
    setMaterial(mat);
    setTrackerId(mat?.trak4_device_id ?? '');
    setTransactions(txns); setLoading(false);
  }

  function handleDelete() {
    Alert.alert('Delete Material', `Are you sure you want to remove "${material?.name}" from inventory? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => { await softDeleteMaterial(id); router.back(); } },
      ]
    );
  }

  async function handleSaveTracker() {
    if (!material) return;
    setSavingTracker(true);
    try {
      const nextTrackerId = trackerId.trim() || null;
      await updateMaterial(material.id, {
        tracking_type: 'GPS_TRACKER',
        trak4_device_id: nextTrackerId,
      });
      setMaterial({ ...material, tracking_type: 'GPS_TRACKER', trak4_device_id: nextTrackerId });
      Alert.alert('GPS Tracker Linked', nextTrackerId ? 'The Trak-4 device ID was saved.' : 'The tracker link was cleared.');
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Could not save the tracker ID.');
    } finally {
      setSavingTracker(false);
    }
  }

  if (loading) return <LoadingSpinner message="Loading material..." />;
  if (!material) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background }}>
      <Text style={{ color: C.textMuted }}>Material not found</Text>
    </View>
  );

  const isLowStock = material.available_quantity <= material.low_stock_threshold;
  const hasGpsTracker = material.tracking_type === 'GPS_TRACKER';
  const lastSeenAt = material.last_seen_at ? new Date(material.last_seen_at) : null;
  const isGpsStale = hasGpsTracker && (!lastSeenAt || Date.now() - lastSeenAt.getTime() > 24 * 60 * 60 * 1000);

  // Active checkouts — most recent CHECK_OUT transactions
  const activeCheckouts = transactions.filter((t) => t.action === 'CHECK_OUT').slice(0, 5);

  const chartData = [
    { name: 'Available',   population: Math.max(0, material.available_quantity),  color: C.success,      legendFontColor: C.textSecondary, legendFontSize: 13 },
    { name: 'Checked Out', population: Math.max(0, material.checked_out_quantity), color: C.textPrimary,  legendFontColor: C.textSecondary, legendFontSize: 13 },
  ].filter((d) => d.population > 0);

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}>
      {/* Info header */}
      <View style={{ backgroundColor: C.navy, padding: 20, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff', flex: 1, lineHeight: 28 }}>{material.name}</Text>
          {isLowStock && <Badge variant="low_stock" />}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Badge variant={material.material_type.toLowerCase()} />
          {hasGpsTracker && <Badge variant={isGpsStale ? 'gps_stale' : 'gps_active'} />}
          <Badge variant={material.category.toLowerCase().replace(/ /g, '_')} label={material.category} />
          {material.condition && <Badge variant={material.condition} />}
        </View>
        {material.location && <Text style={{ color: '#ffffff80', fontSize: 13 }}>📍 {material.location}</Text>}
        {hasGpsTracker && material.last_seen_lat !== null && material.last_seen_lng !== null && (
          <Text style={{ color: isGpsStale ? '#ffffff70' : '#ffffff90', fontSize: 13 }}>
            {isGpsStale ? '○' : '●'} GPS {material.last_seen_lat.toFixed(5)}, {material.last_seen_lng.toFixed(5)}
          </Text>
        )}
        {material.qr_code_id && <Text style={{ color: '#ffffff50', fontSize: 12, fontFamily: 'monospace' }}>{material.qr_code_id}</Text>}
      </View>

      <View style={{ padding: 16, gap: 14 }}>
        {/* Quantity stats */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            {[
              { label: 'Available',   value: material.available_quantity,  color: isLowStock ? C.error : C.success },
              { label: 'Checked Out', value: material.checked_out_quantity, color: C.textPrimary },
              { label: 'Total',       value: material.total_quantity,       color: C.textPrimary },
            ].map((s) => (
              <View key={s.label} style={{ alignItems: 'center', gap: 4 }}>
                <Text style={{ fontSize: 28, fontWeight: '800', color: s.color, fontVariant: ['tabular-nums'] }}>{s.value}</Text>
                <Text style={{ fontSize: 11, color: C.textMuted }}>{s.label}</Text>
                <Text style={{ fontSize: 11, color: C.textMuted }}>{material.unit}</Text>
              </View>
            ))}
          </View>
          {material.low_stock_threshold > 0 && (
            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border }}>
              <Text style={{ fontSize: 12, color: C.textMuted }}>
                🔔 Low stock alert at {material.low_stock_threshold} {material.unit}
              </Text>
            </View>
          )}
        </Card>

        {/* Active checkouts — which units are out, to which site */}
        {activeCheckouts.length > 0 && (
          <View>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 8 }}>
              Recent Check-Outs ({material.checked_out_quantity} {material.unit} currently out)
            </Text>
            <Card padding={12}>
              {activeCheckouts.map((tx, idx) => {
                const checkedOutBy = tx.notes
                  ? tx.notes.match(/Checked out by:\s*([^.]+)/)?.[1]?.trim()
                  : null;
                return (
                  <View key={tx.id} style={{
                    paddingVertical: 10,
                    borderTopWidth: idx > 0 ? 1 : 0,
                    borderTopColor: C.border,
                    gap: 4,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary }}>
                        {tx.quantity} {material.unit} checked out
                      </Text>
                      <Text style={{ fontSize: 12, color: C.textMuted }}>
                        {format(new Date(tx.timestamp), 'MMM d, yyyy')}
                      </Text>
                    </View>
                    {tx.project?.project_name && (
                      <Text style={{ fontSize: 13, color: C.textSecondary }}>
                        🏗️ {tx.project.project_name}
                      </Text>
                    )}
                    {checkedOutBy && (
                      <Text style={{ fontSize: 12, color: C.textMuted }}>
                        👤 {checkedOutBy}
                      </Text>
                    )}
                  </View>
                );
              })}
            </Card>
          </View>
        )}

        {/* Pie chart */}
        {chartData.length > 0 && (
          <Card>
            <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 8 }}>Availability</Text>
            <PieChart
              data={chartData} width={width - 64} height={160}
              chartConfig={{ color: () => C.textPrimary, backgroundColor: C.surface, backgroundGradientFrom: C.surface, backgroundGradientTo: C.surface }}
              accessor="population" backgroundColor="transparent" paddingLeft="8" hasLegend absolute />
          </Card>
        )}

        {/* QR Code */}
        <Card>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 12 }}>QR Code</Text>
          <QRDisplay material={material} size={140} />
        </Card>

        {/* GPS tracker */}
        {hasGpsTracker && (
          <Card>
            <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 10 }}>GPS Tracker</Text>
            <View style={{ gap: 10 }}>
              <View style={{
                borderWidth: 1,
                borderColor: isGpsStale ? C.textMuted : C.success,
                borderRadius: Radius.md,
                padding: 12,
                gap: 4,
                backgroundColor: C.background,
              }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: isGpsStale ? C.textMuted : C.success }}>
                  {isGpsStale ? 'Stale / Offline' : 'Reporting'}
                </Text>
                <Text style={{ fontSize: 12, color: C.textMuted }}>
                  {lastSeenAt ? `Last seen ${format(lastSeenAt, 'MMM d, yyyy h:mm a')}` : 'No location report received yet'}
                </Text>
                {material.last_seen_lat !== null && material.last_seen_lng !== null && (
                  <Text selectable style={{ fontSize: 12, color: C.textPrimary, fontFamily: 'monospace' }}>
                    {material.last_seen_lat.toFixed(6)}, {material.last_seen_lng.toFixed(6)}
                  </Text>
                )}
              </View>
              {isAdmin && (
                <View style={{ gap: 10 }}>
                  <Input
                    label="Trak-4 Device Serial"
                    value={trackerId}
                    onChangeText={setTrackerId}
                    placeholder="Enter device serial number"
                    autoCapitalize="characters"
                  />
                  <Button
                    label="Link GPS Tracker"
                    onPress={handleSaveTracker}
                    loading={savingTracker}
                    fullWidth
                  />
                </View>
              )}
            </View>
          </Card>
        )}

        {/* Details */}
        <Card>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 10 }}>Details</Text>
          <View style={{ gap: 8 }}>
            {[
              { label: 'Unit',         value: material.unit },
              { label: 'Category',     value: material.category },
              { label: 'Date Added',   value: format(new Date(material.date_added), 'MMM d, yyyy') },
              { label: 'Last Updated', value: format(new Date(material.last_updated), 'MMM d, yyyy h:mm a') },
              ...(material.description ? [{ label: 'Description', value: material.description }] : []),
            ].map((row) => (
              <View key={row.label} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Text style={{ fontSize: 13, color: C.textMuted, flex: 1 }}>{row.label}</Text>
                <Text selectable style={{ fontSize: 13, fontWeight: '500', color: C.textPrimary, flex: 2, textAlign: 'right' }}>{row.value}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* Quick actions */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => router.push(`/(app)/check-out?materialId=${material.id}` as any)}
            style={({ pressed }) => ({
              flex: 1, backgroundColor: C.navy, borderRadius: Radius.md,
              padding: 14, alignItems: 'center', gap: 4, opacity: pressed ? 0.85 : 1,
            })}>
            <Text style={{ fontSize: 20 }}>📤</Text>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Check Out</Text>
          </Pressable>
          <Pressable onPress={() => router.push(`/(app)/check-out?materialId=${material.id}&action=RETURN` as any)}
            style={({ pressed }) => ({
              flex: 1, backgroundColor: C.navy, borderRadius: Radius.md,
              padding: 14, alignItems: 'center', gap: 4, opacity: pressed ? 0.85 : 1,
              borderWidth: 1.5, borderColor: C.border,
            })}>
            <Text style={{ fontSize: 20 }}>↩️</Text>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Return</Text>
          </Pressable>
        </View>

        {/* Transaction history */}
        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 8 }}>
            Transaction History ({transactions.length})
          </Text>
          <Card padding={12}>
            {transactions.length === 0 ? (
              <Text style={{ color: C.textMuted, fontSize: 14, textAlign: 'center', padding: 16 }}>
                No transactions recorded yet
              </Text>
            ) : (
              transactions.map((tx) => <TransactionRow key={tx.id} transaction={tx} />)
            )}
          </Card>
        </View>

        {/* Admin: delete */}
        {isAdmin && (
          <Pressable onPress={handleDelete}
            style={({ pressed }) => ({
              backgroundColor: C.errorLight, borderRadius: Radius.md, padding: 14,
              alignItems: 'center', borderWidth: 1, borderColor: C.error + '30',
              opacity: pressed ? 0.8 : 1, marginBottom: 32,
            })}>
            <Text style={{ color: C.error, fontWeight: '700', fontSize: 14 }}>🗑️ Remove from Inventory</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
