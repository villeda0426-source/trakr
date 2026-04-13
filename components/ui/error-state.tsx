import { View, Text } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { Button } from './button';

type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
};

export function ErrorState({ title = 'Something went wrong', message, onRetry }: ErrorStateProps) {
  const C = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 }}>
      <Text style={{ fontSize: 40 }}>⚠️</Text>
      <Text style={{ fontSize: 17, fontWeight: '600', color: C.textPrimary, textAlign: 'center' }}>
        {title}
      </Text>
      <Text style={{ fontSize: 14, color: C.textMuted, textAlign: 'center', lineHeight: 20 }}>
        {message}
      </Text>
      {onRetry && (
        <View style={{ marginTop: 8 }}>
          <Button label="Try Again" onPress={onRetry} />
        </View>
      )}
    </View>
  );
}
