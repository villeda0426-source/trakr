import { View, Text, Pressable } from 'react-native';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SummaryCardProps = {
  label: string;
  value: string | number;
  icon: string;
  color?: string;
  onPress?: () => void;
  alert?: boolean;
};

export function SummaryCard({ label, value, icon, color, onPress, alert }: SummaryCardProps) {
  const C = useTheme();
  const accentColor = color ?? C.navy;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: C.surface,
        borderRadius: Radius.lg,
        padding: 16,
        boxShadow: Shadow.sm,
        opacity: pressed ? 0.9 : 1,
        borderWidth: alert ? 1.5 : 0,
        borderColor: alert ? C.error : 'transparent',
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: Radius.sm,
            backgroundColor: accentColor + '18',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 20 }}>{icon}</Text>
        </View>
        {alert && (
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.error }} />
        )}
      </View>
      <Text
        style={{
          fontSize: 26,
          fontWeight: '700',
          color: alert ? C.error : C.textPrimary,
          marginTop: 12,
          fontVariant: ['tabular-nums'],
        }}
      >
        {value}
      </Text>
      <Text style={{ fontSize: 12, color: C.textMuted, marginTop: 2 }}>{label}</Text>
    </Pressable>
  );
}
