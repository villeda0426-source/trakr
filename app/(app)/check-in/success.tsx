import { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, Animated, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Button } from '@/components/ui/button';

const SUCCESS_MESSAGES = [
  'Nailed it! 🔨', 'All set! ✅', 'Logged and loaded! 📦',
  'Material secured! 🔒', 'Done deal! 🤝', 'In the books! 📖',
];

export default function CheckInSuccessScreen() {
  const C = useTheme();
  const router = useRouter();
  const { materialId, qrId, name } = useLocalSearchParams<{ materialId: string; qrId: string; name: string }>();

  const [msgIndex] = useState(() => Math.floor(Math.random() * SUCCESS_MESSAGES.length));
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, damping: 10, stiffness: 100 }),
      Animated.timing(fadeAnim,  { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const qrValue = JSON.stringify({ id: materialId, qr_code_id: qrId, name });

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}>
      <View style={{ backgroundColor: C.navy, paddingTop: 60, paddingBottom: 40, alignItems: 'center', gap: 12 }}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: C.success, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 40 }}>✓</Text>
          </View>
        </Animated.View>
        <Animated.View style={{ opacity: fadeAnim, alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 26, fontWeight: '800', color: '#fff' }}>{SUCCESS_MESSAGES[msgIndex]}</Text>
          <Text style={{ fontSize: 15, color: '#ffffff80', textAlign: 'center', paddingHorizontal: 24 }}>
            Material logged and QR code created.
          </Text>
        </Animated.View>
      </View>

      <View style={{ padding: 20, gap: 16 }}>
        <View style={{ backgroundColor: C.surface, borderRadius: Radius.lg, padding: 16, gap: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.textMuted }}>MATERIAL ADDED</Text>
          <Text style={{ fontSize: 20, fontWeight: '700', color: C.textPrimary }}>{decodeURIComponent(name)}</Text>
          <Text style={{ fontSize: 13, color: C.textMuted, fontFamily: 'monospace' }}>{qrId}</Text>
        </View>

        {/* QR always white bg for scan reliability */}
        <View style={{ backgroundColor: C.surface, borderRadius: Radius.lg, padding: 20, alignItems: 'center', gap: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary }}>QR Code</Text>
          <View style={{ backgroundColor: '#fff', padding: 8, borderRadius: 8 }}>
            <QRCode value={qrValue} size={160} color="#000000" backgroundColor="#ffffff" />
          </View>
          <Text style={{ fontSize: 12, color: C.textMuted }}>Attach this sticker to the material</Text>
        </View>

        <Pressable onPress={() => router.push(`/(app)/print-qr/${materialId}`)}
          style={({ pressed }) => ({
            backgroundColor: C.navy, borderRadius: Radius.lg, padding: 18,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
            gap: 10, opacity: pressed ? 0.85 : 1,
          })}>
          <Text style={{ fontSize: 22 }}>🖨️</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#fff' }}>PRINT QR CODE</Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Add Another" onPress={() => router.replace('/(app)/(tabs)/check-in')} variant="secondary" fullWidth size="lg" />
          <Button label="Dashboard"   onPress={() => router.replace('/(app)/(tabs)/' as any)} fullWidth size="lg" />
        </View>

        <Pressable onPress={() => router.push(`/(app)/material/${materialId}`)} style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={{ color: C.textSecondary, fontWeight: '600', fontSize: 14 }}>View Material Details →</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
