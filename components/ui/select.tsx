import { View, Text, Pressable, Modal, ScrollView } from 'react-native';
import { useState } from 'react';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Option = { label: string; value: string };

type SelectProps = {
  label?: string;
  value: string;
  options: (string | Option)[];
  onSelect: (value: string) => void;
  placeholder?: string;
  error?: string;
};

export function Select({ label, value, options, onSelect, placeholder = 'Select...', error }: SelectProps) {
  const C = useTheme();
  const [open, setOpen] = useState(false);

  const normalizedOptions: Option[] = options.map((o) =>
    typeof o === 'string' ? { label: o, value: o } : o
  );

  const selectedLabel = normalizedOptions.find((o) => o.value === value)?.label;

  return (
    <View style={{ gap: 6 }}>
      {label && (
        <Text style={{ fontSize: 13, fontWeight: '500', color: C.textSecondary }}>{label}</Text>
      )}
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          backgroundColor: C.surface,
          borderWidth: 1.5,
          borderColor: error ? C.error : C.border,
          borderRadius: Radius.md,
          paddingHorizontal: 14,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Text style={{ fontSize: 15, color: selectedLabel ? C.textPrimary : C.textMuted }}>
          {selectedLabel ?? placeholder}
        </Text>
        <Text style={{ color: C.textMuted, fontSize: 12 }}>▼</Text>
      </Pressable>
      {error && <Text style={{ fontSize: 12, color: C.error }}>{error}</Text>}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
          onPress={() => setOpen(false)}
        >
          <View
            style={{
              backgroundColor: C.surface,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              maxHeight: 400,
              boxShadow: Shadow.lg,
            }}
          >
            <View
              style={{
                padding: 16,
                borderBottomWidth: 1,
                borderBottomColor: C.border,
                alignItems: 'center',
              }}
            >
              <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: C.border }} />
              {label && (
                <Text style={{ fontSize: 15, fontWeight: '600', color: C.textPrimary, marginTop: 8 }}>
                  {label}
                </Text>
              )}
            </View>
            <ScrollView contentContainerStyle={{ padding: 8 }}>
              {normalizedOptions.map((opt) => (
                <Pressable
                  key={opt.value}
                  onPress={() => { onSelect(opt.value); setOpen(false); }}
                  style={({ pressed }) => ({
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    borderRadius: Radius.md,
                    backgroundColor:
                      opt.value === value
                        ? C.orange + '18'
                        : pressed
                        ? C.background
                        : 'transparent',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  })}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      color: opt.value === value ? C.orange : C.textPrimary,
                      fontWeight: opt.value === value ? '600' : '400',
                    }}
                  >
                    {opt.label}
                  </Text>
                  {opt.value === value && (
                    <Text style={{ color: C.orange, fontWeight: '600' }}>✓</Text>
                  )}
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ height: 24 }} />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
