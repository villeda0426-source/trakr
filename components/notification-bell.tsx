import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { useNotificationsStore } from '@/stores/notifications-store';

export function NotificationBell() {
  const C = useTheme();
  const router = useRouter();
  const unreadCount = useNotificationsStore((s) => s.unreadCount);

  return (
    <Pressable
      onPress={() => router.push('/(app)/notifications')}
      style={{ padding: 4, position: 'relative' }}
    >
      <Text style={{ fontSize: 22 }}>🔔</Text>
      {unreadCount > 0 && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            backgroundColor: C.error,
            borderRadius: 9,
            minWidth: 18,
            height: 18,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 4,
          }}
        >
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
