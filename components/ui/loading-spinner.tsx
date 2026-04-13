import { View, ActivityIndicator, Text } from 'react-native';
import { useTheme } from '@/hooks/use-theme';

export function LoadingSpinner({ message }: { message?: string }) {
  const C = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32, backgroundColor: C.background }}>
      <ActivityIndicator size="large" color={C.orange} />
      {message && <Text style={{ color: C.textMuted, fontSize: 14 }}>{message}</Text>}
    </View>
  );
}
