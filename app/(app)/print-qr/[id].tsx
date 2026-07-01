import { useState, useEffect, useRef } from 'react';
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

const logoSource = require('@/assets/images/trakr-wordmark.png');
const logoUri = Image.resolveAssetSource(logoSource).uri;

const PREVIEW_SCALE = 7;          // px per mm in on-screen preview
const PNG_W = 600;                // 50mm × 12 px/mm → ~305 DPI
const PNG_H = 360;                // 30mm × 12 px/mm
const PX = 12;                    // px per mm in the exported PNG
const PT_TO_PX = 305 / 72;        // ≈ 4.24 px per pt at 305 DPI
const EXPORT_QR_SIZE = 624;       // 2× the rendered 312 px → crisp downscale

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function isMobileWeb() {
  if (Platform.OS !== 'web') return false;
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod|android/i.test(navigator.userAgent);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number, y: number,
  maxWidth: number, lineHeight: number, maxLines: number,
) {
  const words = text.split(/\s+/);
  let line = '';
  let drawnLines = 0;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (drawnLines === maxLines - 1) {
        let truncated = line;
        while (ctx.measureText(truncated + '…').width > maxWidth && truncated.length > 1) {
          truncated = truncated.slice(0, -1);
        }
        ctx.fillText(truncated + '…', x, y + drawnLines * lineHeight);
        return;
      }
      ctx.fillText(line, x, y + drawnLines * lineHeight);
      drawnLines++;
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line && drawnLines < maxLines) {
    ctx.fillText(line, x, y + drawnLines * lineHeight);
  }
}

