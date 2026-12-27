import {
  PRINT_CHEF_WATERMARK_DATA_URI,
  PRINT_LEFT_BADGE_DATA_URI,
  PRINT_PROPRIETOR_PHOTO_DATA_URI,
} from '@/assets/printReferenceDataUri';
import {
  categoryRequiresQuantity,
  categoryShowsQtyOnOrderPrint,
  categoryUsesQuantity,
  type AppLanguage,
  type CombinedListResponse,
  type OrderDetail,
  type OrderItemDetail,
  type PrintMode,
} from '@/types/api';

const ROWS_PER_PAGE = 25;
const PRINT_FONT_FAMILY =
  "'Noto Sans Telugu', 'Kohinoor Telugu', 'Telugu Sangam MN', 'Helvetica Neue', Arial, sans-serif";

export const PRINT_LAYOUT = {
  pageWidthMm: 210,
  pageHeightMm: 297,
  bannerHeightMm: 46.5,
  gridLeftMm: 10,
  gridWidthMm: 186,
  gridTopMm: 79.2,
  rowHeightMm: 8.26,
  rowsPerPage: ROWS_PER_PAGE,
  colNumWidthMm: 15.5,
  tiffinColWidthMm: 78,
  bottomChargesTopMm: 287.8,
  bottomChargesRightMm: 14,
  meta: {
    rowHeightMm: 7.2,
    row1TopMm: 50.8,
    row2TopMm: 60.5,
    row3TopMm: 71.4,
    name: { leftMm: 10, widthMm: 126, plainLabelWidthMm: 16.5 },
    members: { leftMm: 138, widthMm: 58, plainLabelWidthMm: 24.5 },
    address: { leftMm: 10, widthMm: 114, plainLabelWidthMm: 22.0 },
    rate: { leftMm: 125.5, widthMm: 70.5, plainLabelWidthMm: 29.0 },
    time: { leftMm: 10, widthMm: 87, plainLabelWidthMm: 14.5 },
    phone: { leftMm: 98.5, widthMm: 97.5, plainLabelWidthMm: 25.5 },
  },
} as const;

function printHtmlSafely(html: string): void {
  const win = window.open('', '_blank', 'width=900,height=1100');
  if (!win) {
    throw new Error('Popup blocked. Please allow popups for printing.');
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 350);
}

const UNIT_LABELS: Record<AppLanguage, Record<string, string>> = {
  te: {
    PCS: 'పీసులు',
    CUP: 'కప్పులు',
    KGS: 'కిలోలు',
    TRAYS: 'ట్రేలు',
  },
  en: {
    PCS: 'PCS',
    CUP: 'CUP',
    KGS: 'KGS',
    TRAYS: 'Trays',
  },
};

export const FIELD_LABELS: Record<
  AppLanguage,
  {
    brand: string;
    subBrand: string;
    addressLine: string;
    contactLine: string;
    propLine: string;
    name: string;
    members: string;
    address: string;
    ratePerPlate: string;
    autoCharge: string;
    advance: string;
    time: string;
    phoneNo: string;
  }
> = {
  te: {
    brand: 'శ్రీ నిలయ',
    subBrand: 'కేటరింగ్ సర్వీసెస్',
    addressLine: 'ఎల్లమ్మ బజార్, వరంగల్, తెలంగాణ 506002',
    contactLine: 'సంప్రదించండి : 9000626805, 8121495192.',
    propLine: 'ప్రొప్రైటర్ : ఎం. శివ శంకర్',
    name: 'పేరు',
    members: 'సభ్యులు',
    address: 'చిరునామా',
    ratePerPlate: 'ప్లేట్ ధర',
    autoCharge: 'ఆటో ఛార్జ్',
    advance: 'అడ్వాన్స్',
    time: 'సమయం',
    phoneNo: 'ఫోన్ నం',
  },
  en: {
    brand: 'SRINILAYA',
    subBrand: 'CATERING SERVICES',
    addressLine: 'Yellama Bazar, Warangal Telangana 506002',
    contactLine: 'Contact : 9000626805, 8121495192.',
    propLine: 'Prop : M. Shiva Shankar',
    name: 'Name',
    members: 'Members',
    address: 'Address',
    ratePerPlate: 'Rate/Plate',
    autoCharge: 'Auto Charge',
    advance: 'Advance',
    time: 'Time',
    phoneNo: 'Phone No',
  },
};

