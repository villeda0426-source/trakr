import { View, Text } from 'react-native';
import { format } from 'date-fns';
import { ActionColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { TransactionWithDetails } from '@/hooks/use-transactions';

type TransactionRowProps = {
  transaction: TransactionWithDetails;
  compact?: boolean;
};

export function TransactionRow({ transaction: tx, compact = false }: TransactionRowProps) {
  const C = useTheme();
  const ac = ActionColors[tx.action] ?? { bg: '#F3F4F6', text: C.textSecondary, label: tx.action };
  const userName = tx.user?.full_name ?? tx.user?.email ?? 'Unknown';
  const timeStr = format(new Date(tx.timestamp), compact ? 'MMM d, h:mm a' : 'MMM d, yyyy h:mm a');

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 4,
        gap: 10,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
      }}
    >
      <View
        style={{
          backgroundColor: ac.bg,
          borderRadius: 6,
          paddingHorizontal: 8,
          paddingVertical: 4,
          minWidth: 70,
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: 11, fontWeight: '700', color: ac.text }}>{ac.label.toUpperCase()}</Text>
      </View>

      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary }} numberOfLines={1}>
          {tx.material?.name ?? 'Unknown Material'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          <Text style={{ fontSize: 12, color: C.textMuted }}>{timeStr}</Text>
          {tx.project && (
            <Text style={{ fontSize: 12, color: C.navyMuted }}>• {tx.project.project_name}</Text>
          )}
        </View>
      </View>

      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Text
          style={{
            fontSize: 15,
            fontWeight: '700',
            color: tx.action === 'CHECK_OUT' ? C.orange : C.success,
            fontVariant: ['tabular-nums'],
          }}
        >
          {tx.action === 'CHECK_OUT' ? '-' : '+'}{tx.quantity}
        </Text>
        {!compact && (
          <Text style={{ fontSize: 11, color: C.textMuted }} numberOfLines={1}>
            {userName}
          </Text>
        )}
      </View>
    </View>
  );
}
