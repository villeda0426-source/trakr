import { View, Text, Pressable } from 'react-native';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ToggleProps = {
  label?: string;
  value: string;
  options: { label: string; value: string }[];
  onSelect: (value: string) => void;
};

export function Toggle({ label, value, options, onSelect }: ToggleProps) {
  const C = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label && (
        <Text style={{ fontSize: 13, fontWeight: '500', color: C.textSecondary }}>{label}</Text>
      )}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: C.background,
          borderRadius: Radius.md,
          padding: 3,
          gap: 2,
          borderWidth: 1,
          borderColor: C.border,
        }}
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onSelect(opt.value)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: Radius.sm,
                backgroundColor: selected ? C.navy : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: selected ? C.textInverse : C.textSecondary,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
