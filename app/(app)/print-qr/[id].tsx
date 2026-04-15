import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import * as Print from 'expo-print';
import { format } from 'date-fns';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { Material } from '@/lib/supabase';

type SizeOption = '2x2' | '3x3';

export default function PrintQRScreen() {
  const C = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getMaterial } = useMaterials();
  const [material, setMaterial] = useState<Material | null>(null);
  const [size, setSize]         = useState<SizeOption>('2x2');
  const [copies, setCopies]     = useState(1);
  const [printing, setPrinting] = useState(false);

  useEffect(() => { getMaterial(id).then(setMaterial); }, [id]);

  if (!material) return <LoadingSpinner message="Loading..." />;

  const qrValue = JSON.stringify({ id: material.id, qr_code_id: material.qr_code_id, name: material.name });
  const qrSize  = size === '2x2' ? 144 : 200;
  const pxSize  = size === '2x2' ? '2in' : '3in';

  async function handlePrint() {
    if (!material) return;
    setPrinting(true);
    try {
      const stickerHtml = `
        <div style="width:${pxSize};height:${pxSize};display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px;font-family:system-ui,sans-serif;border:1px solid #e2e5ea;border-radius:6px;box-sizing:border-box;background:#fff;">
          <div style="font-size:7px;font-weight:700;color:#000000;letter-spacing:0.5px;margin-bottom:2px;">NACIONAL GROUP</div>
          <svg id="qr-${material.id}" width="${size === '2x2' ? '100' : '140'}" height="${size === '2x2' ? '100' : '140'}"></svg>
          <div style="font-size:8px;font-weight:700;color:#000000;text-align:center;margin-top:3px;line-height:1.2;">${material.name}</div>
          <div style="font-size:6px;color:#6B7280;font-family:monospace;margin-top:2px;">${material.qr_code_id}</div>
          <div style="font-size:6px;color:#9CA3AF;margin-top:1px;">${format(new Date(material.date_added), 'MMM d, yyyy')}</div>
        </div>`;
      const allStickers = Array(copies).fill(stickerHtml).join('<div style="margin:4px;"></div>');
      const html = `<!DOCTYPE html><html><head><style>@page{margin:0.25in;}body{margin:0;display:flex;flex-wrap:wrap;gap:8px;}</style>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script></head>
        <body>${allStickers}
        <script>document.querySelectorAll('[id^="qr-"]').forEach(el=>{new QRCode(el,{text:'${qrValue.replace(/'/g,"\\'")}',width:el.getAttribute('width'),height:el.getAttribute('height'),colorDark:'#000000',colorLight:'#ffffff'});});</script>
        </body></html>`;
      if (Platform.OS === 'web') {
        const win = window.open('', '_blank');
        if (win) { win.document.write(html); win.document.close(); win.print(); }
      } else {
        await Print.printAsync({ html });
      }
    } catch (err: any) {
      Alert.alert('Print Error', err.message ?? 'Could not open print dialog.');
    } finally {
      setPrinting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}>
      <View style={{ padding: 16, gap: 20 }}>
        {/* Preview — always white bg for QR */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 4 }}>Preview</Text>
          <View style={{ backgroundColor: '#fff', borderRadius: Radius.lg, padding: 16, alignItems: 'center', gap: 6,
            borderWidth: 1, borderColor: C.border, width: qrSize + 60 }}>
            <Text style={{ fontSize: 8, fontWeight: '700', color: '#000000', letterSpacing: 0.5 }}>NACIONAL GROUP</Text>
            <QRCode value={qrValue} size={qrSize} color="#000000" backgroundColor="#ffffff" />
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#000000', textAlign: 'center' }} numberOfLines={2}>
              {material.name}
            </Text>
            <Text style={{ fontSize: 9, color: '#9CA3AF', fontFamily: 'monospace' }}>{material.qr_code_id}</Text>
            <Text style={{ fontSize: 9, color: '#9CA3AF' }}>{format(new Date(material.date_added), 'MMM d, yyyy')}</Text>
          </View>
        </View>

        {/* Size */}
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary }}>Sticker Size</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['2x2', '3x3'] as SizeOption[]).map((s) => (
              <Pressable key={s} onPress={() => setSize(s)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: Radius.md, alignItems: 'center',
                  backgroundColor: size === s ? C.navy : C.surface,
                  borderWidth: size === s ? 0 : 1, borderColor: C.border }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: size === s ? '#fff' : C.textPrimary }}>{s}"</Text>
                <Text style={{ fontSize: 11, color: size === s ? '#ffffff80' : C.textMuted }}>
                  {s === '2x2' ? 'Standard' : 'Large'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Copies */}
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textPrimary }}>Number of Copies</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[1, 2, 5, 10].map((n) => (
              <Pressable key={n} onPress={() => setCopies(n)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: Radius.md, alignItems: 'center',
                  backgroundColor: copies === n ? C.orange : C.surface }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: copies === n ? C.background : C.textPrimary }}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable onPress={handlePrint} disabled={printing}
          style={({ pressed }) => ({
            backgroundColor: C.navy, borderRadius: Radius.lg, padding: 18,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
            gap: 10, opacity: pressed || printing ? 0.7 : 1,
          })}>
          <Text style={{ fontSize: 20 }}>🖨️</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#fff' }}>
            {printing ? 'Opening Print Dialog...' : `Print ${copies} ${copies === 1 ? 'Copy' : 'Copies'}`}
          </Text>
        </Pressable>

        <Text style={{ textAlign: 'center', fontSize: 12, color: C.textMuted, paddingBottom: 16 }}>
          Works with standard label sheets. Sized for {size}" stickers.
        </Text>
      </View>
    </ScrollView>
  );
}
