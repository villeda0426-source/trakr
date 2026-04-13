import { View, Text, FlatList, Pressable } from 'react-native';
import { format } from 'date-fns';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useNotifications } from '@/hooks/use-notifications';
import { Button } from '@/components/ui/button';

export default function NotificationsScreen() {
  const C = useTheme();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingVertical: 8, paddingBottom: 32 }}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={
          unreadCount > 0 ? (
            <View style={{ padding: 12, alignItems: 'flex-end' }}>
              <Button label="Mark all read" onPress={markAllRead} variant="ghost" size="sm" />
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingTop: 80, gap: 8 }}>
            <Text style={{ fontSize: 48 }}>🔔</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: C.textPrimary }}>No notifications</Text>
            <Text style={{ fontSize: 13, color: C.textMuted }}>Low stock alerts will appear here</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => markRead(item.id)}
            style={({ pressed }) => ({
              backgroundColor: item.is_read ? C.surface : C.orange + '08',
              borderLeftWidth: item.is_read ? 0 : 3,
              borderLeftColor: C.orange,
              marginHorizontal: 12,
              marginVertical: 4,
              borderRadius: Radius.md,
              padding: 14,
              flexDirection: 'row',
              gap: 12,
              opacity: pressed ? 0.9 : 1,
            })}
          >
            <Text style={{ fontSize: 20 }}>{item.type === 'low_stock' ? '⚠️' : '🔔'}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: item.is_read ? '400' : '700', color: C.textPrimary }}>
                {item.title}
              </Text>
              {item.message && (
                <Text style={{ fontSize: 13, color: C.textSecondary }}>{item.message}</Text>
              )}
              <Text style={{ fontSize: 12, color: C.textMuted }}>
                {format(new Date(item.created_at), 'MMM d, h:mm a')}
              </Text>
            </View>
            {!item.is_read && (
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.orange, marginTop: 4 }} />
            )}
          </Pressable>
        )}
      />
    </View>
  );
}
