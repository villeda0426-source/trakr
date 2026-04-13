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
  const { getMaterial, softDeleteMaterial } = useMaterials();
  const { getMaterialTransactions }         = useTransactions();

  const [material, setMaterial]         = useState<Material | null>(null);
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => { load(); }, [id]);

  async function load() {
    setLoading(true);
    const [mat, txns] = await Promise.all([getMaterial(id), getMaterialTransactions(id)]);
    setMaterial(mat); setTransactions(txns); setLoading(false);
  }

  function handleDelete() {
    Alert.alert('Delete Material', `Are you sure you want to remove "${material?.name}" from inventory? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => { await softDeleteMaterial(id); router.back(); } },
      ]
    );
  }

  if (loading) return <LoadingSpinner message="Loading material..." />;
  if (!material) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.background }}>
      <Text style={{ color: C.textMuted }}>Material not found</Text>
    </View>
  );

  const isLowStock = material.available_quantity <= material.low_stock_threshold;
  const chartData = [
    { name: 'Available',   population: Math.max(0, material.available_quantity),  color: C.success,      legendFontColor: C.textSecondary, legendFontSize: 13 },
    { name: 'Checked Out', population: Math.max(0, material.checked_out_quantity), color: C.orange,       legendFontColor: C.textSecondary, legendFontSize: 13 },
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
          <Badge variant={material.category.toLowerCase().replace(/ /g, '_')} label={material.category} />
          {material.condition && <Badge variant={material.condition} />}
        </View>
        {material.location && <Text style={{ color: '#ffffff80', fontSize: 13 }}>📍 {material.location}</Text>}
        {material.qr_code_id && <Text style={{ color: '#ffffff50', fontSize: 12, fontFamily: 'monospace' }}>{material.qr_code_id}</Text>}
      </View>

      <View style={{ padding: 16, gap: 14 }}>
        {/* Quantity stats */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            {[
              { label: 'Available',   value: material.available_quantity,  color: isLowStock ? C.error : C.success },
              { label: 'Checked Out', value: material.checked_out_quantity, color: C.orange },
              { label: 'Total',       value: material.total_quantity,       color: C.navy },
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

        {/* Pie chart */}
        {chartData.length > 0 && (
          <Card>
            <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 8 }}>Availability</Text>
            <PieChart
              data={chartData} width={width - 64} height={160}
              chartConfig={{ color: () => C.navy, backgroundColor: C.surface, backgroundGradientFrom: C.surface, backgroundGradientTo: C.surface }}
              accessor="population" backgroundColor="transparent" paddingLeft="8" hasLegend absolute />
          </Card>
        )}

        {/* QR Code */}
        <Card>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 12 }}>QR Code</Text>
          <QRDisplay material={material} size={140} />
        </Card>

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
              flex: 1, backgroundColor: C.orange, borderRadius: Radius.md,
              padding: 14, alignItems: 'center', gap: 4, opacity: pressed ? 0.85 : 1,
            })}>
            <Text style={{ fontSize: 20 }}>📤</Text>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Check Out</Text>
          </Pressable>
          <Pressable onPress={() => router.push(`/(app)/check-out?materialId=${material.id}&action=RETURN` as any)}
            style={({ pressed }) => ({
              flex: 1, backgroundColor: C.returnColor, borderRadius: Radius.md,
              padding: 14, alignItems: 'center', gap: 4, opacity: pressed ? 0.85 : 1,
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
