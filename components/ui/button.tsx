import { Pressable, Text, ActivityIndicator, View } from 'react-native';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'return';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
};

const sizeStyles: Record<Size, { paddingV: number; paddingH: number; fontSize: number }> = {
  sm: { paddingV: 8,  paddingH: 16, fontSize: 13 },
  md: { paddingV: 12, paddingH: 20, fontSize: 15 },
  lg: { paddingV: 16, paddingH: 24, fontSize: 16 },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
}: ButtonProps) {
  const C = useTheme();

  const variantStyles: Record<Variant, { bg: string; text: string; border?: string }> = {
    primary:   { bg: C.orange,       text: C.background },
    secondary: { bg: 'transparent',  text: C.textPrimary, border: C.textPrimary },
    ghost:     { bg: 'transparent',  text: C.orange },
    danger:    { bg: C.error,        text: C.textInverse },
    return:    { bg: C.orange,       text: C.background },
  };

  const vs = variantStyles[variant];
  const ss = sizeStyles[size];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => ({
        backgroundColor: vs.bg,
        borderRadius: Radius.md,
        borderWidth: vs.border ? 1.5 : 0,
        borderColor: vs.border,
        paddingVertical: ss.paddingV,
        paddingHorizontal: ss.paddingH,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        alignSelf: fullWidth ? 'stretch' : 'flex-start',
      })}
    >
      {loading ? (
        <ActivityIndicator size="small" color={vs.text} />
      ) : (
        <>
          {icon && <View>{icon}</View>}
          <Text style={{ color: vs.text, fontSize: ss.fontSize, fontWeight: '600' }}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