export default function PrintQRScreen() {
  const C = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getMaterial } = useMaterials();
  const [material, setMaterial] = useState<Material | null>(null);
  const [printing, setPrinting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const exportHostRef = useRef<View | null>(null);

  useEffect(() => { getMaterial(id).then(setMaterial); }, [id]);

  if (!material) return <LoadingSpinner message="Loading..." />;

  const qrCodeId = material.qr_code_id ?? '';
  const qrValue = JSON.stringify({ id: material.id, qr_code_id: qrCodeId, name: material.name });
  const dateLabel = format(new Date(material.date_added), 'MMM d, yyyy');
  const mobileWeb = isMobileWeb();
  const isWeb = Platform.OS === 'web';

  async function composeStickerBlob(): Promise<Blob> {
    if (typeof document === 'undefined') {
      throw new Error('Canvas export is only available on web.');
    }

    // Grab the hidden QR svg rendered by react-native-qrcode-svg.
    const svgEl = document.querySelector<SVGElement>('#qr-export-host svg');
    if (!svgEl) throw new Error('QR code is still rendering — try again in a moment.');
    const svgClone = svgEl.cloneNode(true) as SVGElement;
    svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const svgString = new XMLSerializer().serializeToString(svgClone);
    const svgUrl = URL.createObjectURL(new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }));

    const canvas = document.createElement('canvas');
    canvas.width = PNG_W;
    canvas.height = PNG_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create 2D canvas context.');

    try {
      // Background — white
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, PNG_W, PNG_H);

      // Geometry (px)
      const padX = 1.2 * PX;
      const padY = 1 * PX;
      const qrSize = 26 * PX;
      const qrX = padX;
      const qrY = (PNG_H - qrSize) / 2;
      const colX = qrX + qrSize + 1.2 * PX;
      const colW = PNG_W - colX - padX;

      // QR — crisp, no smoothing
      const qrImg = await loadImage(svgUrl);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      ctx.imageSmoothingEnabled = true;

      // Logo (top of right column), grayscale-friendly: just paint as-is then desaturate
      const logoMaxH = 4.5 * PX;
      const logoMaxW = Math.min(22 * PX, colW);
      let logoH = 0;
      try {
        const logoImg = await loadImage(logoUri);
        const aspect = logoImg.width / logoImg.height;
        let drawH = logoMaxH;
        let drawW = drawH * aspect;
        if (drawW > logoMaxW) { drawW = logoMaxW; drawH = drawW / aspect; }
        logoH = drawH;
        ctx.drawImage(logoImg, colX, padY, drawW, drawH);

        // Force the logo region to pure B&W (threshold) so thermal output stays clean.
        const imgData = ctx.getImageData(colX, padY, Math.ceil(drawW), Math.ceil(drawH));
        for (let i = 0; i < imgData.data.length; i += 4) {
          const a = imgData.data[i + 3];
          if (a < 16) continue; // leave transparent pixels alone
          const lum = 0.299 * imgData.data[i] + 0.587 * imgData.data[i + 1] + 0.114 * imgData.data[i + 2];
          const bw = lum < 160 ? 0 : 255;
          imgData.data[i] = imgData.data[i + 1] = imgData.data[i + 2] = bw;
          imgData.data[i + 3] = bw === 0 ? 255 : 0; // black stays, white becomes transparent over white bg
        }
        ctx.putImageData(imgData, colX, padY);
      } catch {
        // Fallback wordmark, 6pt bold
        ctx.fillStyle = '#000';
        ctx.font = `700 ${6 * PT_TO_PX}px sans-serif`;
        ctx.textBaseline = 'top';
        ctx.fillText('TRAKR', colX, padY);
        logoH = 6 * PT_TO_PX;
      }

      // Material name — 8pt bold, up to 3 lines
      ctx.fillStyle = '#000';
      ctx.font = `800 ${8 * PT_TO_PX}px -apple-system, "Segoe UI", system-ui, sans-serif`;
      ctx.textBaseline = 'top';
      const nameY = padY + logoH + 0.6 * PX;
      drawWrappedText(ctx, material!.name, colX, nameY, colW, 8 * PT_TO_PX * 1.05, 3);

      // Meta block — anchored to bottom of sticker
      const metaLineH = 6 * PT_TO_PX * 1.15;
      const dateY = PNG_H - padY - metaLineH;
      const idY = dateY - metaLineH - 0.4 * PX;

      ctx.font = `400 ${6 * PT_TO_PX}px ui-monospace, Menlo, Consolas, monospace`;
      // ID may be longer than the column — clip with ellipsis.
      let idText = qrCodeId;
      if (ctx.measureText(idText).width > colW) {
        while (idText.length > 1 && ctx.measureText(idText + '…').width > colW) {
          idText = idText.slice(0, -1);
        }
        idText = idText + '…';
      }
      ctx.fillText(idText, colX, idY);

      ctx.font = `400 ${6 * PT_TO_PX}px -apple-system, "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(dateLabel, colX, dateY);

      return await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas export failed.'))), 'image/png');
      });
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }

  async function handleSaveForNiimbot() {
    if (!isWeb) {
      Alert.alert(
        'Native save not enabled',
        'Saving directly to the iPhone / Android camera roll from the native app needs two packages installed first:\n\n  npx expo install expo-media-library react-native-view-shot\n\nFor now, please open this screen in the mobile web app (Safari/Chrome) — saving works there.',
      );
      return;
    }
    setSaving(true);
    setSavedOk(false);
    try {
      const blob = await composeStickerBlob();
      const filename = `trakr-${(qrCodeId || material!.id).replace(/[^a-z0-9_-]/gi, '_')}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
      const canShareFiles =
        typeof nav.share === 'function' &&
        typeof nav.canShare === 'function' &&
        nav.canShare({ files: [file] });

      if (canShareFiles) {
        // iOS Safari: opens the share sheet → "Save to Photos" is available.
        try {
          await nav.share({ files: [file], title: 'Trakr label', text: material!.name });
          setSavedOk(true);
          return;
        } catch (e: any) {
          // User dismissed the share sheet — fall through to download.
          if (e?.name !== 'AbortError') throw e;
        }
      }

      // Desktop / Android fallback: trigger a download.
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSavedOk(true);
    } catch (err: any) {
      Alert.alert('Save Error', err?.message ?? 'Could not generate the label image.');
    } finally {
      setSaving(false);
    }
  }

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
        <img src="${logoUri}" alt="Trakr" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" />
        <span class="brand-fallback">TRAKR</span>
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

  const W = 50 * PREVIEW_SCALE;
  const H = 30 * PREVIEW_SCALE;
  const QR_BOX = 26 * PREVIEW_SCALE;

  // Desktop web shows both; mobile web shows only Save; native shows Print + stubbed Save.
  const showPrintButton = !mobileWeb;
  const showSaveButton = true;
  const saveLabel = mobileWeb || !isWeb ? 'Save for NIIMBOT' : 'Download as PNG';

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
            {mobileWeb
              ? 'Tap “Save for NIIMBOT” to export this as a 600×360 PNG sized for your label.'
              : 'In the print dialog choose “Actual size” / 100% scale and a 50×30mm page.'}
          </Text>
        </View>

        {/* Hidden host: the QR rendered at export resolution so we can rasterize it to PNG. */}
        {isWeb && (
          <View
            ref={exportHostRef}
            nativeID="qr-export-host"
            style={{ position: 'absolute', left: -9999, top: -9999, opacity: 0 }}
            pointerEvents="none"
          >
            <QRCode value={qrValue} size={EXPORT_QR_SIZE} color="#000000" backgroundColor="#ffffff" ecl="L" />
          </View>
        )}

        {showPrintButton && (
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
        )}

        {showSaveButton && (
          <Pressable onPress={handleSaveForNiimbot} disabled={saving}
            style={({ pressed }) => ({
              backgroundColor: C.orange, borderRadius: Radius.lg, padding: 18,
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
              gap: 10, opacity: pressed || saving ? 0.7 : 1,
            })}>
            <Text style={{ fontSize: 20 }}>📷</Text>
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#fff' }}>
              {saving ? 'Saving...' : saveLabel}
            </Text>
          </Pressable>
        )}

        {savedOk && (
          <View style={{ backgroundColor: C.surface, borderRadius: Radius.lg, padding: 16, gap: 10, borderWidth: 1, borderColor: C.border }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary }}>
              ✅ Image saved!
            </Text>
            <Text style={{ fontSize: 13, color: C.textSecondary, lineHeight: 18 }}>
              Open the NIIMBOT app and follow these steps to print on your B1:
            </Text>
            {[
              'Open the NIIMBOT app',
              'Tap the + button',
              'Choose your saved label image',
              'Set label size to 50 × 30 mm',
              'Print!',
            ].map((step, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                <View style={{
                  width: 22, height: 22, borderRadius: 11, backgroundColor: C.navy,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{i + 1}</Text>
                </View>
                <Text style={{ flex: 1, fontSize: 14, color: C.textPrimary, lineHeight: 20 }}>{step}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
