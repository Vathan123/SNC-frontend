import {
  buildOrderPrintViewModel,
  getMetaFieldFontSizes,
  PRINT_LAYOUT,
  type PrintCellData,
} from '@/services/printOrder';
import type { AppLanguage, OrderDetail } from '@/types/api';

const PT_TO_MM = 0.352778;
const SHARE_WIDTH_PX = 1588; // 2x A4 width (794 * 2) for crisp text
const FONT_FAMILY = "'Noto Sans Telugu', 'Plus Jakarta Sans', Arial, sans-serif";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load reference image'));
    img.src = src;
  });
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  if (!text || maxWidth <= 0) return;
  let display = text;
  if (ctx.measureText(display).width > maxWidth) {
    while (display.length > 1 && ctx.measureText(`${display}…`).width > maxWidth) {
      display = display.slice(0, -1);
    }
    display = `${display}…`;
  }
  ctx.fillText(display, x, y);
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  cell: PrintCellData | null,
  x: number,
  yCenter: number,
  maxWidth: number,
  ptToPx: (pt: number) => number,
  prefixText?: string
) {
  if (!cell) return;
  let cursorX = x;
  let remainingWidth = maxWidth;

  if (prefixText) {
    ctx.font = `700 ${ptToPx(9.5)}px ${FONT_FAMILY}`;
    ctx.fillStyle = '#111111';
    ctx.fillText(prefixText, cursorX, yCenter);
    const pw = ctx.measureText(prefixText).width + 6;
    cursorX += pw;
    remainingWidth -= pw;
  }

  let qtyWidth = 0;
  if (cell.qty) {
    ctx.font = `700 ${ptToPx(9.8)}px ${FONT_FAMILY}`;
    qtyWidth = ctx.measureText(cell.qty).width + 8;
  }

  ctx.font = `600 ${ptToPx(cell.fontPt)}px ${FONT_FAMILY}`;
  ctx.fillStyle = '#111111';
  drawTruncatedText(ctx, cell.name, cursorX, yCenter, Math.max(20, remainingWidth - qtyWidth));

  if (cell.qty) {
    const nameWidth = Math.min(
      ctx.measureText(cell.name).width,
      Math.max(20, remainingWidth - qtyWidth)
    );
    ctx.font = `700 ${ptToPx(9.8)}px ${FONT_FAMILY}`;
    ctx.fillStyle = '#1D4ED8';
    ctx.fillText(cell.qty, cursorX + nameWidth + 8, yCenter);
  }
}

export async function generateOrderShareImageBlob(
  order: OrderDetail,
  language: AppLanguage,
  options: { hideRate: boolean; hideCharges: boolean }
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const refImg = await loadImage('/print-format-reference.jpg');
  const vm = buildOrderPrintViewModel(order, language, {
    hideRate: options.hideRate,
    omitSideAndMainQty: true,
  });
  const metaFonts = getMetaFieldFontSizes(vm, true);
  const { meta } = PRINT_LAYOUT;

  const scale = SHARE_WIDTH_PX / PRINT_LAYOUT.pageWidthMm;
  const pageHeightPx = Math.round(PRINT_LAYOUT.pageHeightMm * scale);
  const mm = (v: number) => v * scale;
  const pt = (v: number) => v * PT_TO_MM * scale;

  const gapPx = vm.pages.length > 1 ? 16 : 0;
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_WIDTH_PX;
  canvas.height = pageHeightPx * vm.pages.length + gapPx * Math.max(0, vm.pages.length - 1);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'middle';

  vm.pages.forEach((page, pIdx) => {
    const offsetY = pIdx * (pageHeightPx + gapPx);
    ctx.save();
    ctx.translate(0, offsetY);

    ctx.drawImage(refImg, 0, 0, SHARE_WIDTH_PX, pageHeightPx);

    const drawMeta = (
      box: { leftMm: number; widthMm: number; plainLabelWidthMm: number },
      topMm: number,
      value: string,
      fontPt: number
    ) => {
      if (!value) return;
      const x = mm(box.leftMm + box.plainLabelWidthMm + 1.5);
      const y = mm(topMm + meta.rowHeightMm / 2);
      const maxW = mm(box.widthMm - box.plainLabelWidthMm - 3);
      ctx.font = `700 ${pt(fontPt)}px ${FONT_FAMILY}`;
      ctx.fillStyle = '#111111';
      drawTruncatedText(ctx, value, x, y, maxW);
    };

    drawMeta(meta.name, meta.row1TopMm, vm.customerName, metaFonts.namePt);
    drawMeta(meta.members, meta.row1TopMm, vm.members, metaFonts.membersPt);
    drawMeta(meta.address, meta.row2TopMm, vm.address, metaFonts.addressPt);
    drawMeta(meta.rate, meta.row2TopMm, vm.rate, metaFonts.ratePt);
    drawMeta(meta.time, meta.row3TopMm, vm.deliveryTime, metaFonts.timePt);
    drawMeta(meta.phone, meta.row3TopMm, vm.phone, metaFonts.phonePt);

    page.rows.forEach((row, rIdx) => {
      const yCenter = mm(PRINT_LAYOUT.gridTopMm + (rIdx + 0.5) * PRINT_LAYOUT.rowHeightMm);
      const itemLeft = mm(PRINT_LAYOUT.gridLeftMm + PRINT_LAYOUT.colNumWidthMm + 2.5);

      if (!vm.hasTiffins) {
        const maxW = mm(PRINT_LAYOUT.gridWidthMm - PRINT_LAYOUT.colNumWidthMm - 5);
        drawCell(ctx, row.mainItem, itemLeft, yCenter, maxW, pt);
      } else {
        const mainMaxW = mm(
          PRINT_LAYOUT.gridWidthMm -
            PRINT_LAYOUT.colNumWidthMm -
            PRINT_LAYOUT.tiffinColWidthMm -
            5
        );
        drawCell(ctx, row.mainItem, itemLeft, yCenter, mainMaxW, pt);

        const tiffinLeft = mm(
          PRINT_LAYOUT.gridLeftMm +
            PRINT_LAYOUT.gridWidthMm -
            PRINT_LAYOUT.tiffinColWidthMm +
            2.5
        );
        const tiffinMaxW = mm(PRINT_LAYOUT.tiffinColWidthMm - 5);
        if (row.tiffinHeading) {
          ctx.font = `800 ${pt(10)}px ${FONT_FAMILY}`;
          ctx.fillStyle = '#111111';
          drawTruncatedText(ctx, row.tiffinHeading, tiffinLeft, yCenter, tiffinMaxW);
        } else if (row.tiffinItem && row.tiffinIndex !== undefined) {
          drawCell(ctx, row.tiffinItem, tiffinLeft, yCenter, tiffinMaxW, pt, `${row.tiffinIndex}.`);
        }
      }
    });

    if (!options.hideCharges && page.showBottomCharges && (vm.advanceVal || vm.autoChargeVal)) {
      const parts: string[] = [];
      if (vm.advanceVal) parts.push(`${vm.labels.advance}: ${vm.advanceVal}`);
      if (vm.autoChargeVal) parts.push(`${vm.labels.autoCharge}: ${vm.autoChargeVal}`);
      const text = parts.join('   ');
      ctx.font = `800 ${pt(9.5)}px ${FONT_FAMILY}`;
      ctx.fillStyle = '#991B1B';
      const w = ctx.measureText(text).width;
      ctx.fillText(
        text,
        mm(PRINT_LAYOUT.pageWidthMm - PRINT_LAYOUT.bottomChargesRightMm) - w,
        mm(PRINT_LAYOUT.bottomChargesTopMm + 3)
      );
    }

    ctx.restore();
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Unable to generate order image'));
    }, 'image/png');
  });
}

