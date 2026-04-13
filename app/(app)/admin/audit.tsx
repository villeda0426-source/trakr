import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, Pressable, Platform } from 'react-native';
import { format } from 'date-fns';
import { ActionColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTransactions } from '@/hooks/use-transactions';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { TransactionWithDetails } from '@/hooks/use-transactions';

export default function AuditScreen() {
  const C = useTheme();
  const { getAllTransactions } = useTransactions();
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const txns = await getAllTransactions();
    setTransactions(txns);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, []);

  function exportCSV() {
    const header = 'Timestamp,Action,Material,Category,Qty,Before,After,Project,User,Email,Notes';
    const rows = transactions.map((tx) => [
      format(new Date(tx.timestamp), 'yyyy-MM-dd HH:mm:ss'),
      tx.action,
      `"${tx.material?.name ?? ''}"`,
      `"${tx.material?.category ?? ''}"`,
      tx.quantity,
      tx.before_quantity,
      tx.after_quantity,
      `"${tx.project?.project_name ?? ''}"`,
      `"${tx.user?.full_name ?? ''}"`,
      `"${tx.user?.email ?? ''}"`,
      `"${tx.notes ?? ''}"`,
    ].join(','));
    const csv = [header, ...rows].join('\n');

    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-log-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      a.click();
    }
  }

  if (loading) return <LoadingSpinner message="Loading audit log..." />;

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      {/* Actions bar */}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', padding: 12, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border }}>
        <Pressable
          onPress={exportCSV}
          style={{ backgroundColor: C.orange, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14 }}
        >
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>📥 Export CSV</Text>
        </Pressable>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 32 }}
        contentInsetAdjustmentBehavior="automatic"
        onRefresh={load}
        refreshing={loading}
        ListHeaderComponent={
          <Text style={{ fontSize: 13, color: C.textMuted, padding: 12 }}>
            {transactions.length} total records
          </Text>
        }
        renderItem={({ item: tx }) => {
          const ac = ActionColors[tx.action] ?? { bg: '#F3F4F6', text: C.textSecondary, label: tx.action };
          return (
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: C.border,
                flexDirection: 'row',
                gap: 10,
                alignItems: 'center',
              }}
            >
              <View style={{ backgroundColor: ac.bg, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, minWidth: 72, alignItems: 'center' }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: ac.text }}>{ac.label.toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: C.textPrimary }} numberOfLines={1}>
                  {tx.material?.name ?? '—'}
                </Text>
                <Text style={{ fontSize: 11, color: C.textMuted }}>
                  {format(new Date(tx.timestamp), 'MMM d, yyyy h:mm a')}
                </Text>
                <Text style={{ fontSize: 11, color: C.navyMuted, fontWeight: '500' }}>
                  {tx.user?.full_name ?? tx.user?.email ?? 'Unknown'}
                  {tx.project ? ` • ${tx.project.project_name}` : ''}
                </Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: tx.action === 'CHECK_OUT' ? C.orange : C.success, fontVariant: ['tabular-nums'] }}>
                {tx.action === 'CHECK_OUT' ? '-' : '+'}{tx.quantity}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}
