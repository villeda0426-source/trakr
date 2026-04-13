import { View, Text, TextInput, type TextInputProps } from 'react-native';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
};

export function Input({ label, error, hint, style, ...props }: InputProps) {
  const C = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label && (
        <Text style={{ fontSize: 13, fontWeight: '500', color: C.textSecondary }}>{label}</Text>
      )}
      <TextInput
        placeholderTextColor={C.textMuted}
        style={[
          {
            backgroundColor: C.surface,
            borderWidth: 1.5,
            borderColor: error ? C.error : C.border,
            borderRadius: Radius.md,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontSize: 15,
            color: C.textPrimary,
          },
          style,
        ]}
        {...props}
      />
      {error && (
        <Text style={{ fontSize: 12, color: C.error }}>{error}</Text>
      )}
      {hint && !error && (
        <Text style={{ fontSize: 12, color: C.textMuted }}>{hint}</Text>
      )}
    </View>
  );
}
