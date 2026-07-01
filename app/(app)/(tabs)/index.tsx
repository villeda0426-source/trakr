import { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { useTransactions } from '@/hooks/use-transactions';
import { useAuthStore } from '@/stores/auth-store';
import { SummaryCard } from '@/components/summary-card';
import { LowStockBanner } from '@/components/low-stock-banner';
import { TransactionRow } from '@/components/transaction-row';
import { NotificationBell } from '@/components/notification-bell';
import type { TransactionWithDetails } from '@/hooks/use-transactions';

export default function DashboardScreen() {
  const C = useTheme();
  const router = useRouter();
  const { materials, lowStockCount, totalCheckedOut } = useMaterials();
  const { getRecentTransactions } = useTransactions();
  const profile = useAuthStore((s) => s.profile);

  const [recentTxns, setRecentTxns] = useState<TransactionWithDetails[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const activeMaterials = materials.filter((m) => !m.is_deleted);
  const activeProjects = new Set(recentTxns.filter((t) => t.project_id).map((t) => t.project_id)).size;

  const loadRecent = useCallback(async () => {
    const txns = await getRecentTransactions(10);
    setRecentTxns(txns);
  }, []);

  useEffect(() => { loadRecent(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadRecent();
    setRefreshing(false);
  }, [loadRecent]);

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.textPrimary} />}
      style={{ backgroundColor: C.background }}
    >
      {/* Header */}
      <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 24, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ fontSize: 13, color: C.orange, fontWeight: '600' }}>TRAKR</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#fff', marginTop: 2 }}>Tool & Material Tracking</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <NotificationBell />
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: C.background, fontWeight: '700', fontSize: 14 }}>
                {profile?.full_name?.[0]?.toUpperCase() ?? '?'}
              </Text>
            </View>
          </View>
        </View>
        {profile?.full_name && (
          <Text style={{ color: '#ffffff60', fontSize: 13, marginTop: 6 }}>
            Hello, {profile.full_name.split(' ')[0]} 👋
          </Text>
        )}
      </View>

      {/* Inventory quick-access */}
      <Pressable
        onPress={() => router.push('/(app)/(tabs)/search' as any)}
        style={({ pressed }) => ({
          marginHorizontal: 16, marginTop: 16,
          backgroundColor: C.surface,
          borderRadius: 12,
          padding: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          opacity: pressed ? 0.85 : 1,
          borderWidth: 1,
          borderColor: C.border,
        })}
      >
        <Text style={{ fontSize: 22 }}>📋</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary }}>Inventory</Text>
          <Text style={{ fontSize: 12, color: C.textMuted }}>{activeMaterials.length} items tracked</Text>
        </View>
        <Text style={{ color: C.textMuted, fontSize: 20 }}>›</Text>
      </Pressable>

      <View style={{ padding: 16, gap: 16 }}>
        <LowStockBanner count={lowStockCount} />

        {/* Summary cards */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <SummaryCard label="Total Materials" value={activeMaterials.length} icon="📦" color={C.navy} />
          <SummaryCard label="Checked Out"    value={totalCheckedOut}         icon="🔄" color={C.textPrimary} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <SummaryCard label="Low Stock Alerts" value={lowStockCount} icon="⚠️" color={C.error}
            alert={lowStockCount > 0} onPress={() => router.push('/(app)/(tabs)/search' as any)} />
          <SummaryCard label="Active Projects" value={activeProjects} icon="🏗️" color={C.success} />
        </View>

        {/* Quick Actions */}
        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary, marginBottom: 10 }}>
            Quick Actions
          </Text>
          {/* Primary row */}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
            {[
              { label: 'Check In',  sublabel: 'Add to inventory',  icon: '➕',  color: C.success,      route: '/(app)/(tabs)/check-in' },
              { label: 'Check Out', sublabel: 'Send to job site',  icon: '📤',  color: C.navy,         route: '/(app)/check-out' },
            ].map((a) => (
              <Pressable
                key={a.label}
                onPress={() => router.push(a.route as any)}
                style={({ pressed }) => ({
                  flex: 1, backgroundColor: a.color, borderRadius: 14,
                  padding: 16, alignItems: 'center', gap: 4, opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text style={{ fontSize: 28 }}>{a.icon}</Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#fff', textAlign: 'center' }}>{a.label}</Text>
                <Text style={{ fontSize: 11, color: '#ffffff99', textAlign: 'center' }}>{a.sublabel}</Text>
              </Pressable>
            ))}
          </View>
          {/* Secondary row */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { label: 'Return',  sublabel: 'Back from site',  icon: '↩️', color: C.textPrimary, route: '/(app)/check-out?action=RETURN' },
              { label: 'Search',  sublabel: 'Find material',   icon: '🔍', color: C.textPrimary, route: '/(app)/(tabs)/search' },
            ].map((a) => (
              <Pressable
                key={a.label}
                onPress={() => router.push(a.route as any)}
                style={({ pressed }) => ({
                  flex: 1, backgroundColor: C.surface, borderRadius: 14,
                  padding: 14, alignItems: 'center', gap: 4, opacity: pressed ? 0.85 : 1,
                  borderWidth: 1.5, borderColor: C.border,
                })}
              >
                <Text style={{ fontSize: 24 }}>{a.icon}</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: a.color, textAlign: 'center' }}>{a.label}</Text>
                <Text style={{ fontSize: 11, color: C.textMuted, textAlign: 'center' }}>{a.sublabel}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Recent Activity */}
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary }}>Recent Activity</Text>
            <Pressable onPress={() => router.push('/(app)/inventory-log')}>
              <Text style={{ fontSize: 13, color: C.textSecondary, fontWeight: '600' }}>View All</Text>
            </Pressable>
          </View>
          <View style={{ backgroundColor: C.surface, borderRadius: 12, paddingHorizontal: 12 }}>
            {recentTxns.length === 0 ? (
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <Text style={{ color: C.textMuted, fontSize: 14 }}>No transactions yet</Text>
              </View>
            ) : (
              recentTxns.map((tx) => <TransactionRow key={tx.id} transaction={tx} compact />)
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
