import { View, type ViewProps } from 'react-native';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = ViewProps & {
  children: React.ReactNode;
  padding?: number;
};

export function Card({ children, padding = 16, style, ...props }: CardProps) {
  const C = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: C.surface,
          borderRadius: Radius.lg,
          padding,
          boxShadow: Shadow.sm,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
