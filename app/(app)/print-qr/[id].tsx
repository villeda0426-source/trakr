import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Platform, Image } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import * as Print from 'expo-print';
import { format } from 'date-fns';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterials } from '@/hooks/use-materials';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { Material } from '@/lib/supabase';

const logoSource = require('@/assets/images/nacional-group-logo.png');
const logoUri = Image.resolveAssetSource(logoSource).uri;

const PREVIEW_SCALE = 7; // px per mm in on-screen preview

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

export default function PrintQRScreen() {
  const C = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getMaterial } = useMaterials();
  const [material, setMaterial] = useState<Material | null>(null);
  const [printing, setPrinting] = useState(false);

  useEffect(() => { getMaterial(id).then(setMaterial); }, [id]);

  if (!material) return <LoadingSpinner message="Loading..." />;

  const qrCodeId = material.qr_code_id ?? '';
  const qrValue = JSON.stringify({ id: material.id, qr_code_id: qrCodeId, name: material.name });
  const dateLabel = format(new Date(material.date_added), 'MMM d, yyyy');

  async function handlePrint() {
    if (!material) return;
    setPrinting(true);
    try {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8" />
<style>
  @page { size: 50mm 30mm; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; color: #000; }
  .sticker {
    width: 50mm; height: 30mm; box-sizing: border-box; padding: 1mm 1.2mm;
    display: flex; flex-direction: row; align-items: stretch;
    background: #fff; page-break-after: always; overflow: hidden;
  }
  .qr-wrap { width: 26mm; height: 28mm; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .qr-wrap > div { width: 26mm; height: 26mm; }
  .qr-wrap canvas, .qr-wrap img { width: 26mm !important; height: 26mm !important; display: block; }
  .info { flex: 1; min-width: 0; padding-left: 1.2mm; display: flex; flex-direction: column; justify-content: space-between; }
  .brand { display: flex; align-items: center; height: 4.5mm; }
  .brand img { height: 4.5mm; max-width: 22mm; width: auto; object-fit: contain; filter: grayscale(100%) contrast(115%); display: block; }
  .brand-fallback { display: none; font-size: 6pt; font-weight: 700; letter-spacing: 0.2px; line-height: 1; }
  .name {
    font-size: 8pt; font-weight: 800; line-height: 1.05;
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
    overflow: hidden; word-break: break-word; margin: 0.6mm 0;
  }
  .meta { display: flex; flex-direction: column; gap: 0.3mm; min-width: 0; }
  .meta .id { font-size: 6pt; font-family: ui-monospace, Menlo, Consolas, monospace; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta .date { font-size: 6pt; line-height: 1.1; }
</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
</head><body>
  <div class="sticker">
    <div class="qr-wrap"><div id="qr"></div></div>
    <div class="info">
      <div class="brand">
        <img src="${logoUri}" alt="Nacional Group" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" />
        <span class="brand-fallback">NACIONAL GROUP</span>
      </div>
      <div class="name">${escapeHtml(material.name)}</div>
      <div class="meta">
        <div class="id">${escapeHtml(qrCodeId)}</div>
        <div class="date">${dateLabel}</div>
      </div>
    </div>
  </div>
  <script>
    (function () {
      function draw() {
        new QRCode(document.getElementById('qr'), {
          text: ${JSON.stringify(qrValue)},
          width: 400, height: 400,
          colorDark: '#000000', colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.L
        });
      }
      if (typeof QRCode !== 'undefined') draw();
      else window.addEventListener('load', draw);
    })();
  </script>
</body></html>`;

      if (Platform.OS === 'web') {
        const win = window.open('', '_blank');
        if (!win) {
          Alert.alert('Print Blocked', 'Allow pop-ups to open the print dialog.');
          return;
        }
        win.document.write(html);
        win.document.close();
        const start = () => { try { win.focus(); win.print(); } catch {} };
        // Give the CDN script + QR canvas + logo image a moment to render
        setTimeout(start, 500);
      } else {
        await Print.printAsync({ html, width: 50 * 2.83465, height: 30 * 2.83465 });
      }
    } catch (err: any) {
      Alert.alert('Print Error', err.message ?? 'Could not open print dialog.');
    } finally {
      setPrinting(false);
    }
  }

  // On-screen preview: 50mm × 30mm scaled up so the user can verify layout
  const W = 50 * PREVIEW_SCALE;
  const H = 30 * PREVIEW_SCALE;
  const QR_BOX = 26 * PREVIEW_SCALE;

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}>
      <View style={{ padding: 16, gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: C.textSecondary, marginBottom: 4 }}>
            Preview · 50mm × 30mm
          </Text>
          <View style={{
            backgroundColor: '#fff', borderRadius: Radius.sm,
            width: W, height: H,
            paddingVertical: 1 * PREVIEW_SCALE, paddingHorizontal: 1.2 * PREVIEW_SCALE,
            flexDirection: 'row',
            borderWidth: 1, borderColor: C.border,
          }}>
            <View style={{ width: QR_BOX, alignItems: 'center', justifyContent: 'center' }}>
              <QRCode value={qrValue} size={QR_BOX} color="#000000" backgroundColor="#ffffff" ecl="L" />
            </View>
            <View style={{ flex: 1, paddingLeft: 1.2 * PREVIEW_SCALE, justifyContent: 'space-between' }}>
              <Image
                source={logoSource}
                style={{ height: 4.5 * PREVIEW_SCALE, width: 22 * PREVIEW_SCALE, resizeMode: 'contain', alignSelf: 'flex-start' }}
              />
              <Text
                style={{ fontSize: 14, fontWeight: '800', color: '#000', lineHeight: 15 }}
                numberOfLines={3}
              >
                {material.name}
              </Text>
              <View>
                <Text style={{ fontSize: 11, fontFamily: 'monospace', color: '#000' }} numberOfLines={1}>
                  {qrCodeId}
                </Text>
                <Text style={{ fontSize: 11, color: '#000' }}>{dateLabel}</Text>
              </View>
            </View>
          </View>
          <Text style={{ fontSize: 11, color: C.textMuted, textAlign: 'center', maxWidth: 280 }}>
            Sized for thermal label printers. In the print dialog, choose
            “Actual size” / 100% scale and a 50×30mm page.
          </Text>
        </View>

        <Pressable onPress={handlePrint} disabled={printing}
          style={({ pressed }) => ({
            backgroundColor: C.navy, borderRadius: Radius.lg, padding: 18,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
            gap: 10, opacity: pressed || printing ? 0.7 : 1,
          })}>
          <Text style={{ fontSize: 20 }}>🖨️</Text>
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#fff' }}>
            {printing ? 'Opening Print Dialog...' : 'Print Sticker'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
