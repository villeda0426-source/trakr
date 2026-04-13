import { View, Text } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { Button } from './button';

type EmptyStateProps = {
  icon?: string;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ icon = '📦', title, message, action }: EmptyStateProps) {
  const C = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 }}>
      <Text style={{ fontSize: 48 }}>{icon}</Text>
      <Text style={{ fontSize: 17, fontWeight: '600', color: C.textPrimary, textAlign: 'center' }}>
        {title}
      </Text>
      {message && (
        <Text style={{ fontSize: 14, color: C.textMuted, textAlign: 'center', lineHeight: 20 }}>
          {message}
        </Text>
      )}
      {action && (
        <View style={{ marginTop: 8 }}>
          <Button label={action.label} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}
