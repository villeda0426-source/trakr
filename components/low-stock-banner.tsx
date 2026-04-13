import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function LowStockBanner({ count }: { count: number }) {
  const C = useTheme();
  const router = useRouter();
  if (count === 0) return null;

  return (
    <Pressable
      onPress={() => router.push('/(app)/(tabs)/search' as any)}
      style={({ pressed }) => ({
        backgroundColor: C.errorLight,
        borderRadius: Radius.md,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: C.error + '40',
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 16 }}>🔴</Text>
        <View>
          <Text style={{ fontSize: 14, fontWeight: '700', color: C.error }}>
            {count} item{count !== 1 ? 's' : ''} low on stock
          </Text>
          <Text style={{ fontSize: 12, color: C.error + 'CC' }}>Tap to view and restock</Text>
        </View>
      </View>
      <Text style={{ color: C.error, fontSize: 16 }}>›</Text>
    </Pressable>
  );
}
