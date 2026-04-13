import { View, Text, Pressable, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Button } from '@/components/ui/button';

type QRScannerProps = {
  onScan: (data: string) => void;
  onClose?: () => void;
  label?: string;
};

export function QRScanner({ onScan, onClose, label = 'Point at a QR code to scan' }: QRScannerProps) {
  const C = useTheme();
  const [permission, requestPermission] = useCameraPermissions();

  if (!permission) return null;

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: C.background }}>
        <Text style={{ fontSize: 40 }}>📷</Text>
        <Text style={{ fontSize: 17, fontWeight: '600', color: C.textPrimary, textAlign: 'center' }}>
          Camera Access Required
        </Text>
        <Text style={{ fontSize: 14, color: C.textMuted, textAlign: 'center' }}>
          Allow camera access to scan QR codes on materials.
        </Text>
        <Button label="Grant Camera Access" onPress={requestPermission} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, position: 'relative' }}>
      <CameraView
        style={StyleSheet.absoluteFill}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={(result) => onScan(result.data)}
      />

      {/* Dark overlay with cut-out */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} />
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} />
          <View style={{ width: 240, height: 240, borderRadius: 12, borderWidth: 2.5, borderColor: C.orange }} />
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} />
        </View>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} />
      </View>

      {/* Label */}
      <View style={{ position: 'absolute', bottom: 80, left: 0, right: 0, alignItems: 'center' }}>
        <View style={{ backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: Radius.md, paddingVertical: 10, paddingHorizontal: 20 }}>
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '500' }}>{label}</Text>
        </View>
      </View>

      {onClose && (
        <Pressable
          onPress={onClose}
          style={{
            position: 'absolute',
            top: 56,
            right: 20,
            backgroundColor: 'rgba(0,0,0,0.6)',
            borderRadius: Radius.full,
            width: 36,
            height: 36,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 18 }}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}