export interface PrintCellData {
  name: string;
  qty: string;
  fontPt: number;
}

export interface PrintRowData {
  rowNum: number;
  mainItem: PrintCellData | null;
  tiffinHeading?: string;
  tiffinIndex?: number;
  tiffinItem: PrintCellData | null;
}

export interface OrderPrintPageData {
  pageIndex: number;
  totalPages: number;
  rows: PrintRowData[];
  showBottomCharges: boolean;
}

export interface OrderPrintViewModel {
  labels: (typeof FIELD_LABELS)[AppLanguage];
  customerName: string;
  members: string;
  address: string;
  rate: string;
  deliveryTime: string;
  phone: string;
  advanceVal: string;
  autoChargeVal: string;
  hasTiffins: boolean;
  pages: OrderPrintPageData[];
}

function escapeHtml(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fitFontPt(text: string, maxCharsNormal = 32, basePt = 10.5): number {
  const len = text.length;
  if (len <= maxCharsNormal) return basePt;
  if (len <= maxCharsNormal + 12) return Math.max(8.5, basePt - 1.5);
  if (len <= maxCharsNormal + 26) return Math.max(7.5, basePt - 2.5);
  return Math.max(7, basePt - 4);
}

export function getMetaFieldFontSizes(
  vm: Pick<OrderPrintViewModel, 'customerName' | 'address'>,
  isPlain: boolean
): {
  namePt: number;
  membersPt: number;
  addressPt: number;
  ratePt: number;
  timePt: number;
  phonePt: number;
} {
  if (isPlain) {
    return {
      namePt: fitFontPt(vm.customerName, 24, 14),
      membersPt: 14,
      addressPt: fitFontPt(vm.address, 24, 13.5),
      ratePt: 13,
      timePt: 12.5,
      phonePt: 13,
    };
  }
  return {
    namePt: fitFontPt(vm.customerName, 30, 10.5),
    membersPt: 10.5,
    addressPt: fitFontPt(vm.address, 30, 9.5),
    ratePt: 10.5,
    timePt: 10,
    phonePt: 10.5,
  };
}

function formatQty(
  item: OrderItemDetail,
  lang: AppLanguage,
  omitSideAndMainQty = false
): string {
  if (item.quantity === null || item.quantity === undefined) return '';
  const allowed = omitSideAndMainQty
    ? categoryRequiresQuantity(item.category_name_en)
    : categoryShowsQtyOnOrderPrint(item.category_name_en);
  if (!allowed) return '';
  const num = Number(item.quantity);
  if (Number.isNaN(num) || num <= 0) return '';
  const qtyText = Number.isInteger(num) ? String(num) : String(num);
  if (!item.quantity_type) return qtyText;
  const unit = UNIT_LABELS[lang][item.quantity_type] ?? item.quantity_type;
  return `${qtyText} ${unit}`;
}

function formatTime12h(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr ?? 0);
  if (Number.isNaN(h)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function isTiffinsCategory(
  categoryNameEn: string | null | undefined,
  categoryNameTe?: string | null | undefined
): boolean {
  const en = (categoryNameEn ?? '').trim().toLowerCase();
  const te = (categoryNameTe ?? '').trim();
  return en.includes('tiffin') || te.includes('టిఫిన్');
}

function toPrintCellData(
  item: OrderItemDetail | undefined,
  lang: AppLanguage,
  maxCharsNormal: number,
  basePt: number,
  omitSideAndMainQty = false
): PrintCellData | null {
  if (!item) return null;
  const name = lang === 'te' ? item.name_te : item.name_en;
  const qty = formatQty(item, lang, omitSideAndMainQty);
  const fontPt = fitFontPt(name, maxCharsNormal, basePt);
  return { name, qty, fontPt };
}

export function buildOrderPrintViewModel(
  order: OrderDetail,
  lang: AppLanguage,
  options?: { hideRate?: boolean; omitSideAndMainQty?: boolean }
): OrderPrintViewModel {
  const labels = FIELD_LABELS[lang];
  const customerName =
    lang === 'te' && order.customer.customer_name_te
      ? order.customer.customer_name_te
      : order.customer.customer_name;
  const address = order.customer.address ?? '';
  const phone = order.customer.phone_number ?? '';
  const members = order.members ? String(order.members) : '';
  const rate = !options?.hideRate && order.rate_per_plate ? `₹ ${order.rate_per_plate}` : '';
  const advanceVal =
    order.advance !== null && order.advance !== undefined && Number(order.advance) > 0
      ? `₹ ${order.advance}`
      : '';
  const autoChargeVal =
    order.auto_charges !== null &&
    order.auto_charges !== undefined &&
    Number(order.auto_charges) > 0
      ? `₹ ${order.auto_charges}`
      : '';
  const deliveryTime = `${order.delivery_date} • ${formatTime12h(order.delivery_time)}`;

  const mainItems = order.items.filter(
    (item) => !isTiffinsCategory(item.category_name_en, item.category_name_te)
  );
  const tiffinItems = order.items.filter((item) =>
    isTiffinsCategory(item.category_name_en, item.category_name_te)
  );
  const hasTiffins = tiffinItems.length > 0;
  const tiffinHeading = hasTiffins
    ? (lang === 'te' ? tiffinItems[0].category_name_te : tiffinItems[0].category_name_en) ||
      (lang === 'te' ? 'టిఫిన్లు' : 'Tiffins')
    : '';
  const firstPageTiffinSlots = ROWS_PER_PAGE - 1;
  const mainPages = Math.ceil(mainItems.length / ROWS_PER_PAGE);
  const tiffinPages = !hasTiffins
    ? 0
    : tiffinItems.length <= firstPageTiffinSlots
      ? 1
      : 1 + Math.ceil((tiffinItems.length - firstPageTiffinSlots) / ROWS_PER_PAGE);
  const totalPages = Math.max(1, mainPages, tiffinPages);

  const pages: OrderPrintPageData[] = [];
  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const start = pageIdx * ROWS_PER_PAGE;
    const chunk = mainItems.slice(start, start + ROWS_PER_PAGE);

    const rows: PrintRowData[] = Array.from({ length: ROWS_PER_PAGE }, (_, rowOffset) => {
      const rowNum = start + rowOffset + 1;
      const mainRaw = chunk[rowOffset];
      const mainItem = toPrintCellData(
        mainRaw,
        lang,
        hasTiffins ? 20 : 36,
        hasTiffins ? 10 : 10.5,
        options?.omitSideAndMainQty
      );

      let tiffinHeadingForRow: string | undefined;
      let tiffinIndex: number | undefined;
      let tiffinItem: PrintCellData | null = null;

      if (hasTiffins) {
        if (pageIdx === 0 && rowOffset === 0) {
          tiffinHeadingForRow = tiffinHeading;
        } else {
          const tiffinIdx =
            pageIdx === 0
              ? rowOffset - 1
              : firstPageTiffinSlots + (pageIdx - 1) * ROWS_PER_PAGE + rowOffset;
          const tiffinRaw = tiffinItems[tiffinIdx];
          if (tiffinRaw) {
            tiffinIndex = tiffinIdx + 1;
            tiffinItem = toPrintCellData(
              tiffinRaw,
              lang,
              17,
              10,
              options?.omitSideAndMainQty
            );
          }
        }
      }

      return {
        rowNum,
        mainItem,
        tiffinHeading: tiffinHeadingForRow,
        tiffinIndex,
        tiffinItem,
      };
    });

    pages.push({
      pageIndex: pageIdx,
      totalPages,
      rows,
      showBottomCharges: pageIdx === totalPages - 1,
    });
  }

  return {
    labels,
    customerName,
    members,
    address,
    rate,
    deliveryTime,
    phone,
    advanceVal,
    autoChargeVal,
    hasTiffins,
    pages,
  };
}

function renderCellHtml(cell: PrintCellData | null, prefixHtml = ''): string {
  if (!cell) return '';
  return `
    ${prefixHtml}
    <span class="item-name" style="font-size:${cell.fontPt}pt;">${escapeHtml(cell.name)}</span>
    ${cell.qty ? `<span class="item-qty">${escapeHtml(cell.qty)}</span>` : ''}
  `;
}

const BANNER_CSS = `
  .banner {
    height: ${PRINT_LAYOUT.bannerHeightMm}mm;
    background: linear-gradient(180deg, #2D3264 0%, #314C8C 42%, #247BB9 100%);
    color: #fff;
    display: flex;
    align-items: center;
    padding: 2mm 2.5mm;
  }
  .banner-badge {
    width: 38mm;
    height: 38mm;
    border-radius: 50%;
    overflow: hidden;
    background: #fff;
    border: 0.45mm solid #fff;
    flex-shrink: 0;
  }
  .logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .banner-text {
    flex: 1;
    min-width: 0;
    text-align: center;
    padding: 0 3mm;
  }
  .brand-title {
    font-size: 28pt;
    font-weight: 800;
    color: #DC2626;
    -webkit-text-stroke: 0.8mm #FFFFFF;
    paint-order: stroke fill;
    letter-spacing: 1.8pt;
    line-height: 1.05;
  }
  .brand-sub {
    display: block;
    width: 94%;
    background: #15803D;
    color: #FFFFFF;
    border: 0.55mm solid #FDE047;
    font-size: 13.8pt;
    font-weight: 800;
    letter-spacing: 1pt;
    padding: 0.7mm 4mm;
    border-radius: 2mm;
    margin: 1.1mm auto;
  }
  .brand-meta {
    font-size: 10.2pt;
    font-weight: 600;
    color: #FFFFFF;
    line-height: 1.25;
  }
  .brand-contact {
    font-size: 10.8pt;
    font-weight: 700;
    color: #FFFFFF;
    line-height: 1.25;
  }
  .brand-prop {
    font-size: 12pt;
    font-weight: 800;
    color: #DC2626;
    -webkit-text-stroke: 0.38mm #FFFFFF;
    paint-order: stroke fill;
    margin-top: 0.4mm;
  }
`;

function renderBannerHtml(
  labels: (typeof FIELD_LABELS)[AppLanguage],
  leftBadgeUri: string,
  rightPhotoUri: string
): string {
  return `
    <header class="banner">
      <div class="banner-badge">
        ${leftBadgeUri ? `<img src="${leftBadgeUri}" class="logo-img" />` : ''}
      </div>
      <div class="banner-text">
        <div class="brand-title">${escapeHtml(labels.brand)}</div>
        <div class="brand-sub">${escapeHtml(labels.subBrand)}</div>
        <div class="brand-meta">${escapeHtml(labels.addressLine)}</div>
        <div class="brand-contact">${escapeHtml(labels.contactLine)}</div>
        <div class="brand-prop">${escapeHtml(labels.propLine)}</div>
      </div>
      <div class="banner-badge">
        ${rightPhotoUri ? `<img src="${rightPhotoUri}" class="logo-img" />` : ''}
      </div>
    </header>
  `;
}

export function buildOrderA4Html(
  order: OrderDetail,
  mode: PrintMode,
  lang: AppLanguage,
  options?: { offsetXmm?: number; offsetYmm?: number; hideRate?: boolean }
): string {
  const isPlain = mode === 'plain';
  const offsetX = isPlain ? options?.offsetXmm ?? 0 : 0;
  const offsetY = isPlain ? options?.offsetYmm ?? 0 : 0;
  const vm = buildOrderPrintViewModel(order, lang, options);
  const { labels } = vm;
  const metaFonts = getMetaFieldFontSizes(vm, isPlain);

  const bottomChargesParts: string[] = [];
  if (vm.advanceVal) {
    bottomChargesParts.push(
      `<span>${escapeHtml(labels.advance)}: ${escapeHtml(vm.advanceVal)}</span>`
    );
  }
  if (vm.autoChargeVal) {
    bottomChargesParts.push(
      `<span>${escapeHtml(labels.autoCharge)}: ${escapeHtml(vm.autoChargeVal)}</span>`
    );
  }
  const bottomChargesHtml =
    bottomChargesParts.length > 0
      ? `<div class="bottom-charges">${bottomChargesParts.join('')}</div>`
      : '';

  const pagesHtml = vm.pages
    .map((page) => {
      const rowsHtml = page.rows
        .map((row) => {
          let colItemHtml: string;
          if (!vm.hasTiffins) {
            colItemHtml = renderCellHtml(row.mainItem);
          } else {
            const mainHtml = renderCellHtml(row.mainItem);
            let tiffinHtml = '';
            if (row.tiffinHeading) {
              tiffinHtml = `<span class="tiffin-heading">${escapeHtml(row.tiffinHeading)}</span>`;
            } else if (row.tiffinItem && row.tiffinIndex !== undefined) {
              tiffinHtml = renderCellHtml(
                row.tiffinItem,
                `<span class="tiffin-num">${row.tiffinIndex}.</span>`
              );
            }
            colItemHtml = `
              <div class="col-item-main">${mainHtml}</div>
              <div class="col-item-tiffin">${tiffinHtml}</div>
            `;
          }

          return `
            <div class="grid-row">
              <div class="col-num">${isPlain ? '' : row.rowNum}</div>
              <div class="col-item ${vm.hasTiffins ? 'col-item-split' : ''}">
                ${colItemHtml}
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <section class="a4-page ${page.pageIndex < page.totalPages - 1 ? 'page-break' : ''}">
          <div class="calibration-layer" style="transform: translate(${offsetX}mm, ${offsetY}mm);">
            ${isPlain ? '' : renderBannerHtml(labels, PRINT_LEFT_BADGE_DATA_URI, PRINT_PROPRIETOR_PHOTO_DATA_URI)}

            <div class="field-group fg-name">
              <span class="field-label fl-name">${isPlain ? '' : `${escapeHtml(labels.name)}:`}</span>
              <span class="field-val field-dotted" style="font-size:${metaFonts.namePt}pt;">${escapeHtml(vm.customerName)}</span>
            </div>

            <div class="field-group fg-members">
              <span class="field-label fl-members">${isPlain ? '' : escapeHtml(labels.members)}</span>
              <span class="field-val field-dotted" style="font-size:${metaFonts.membersPt}pt;">${escapeHtml(vm.members)}</span>
            </div>

            <div class="field-group fg-address">
              <span class="field-label fl-address">${isPlain ? '' : `${escapeHtml(labels.address)}:`}</span>
              <span class="field-val field-dotted" style="font-size:${metaFonts.addressPt}pt;">${escapeHtml(vm.address)}</span>
            </div>

            <div class="field-group fg-rate">
              <span class="field-label fl-rate">${isPlain ? '' : `${escapeHtml(labels.ratePerPlate)}:`}</span>
              <span class="field-val field-dotted" style="font-size:${metaFonts.ratePt}pt;">${escapeHtml(vm.rate)}</span>
            </div>

            <div class="field-group fg-time">
              <span class="field-label fl-time">${isPlain ? '' : `${escapeHtml(labels.time)}:`}</span>
              <span class="field-val" style="font-size:${metaFonts.timePt}pt;">${escapeHtml(vm.deliveryTime)}</span>
            </div>

            <div class="field-group fg-phone">
              <span class="field-label fl-phone">${isPlain ? '' : `${escapeHtml(labels.phoneNo)}:`}</span>
              <span class="field-val" style="font-size:${metaFonts.phonePt}pt;">${escapeHtml(vm.phone)}</span>
            </div>

            <div class="grid-table">
              ${isPlain ? '' : `<img src="${PRINT_CHEF_WATERMARK_DATA_URI}" class="grid-watermark" />`}
              ${rowsHtml}
            </div>
            ${page.showBottomCharges ? bottomChargesHtml : ''}
          </div>
        </section>
      `;
    })
    .join('');

  const { meta } = PRINT_LAYOUT;

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Order ${escapeHtml(order.order_id)}</title>
        <style>
          @page { size: A4 portrait; margin: 0; }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: ${PRINT_FONT_FAMILY};
            color: #111;
            background: #fff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .a4-page {
            position: relative;
            width: ${PRINT_LAYOUT.pageWidthMm}mm;
            height: ${PRINT_LAYOUT.pageHeightMm}mm;
            overflow: hidden;
          }
          .page-break { page-break-after: always; }
          .calibration-layer {
            position: relative;
            width: ${PRINT_LAYOUT.pageWidthMm}mm;
            height: ${PRINT_LAYOUT.pageHeightMm}mm;
          }
          ${BANNER_CSS}
          .banner {
            position: absolute;
            top: 0;
            left: 0;
            width: ${PRINT_LAYOUT.pageWidthMm}mm;
          }
          .field-group {
            position: absolute;
            height: ${meta.rowHeightMm}mm;
            display: flex;
            align-items: center;
            overflow: hidden;
          }
          .fg-name { top: ${meta.row1TopMm}mm; left: ${meta.name.leftMm}mm; width: ${meta.name.widthMm}mm; }
          .fg-members { top: ${meta.row1TopMm}mm; left: ${meta.members.leftMm}mm; width: ${meta.members.widthMm}mm; }
          .fg-address { top: ${meta.row2TopMm}mm; left: ${meta.address.leftMm}mm; width: ${meta.address.widthMm}mm; }
          .fg-rate { top: ${meta.row2TopMm}mm; left: ${meta.rate.leftMm}mm; width: ${meta.rate.widthMm}mm; }
          .fg-time { top: ${meta.row3TopMm}mm; left: ${meta.time.leftMm}mm; width: ${meta.time.widthMm}mm; }
          .fg-phone { top: ${meta.row3TopMm}mm; left: ${meta.phone.leftMm}mm; width: ${meta.phone.widthMm}mm; }
          .field-label {
            font-size: 10.5pt;
            font-weight: 600;
            white-space: nowrap;
            flex-shrink: 0;
            color: ${isPlain ? 'transparent' : '#111111'};
            margin-right: ${isPlain ? '0' : '1.5mm'};
          }
          ${
            isPlain
              ? `
          .fl-name { width: ${meta.name.plainLabelWidthMm}mm; }
          .fl-members { width: ${meta.members.plainLabelWidthMm}mm; }
          .fl-address { width: ${meta.address.plainLabelWidthMm}mm; }
          .fl-rate { width: ${meta.rate.plainLabelWidthMm}mm; }
          .fl-time { width: ${meta.time.plainLabelWidthMm}mm; }
          .fl-phone { width: ${meta.phone.plainLabelWidthMm}mm; }
          `
              : ''
          }
          .field-val {
            flex: 1;
            min-width: 0;
            padding: 0 1.5mm;
            font-weight: ${isPlain ? 700 : 600};
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: ${meta.rowHeightMm - 0.4}mm;
          }
          .field-dotted { border-bottom: ${isPlain ? 'none' : '0.35mm dotted #333'}; }
          .grid-table {
            position: absolute;
            top: ${PRINT_LAYOUT.gridTopMm}mm;
            left: ${PRINT_LAYOUT.gridLeftMm}mm;
            width: ${PRINT_LAYOUT.gridWidthMm}mm;
            height: ${PRINT_LAYOUT.rowsPerPage * PRINT_LAYOUT.rowHeightMm}mm;
            border: ${isPlain ? 'none' : '0.35mm solid #222'};
          }
          .grid-watermark {
            position: absolute;
            top: 22mm;
            left: 24mm;
            width: 124mm;
            height: 124mm;
            object-fit: contain;
            opacity: 0.45;
            pointer-events: none;
            z-index: 0;
          }
          .grid-row {
            position: relative;
            z-index: 1;
            display: flex;
            height: ${PRINT_LAYOUT.rowHeightMm}mm;
            border-bottom: ${isPlain ? 'none' : '0.25mm solid #333'};
            overflow: hidden;
          }
          .grid-row:last-child { border-bottom: none; }
          .col-num {
            width: ${PRINT_LAYOUT.colNumWidthMm}mm;
            height: ${PRINT_LAYOUT.rowHeightMm}mm;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10pt;
            font-weight: 600;
            border-right: ${isPlain ? 'none' : '0.35mm solid #222'};
            flex-shrink: 0;
          }
          .col-item {
            flex: 1;
            height: ${PRINT_LAYOUT.rowHeightMm}mm;
            padding: 0 2.5mm;
            display: flex;
            align-items: center;
            justify-content: flex-start;
            gap: 2.5mm;
            overflow: hidden;
          }
          .col-item-split { padding: 0; gap: 0; }
          .col-item-main {
            flex: 1;
            min-width: 0;
            height: ${PRINT_LAYOUT.rowHeightMm}mm;
            padding: 0 2.5mm;
            display: flex;
            align-items: center;
            justify-content: flex-start;
            gap: 2mm;
            overflow: hidden;
          }
          .col-item-tiffin {
            width: ${PRINT_LAYOUT.tiffinColWidthMm}mm;
            flex-shrink: 0;
            height: ${PRINT_LAYOUT.rowHeightMm}mm;
            padding: 0 2.5mm;
            display: flex;
            align-items: center;
            justify-content: flex-start;
            gap: 2mm;
            overflow: hidden;
            border-left: ${isPlain ? 'none' : '0.35mm solid #222'};
          }
          .tiffin-heading { font-size: 10pt; font-weight: 700; text-decoration: underline; }
          .tiffin-num { font-size: 9.5pt; font-weight: 600; flex-shrink: 0; }
          .item-name { min-width: 0; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .item-qty { font-size: 9.8pt; font-weight: 700; white-space: nowrap; flex-shrink: 0; }
          .bottom-charges {
            position: absolute;
            top: ${PRINT_LAYOUT.bottomChargesTopMm}mm;
            right: ${PRINT_LAYOUT.bottomChargesRightMm}mm;
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 6mm;
            font-size: 9.5pt;
            font-weight: 700;
            color: #111;
          }
        </style>
      </head>
      <body>${pagesHtml}</body>
    </html>
  `;
}

export function printOrderA4(
  order: OrderDetail,
  mode: PrintMode,
  lang: AppLanguage,
  options?: { offsetXmm?: number; offsetYmm?: number; hideRate?: boolean }
): void {
  const html = buildOrderA4Html(order, mode, lang, options);
  printHtmlSafely(html);
}

export function buildCombinedListA4Html(
  combined: CombinedListResponse,
  lang: AppLanguage
): string {
  const labels = FIELD_LABELS[lang];
  const titleText = lang === 'te' ? 'కంబైన్డ్ వంటకాల జాబితా' : 'Combined Items List';
  const periodText =
    combined.start_date === combined.end_date
      ? combined.start_date
      : `${combined.start_date} – ${combined.end_date}`;
  const summaryText =
    lang === 'te'
      ? `${combined.total_orders} ఆర్డర్లు • మొత్తం ${combined.total_members} సభ్యులు`
      : `${combined.total_orders} orders • ${combined.total_members} total members`;

  const rowsHtml = combined.items
    .map((item, idx) => {
      const itemName = lang === 'te' ? item.name_te : item.name_en;
      const catName = lang === 'te' ? item.category_name_te : item.category_name_en;
      const showQty =
        item.total_quantity !== null &&
        item.total_quantity !== undefined &&
        categoryUsesQuantity(item.category_name_en);
      const qtyNum = showQty ? Number(item.total_quantity) : null;
      const unitLabel = item.quantity_type
        ? UNIT_LABELS[lang][item.quantity_type] ?? item.quantity_type
        : '';
      const membersText =
        lang === 'te' ? `${item.total_members} సభ్యులు` : `${item.total_members} members`;
      const qtyHtml =
        showQty && qtyNum !== null
          ? `<span class="badge badge-qty">${escapeHtml(`${qtyNum}${unitLabel ? ` ${unitLabel}` : ''}`)}</span>`
          : '';

      return `
        <div class="combined-row">
          <div class="row-num">${idx + 1}</div>
          <div class="row-main">
            <div class="item-name">${escapeHtml(itemName)}</div>
            <div class="item-cat">${escapeHtml(catName)}</div>
          </div>
          <div class="row-metrics">
            <span class="badge badge-members">${escapeHtml(membersText)}</span>
            ${qtyHtml}
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Combined List ${escapeHtml(combined.start_date)}</title>
        <style>
          @page { size: A4 portrait; margin: 8mm 0; }
          @page :first { margin-top: 0; }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: ${PRINT_FONT_FAMILY};
            color: #111;
            background: #fff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          ${BANNER_CSS}
          .banner { width: 100%; }
          .content { padding: 5mm 8mm 8mm; }
          .summary-bar {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 4mm;
            padding-bottom: 3mm;
            margin-bottom: 2mm;
            border-bottom: 0.5mm solid #1E3A8A;
          }
          .summary-title { font-size: 14pt; font-weight: 700; color: #111; }
          .summary-meta { font-size: 10pt; font-weight: 600; color: #444; }
          .combined-list { border: 0.35mm solid #D4C8BE; border-radius: 2mm; }
          .combined-row {
            display: flex;
            align-items: center;
            padding: 2.6mm 3mm;
            border-bottom: 0.25mm solid #E5DDD5;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .combined-row:last-child { border-bottom: none; }
          .row-num { width: 8mm; font-size: 9.5pt; font-weight: 700; color: #555; flex-shrink: 0; }
          .row-main { flex: 1; padding-right: 4mm; }
          .item-name { font-size: 11pt; font-weight: 700; color: #111; }
          .item-cat { font-size: 8.5pt; color: #666; margin-top: 0.5mm; }
          .row-metrics { display: flex; align-items: center; gap: 2mm; flex-shrink: 0; }
          .badge { font-size: 9.5pt; font-weight: 700; padding: 1mm 2.8mm; border-radius: 999px; }
          .badge-members { background: #F4EFEA; color: #1F140E; border: 0.25mm solid #D4C8BE; }
          .badge-qty { background: #FDECE8; color: #9A2A1A; }
        </style>
      </head>
      <body>
        ${renderBannerHtml(labels, PRINT_LEFT_BADGE_DATA_URI, PRINT_PROPRIETOR_PHOTO_DATA_URI)}
        <main class="content">
          <div class="summary-bar">
            <div class="summary-title">${escapeHtml(titleText)}</div>
            <div class="summary-meta">${escapeHtml(periodText)} • ${escapeHtml(summaryText)}</div>
          </div>
          <div class="combined-list">${rowsHtml}</div>
        </main>
      </body>
    </html>
  `;
}

export function printCombinedListA4(combined: CombinedListResponse, lang: AppLanguage): void {
  const html = buildCombinedListA4Html(combined, lang);
  printHtmlSafely(html);
}

export function printAlignmentTestA4(offsetXmm: number, offsetYmm: number): void {
  const sampleOrder: OrderDetail = {
    id: 0,
    order_id: 'TEST-ALIGN',
    customer: {
      id: 0,
      cust_code: 'TEST',
      customer_name: 'Ramesh Naidu (Test Name Alignment)',
      customer_name_te: 'రమేష్ నాయుడు (టెస్ట్ పేరు)',
      address: 'Yellama Bazar, Warangal',
      phone_number: '9000626805',
      location_link: null,
      latitude: null,
      longitude: null,
    },
    no_of_items: 25,
    delivery_date: '2026-11-28',
    delivery_time: '12:30:00',
    rate_per_plate: '220',
    auto_charges: null,
    advance: null,
    members: 150,
    assigned_driver_id: null,
    assigned_driver: null,
    no_of_spoons: 0,
    no_of_carriages: 0,
    no_of_tiffins: 0,
    other_utensils: null,
    status: 'pending',
    items: Array.from({ length: 25 }, (_, idx) => ({
      id: idx + 1,
      item_id: idx + 1,
      name_en: `Row ${idx + 1} Alignment Check`,
      name_te: `వరుస ${idx + 1} టెస్ట్ అలైన్‌మెంట్`,
      category_id: 1,
      category_name_en: 'Test',
      category_name_te: 'టెస్ట్',
      quantity_type: 'KGS',
      quantity: '5',
      sort_order: idx + 1,
      is_validated: false,
    })),
  };
  printOrderA4(sampleOrder, 'plain', 'te', { offsetXmm, offsetYmm });
}
