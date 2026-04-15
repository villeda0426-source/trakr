import { View, Text, Pressable } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useRouter } from 'expo-router';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Material } from '@/lib/supabase';

type QRDisplayProps = {
  material: Material;
  size?: number;
};

export function QRDisplay({ material, size = 160 }: QRDisplayProps) {
  const C = useTheme();
  const router = useRouter();

  if (!material.qr_code_id) {
    return (
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Text style={{ color: C.textMuted, fontSize: 14 }}>No QR code generated yet</Text>
      </View>
    );
  }

  const qrValue = JSON.stringify({
    id: material.id,
    qr_code_id: material.qr_code_id,
    name: material.name,
  });

  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      {/* QR always dark-on-white for scan reliability */}
      <View style={{ backgroundColor: '#fff', padding: 16, borderRadius: Radius.lg, boxShadow: Shadow.md }}>
        <QRCode value={qrValue} size={size} color="#000000" backgroundColor="#ffffff" />
      </View>
      <Text style={{ fontSize: 13, color: C.textMuted, fontFamily: 'monospace' }}>
        {material.qr_code_id}
      </Text>
      <Pressable
        onPress={() => router.push(`/(app)/print-qr/${material.id}`)}
        style={({ pressed }) => ({
          backgroundColor: C.navy,
          borderRadius: Radius.md,
          paddingVertical: 10,
          paddingHorizontal: 20,
          opacity: pressed ? 0.85 : 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        })}
      >
        <Text style={{ fontSize: 14 }}>🖨️</Text>
        <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Print QR Code</Text>
      </Pressable>
    </View>
  );
}
