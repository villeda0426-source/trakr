import { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, FlatList, Pressable, Platform, Alert } from 'react-native';
import { format } from 'date-fns';
import { ActionColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTransactions } from '@/hooks/use-transactions';
import { TransactionRow } from '@/components/transaction-row';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { TransactionWithDetails } from '@/hooks/use-transactions';

const ACTION_FILTERS = ['All', 'CHECK_IN', 'CHECK_OUT', 'RETURN', 'ADJUST', 'RESTOCK'];

export default function InventoryLogScreen() {
  const C = useTheme();
  const { getAllTransactions } = useTransactions();
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [loading, setLoading]           = useState(true);
  const [actionFilter, setActionFilter] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    const txns = await getAllTransactions(actionFilter !== 'All' ? { action: actionFilter } : undefined);
    setTransactions(txns);
    setLoading(false);
  }, [actionFilter]);

  useEffect(() => { load(); }, [load]);

  function exportCSV() {
    const header = 'Date,Action,Material,Category,Quantity,Before,After,Project,User,Notes';
    const rows = transactions.map((tx) => [
      format(new Date(tx.timestamp), 'yyyy-MM-dd HH:mm:ss'), tx.action,
      `"${tx.material?.name ?? ''}"`, `"${tx.material?.category ?? ''}"`,
      tx.quantity, tx.before_quantity, tx.after_quantity,
      `"${tx.project?.project_name ?? ''}"`,
      `"${tx.user?.full_name ?? tx.user?.email ?? ''}"`,
      `"${tx.notes ?? ''}"`,
    ].join(','));
    const csv = [header, ...rows].join('\n');
    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `inventory-log-${format(new Date(), 'yyyy-MM-dd')}.csv`; a.click();
    } else {
      Alert.alert('Export', 'CSV export is available on the web version of the app.');
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      <View style={{ backgroundColor: C.navy, paddingTop: 16, paddingBottom: 16, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#fff' }}>Inventory Log</Text>
          <Pressable onPress={exportCSV} style={{ backgroundColor: C.orange, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>📥 Export CSV</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {ACTION_FILTERS.map((f) => {
            const active = actionFilter === f;
            return (
              <Pressable key={f} onPress={() => setActionFilter(f)}
                style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: Radius.full,
                  backgroundColor: active ? C.orange : 'rgba(255,255,255,0.15)' }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#fff' }}>
                  {f === 'All' ? 'All Actions' : f.replace('_', ' ')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <LoadingSpinner message="Loading transactions..." />
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <View style={{ paddingHorizontal: 12 }}><TransactionRow transaction={item} /></View>}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 32 }}
          contentInsetAdjustmentBehavior="automatic"
          ListHeaderComponent={
            <Text style={{ fontSize: 13, color: C.textMuted, padding: 12 }}>
              {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
            </Text>
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60, gap: 8 }}>
              <Text style={{ fontSize: 36 }}>📋</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: C.textPrimary }}>No transactions</Text>
              <Text style={{ fontSize: 13, color: C.textMuted }}>Start by checking in materials</Text>
            </View>
          }
        />
      )}
    </View>
  );
}