export async function shareOrderAsImage(
  order: OrderDetail,
  language: AppLanguage,
  options: { hideRate: boolean; hideCharges: boolean }
): Promise<'shared' | 'copied_and_downloaded' | 'downloaded'> {
  const blob = await generateOrderShareImageBlob(order, language, options);
  const fileName = `order-${order.order_id}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      files: [file],
      title: `Order #${order.order_id}`,
    });
    return 'shared';
  }

  // Fallback for desktop browsers: download PNG + copy image to clipboard if supported
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return 'copied_and_downloaded';
    } catch {
      return 'downloaded';
    }
  }

  return 'downloaded';
}

/**
 * Normalize a customer phone number to digits with country code for `wa.me` links.
 * Defaults 10-digit Indian numbers (and 11-digit `0`-prefixed numbers) to `+91`.
 */
export function formatWhatsAppPhone(phoneNumber?: string | null): string | null {
  if (!phoneNumber) return null;
  const digits = phoneNumber.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 10) return digits;
  return null;
}

export type WhatsAppMode = 'auto' | 'web' | 'app';

export function buildWhatsAppShareUrl(
  phoneNumber?: string | null,
  mode: WhatsAppMode = 'auto'
): string | null {
  const waPhone = formatWhatsAppPhone(phoneNumber);
  if (!waPhone) return null;
  if (mode === 'web') return `https://web.whatsapp.com/send?phone=${waPhone}`;
  if (mode === 'app') return `whatsapp://send?phone=${waPhone}`;
  return `https://wa.me/${waPhone}`;
}

export async function shareOrderToWhatsApp(
  order: OrderDetail,
  language: AppLanguage,
  options: { hideRate: boolean; hideCharges: boolean; whatsappMode?: WhatsAppMode }
): Promise<'whatsapp_copied' | 'whatsapp_downloaded' | 'whatsapp_only' | 'no_phone'> {
  const whatsappUrl = buildWhatsAppShareUrl(
    order.customer.phone_number,
    options.whatsappMode ?? 'auto'
  );
  if (!whatsappUrl) {
    return 'no_phone';
  }

  let assetResult: 'copied' | 'downloaded' | 'none' = 'none';

  try {
    const blob = await generateOrderShareImageBlob(order, language, options);
    const fileName = `order-${order.order_id}.png`;

    // Copy to clipboard BEFORE opening WhatsApp so this document still has focus
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof ClipboardItem !== 'undefined'
    ) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        assetResult = 'copied';
      } catch {
        // Fallback to download only if clipboard permission is denied
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (assetResult === 'none') {
      assetResult = 'downloaded';
    }
  } catch {
    // Still navigate to WhatsApp even if image generation fails
  }

  if (typeof window !== 'undefined') {
    const waWindow = window.open(whatsappUrl, '_blank');
    if (!waWindow) {
      window.location.assign(whatsappUrl);
    }
  }

  if (assetResult === 'copied') return 'whatsapp_copied';
  if (assetResult === 'downloaded') return 'whatsapp_downloaded';
  return 'whatsapp_only';
}
