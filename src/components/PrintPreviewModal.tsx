'use client';

import {
  Cancel01Icon,
  PrinterIcon,
  Share01Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  PRINT_CHEF_WATERMARK_DATA_URI,
  PRINT_LEFT_BADGE_DATA_URI,
  PRINT_PROPRIETOR_PHOTO_DATA_URI,
} from '@/assets/printReferenceDataUri';
import {
  buildOrderPrintViewModel,
  getMetaFieldFontSizes,
  PRINT_LAYOUT,
  type PrintCellData,
} from '@/services/printOrder';
import type { AppLanguage, OrderDetail, PrintMode } from '@/types/api';

const PT_TO_MM = 0.352778;

interface PrintPreviewModalProps {
  visible: boolean;
  order: OrderDetail | null;
  initialMode: PrintMode;
  language: AppLanguage;
  hideRate: boolean;
  offsetXmm: number;
  offsetYmm: number;
  onChangeOffsets: (x: number, y: number) => void;
  onPrint: (mode: PrintMode) => void;
  onShare?: () => void;
  onClose: () => void;
}

export function PrintPreviewModal({
  visible,
  order,
  initialMode,
  language,
  hideRate,
  offsetXmm,
  offsetYmm,
  onChangeOffsets,
  onPrint,
  onShare,
  onClose,
}: PrintPreviewModalProps) {
  const { t } = useTranslation();
  const [previewMode, setPreviewMode] = useState<PrintMode>(initialMode);
  const [showPlainRefOverlay, setShowPlainRefOverlay] = useState(true);
  const [pageIdx, setPageIdx] = useState(0);
  const [zoom, setZoom] = useState<1 | 1.25 | 1.5>(1);
  const [baseSheetWidth, setBaseSheetWidth] = useState(620);

  React.useEffect(() => {
    const updateWidth = () => {
      setBaseSheetWidth(Math.min(620, Math.max(280, window.innerWidth - 56)));
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  React.useEffect(() => {
    if (visible) {
      setPreviewMode(initialMode);
      setPageIdx(0);
    }
  }, [visible, initialMode]);

  const vm = useMemo(
    () => (order ? buildOrderPrintViewModel(order, language, { hideRate }) : null),
    [order, language, hideRate]
  );

  if (!visible || !order || !vm) return null;

  const safePageIdx = Math.min(pageIdx, Math.max(0, vm.pages.length - 1));
  const currentPage = vm.pages[safePageIdx];
  const isPlain = previewMode === 'plain';
  const metaFonts = getMetaFieldFontSizes(vm, isPlain);

  const sheetWidth = baseSheetWidth * zoom;
  const scale = sheetWidth / PRINT_LAYOUT.pageWidthMm;
  const sheetHeight = PRINT_LAYOUT.pageHeightMm * scale;
  const mm = (val: number) => val * scale;
  const pt = (val: number) => val * PT_TO_MM * scale;
  const { meta } = PRINT_LAYOUT;

  const renderCell = (cell: PrintCellData | null, prefix?: React.ReactNode) => {
    if (!cell) return null;
    return (
      <div className="flex items-center gap-1.5 min-w-0 w-full">
        {prefix}
        <span
          className="font-semibold text-[#111] truncate"
          style={{
            fontSize: `${pt(cell.fontPt)}px`,
            lineHeight: `${mm(PRINT_LAYOUT.rowHeightMm * 0.85)}px`,
          }}
        >
          {cell.name}
        </span>
        {cell.qty ? (
          <span
            className="font-bold text-[#111] shrink-0 whitespace-nowrap"
            style={{ fontSize: `${pt(9.8)}px` }}
          >
            {cell.qty}
          </span>
        ) : null}
      </div>
    );
  };

  const renderMetaField = (
    box: { leftMm: number; widthMm: number; plainLabelWidthMm: number },
    topMm: number,
    label: string,
    value: string,
    valueFontPt: number,
    dotted: boolean
  ) => (
    <div
      className="absolute flex items-center overflow-hidden"
      style={{
        top: mm(topMm),
        left: mm(box.leftMm),
        width: mm(box.widthMm),
        height: mm(meta.rowHeightMm),
      }}
    >
      {isPlain ? (
        <div style={{ width: mm(box.plainLabelWidthMm), flexShrink: 0 }} />
      ) : (
        <span
          className="font-semibold text-[#111] whitespace-nowrap shrink-0"
          style={{ fontSize: pt(10.5), marginRight: mm(1.5) }}
        >
          {label}
        </span>
      )}
      <div
        className="flex-1 min-w-0 overflow-hidden"
        style={{
          paddingLeft: mm(1.5),
          paddingRight: mm(1.5),
          borderBottom:
            !isPlain && dotted ? `${Math.max(1, mm(0.35))}px dotted #444` : 'none',
        }}
      >
        <span
          className="block truncate text-[#111]"
          style={{
            fontWeight: isPlain ? 700 : 600,
            fontSize: pt(valueFontPt),
            lineHeight: `${mm(meta.rowHeightMm * 0.9)}px`,
          }}
        >
          {value}
        </span>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="snc-card w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden bg-white">
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E8DFD5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F5EFE8] flex items-center justify-center text-[#1F140E] cursor-pointer"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} />
            </button>
            <div>
              <h3 className="text-sm font-bold text-[#1F140E]">{t('print.previewTitle')}</h3>
              <p className="text-xs text-[#6E5C52]">
                #{order.order_id} • {isPlain ? t('print.printAsPlain') : t('print.printAsFormat')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switch */}
            <div className="inline-flex rounded-full bg-[#F5EFE8] p-1 border border-[#E8DFD5]">
              <button
                type="button"
                onClick={() => setPreviewMode('plain')}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  isPlain ? 'bg-[#7C2D12] text-white' : 'text-[#6E5C52]'
                }`}
              >
                {t('print.plainTab')}
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('format')}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  !isPlain ? 'bg-[#7C2D12] text-white' : 'text-[#6E5C52]'
                }`}
              >
                {t('print.formatTab')}
              </button>
            </div>

            {isPlain ? (
              <button
                type="button"
                onClick={() => setShowPlainRefOverlay((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  showPlainRefOverlay
                    ? 'bg-[#7C2D12] text-white border-[#7C2D12]'
                    : 'bg-[#FAF7F2] text-[#6E5C52] border-[#E8DFD5]'
                }`}
              >
                <HugeiconsIcon
                  icon={showPlainRefOverlay ? ViewIcon : ViewOffSlashIcon}
                  size={14}
                />
                {showPlainRefOverlay ? t('print.refOverlayOn') : t('print.refOverlayOff')}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setZoom((z) => (z === 1 ? 1.25 : z === 1.25 ? 1.5 : 1))}
              className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-xs font-semibold text-[#1F140E] cursor-pointer"
            >
              {zoom}x
            </button>

            {onShare ? (
              <button
                type="button"
                onClick={onShare}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8DFD5] text-xs font-semibold text-[#1F140E] cursor-pointer"
              >
                <HugeiconsIcon icon={Share01Icon} size={14} />
                {t('orders.share')}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => onPrint(previewMode)}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#7C2D12] hover:bg-[#5C1909] text-white text-xs font-semibold cursor-pointer"
            >
              <HugeiconsIcon icon={PrinterIcon} size={14} />
              {t('orders.print')}
            </button>
          </div>
        </div>

        {/* Plain Calibration Nudge Bar */}
        {isPlain ? (
          <div className="px-5 py-2 border-b border-[#E8DFD5] bg-[#FAF7F2] flex flex-wrap items-center justify-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#6E5C52]">X:</span>
              <button
                type="button"
                onClick={() => onChangeOffsets(offsetXmm - 0.5, offsetYmm)}
                className="w-6 h-6 rounded bg-white border border-[#E8DFD5] font-bold cursor-pointer"
              >
                -
              </button>
              <span className="font-mono font-bold w-14 text-center">{offsetXmm.toFixed(1)}mm</span>
              <button
                type="button"
                onClick={() => onChangeOffsets(offsetXmm + 0.5, offsetYmm)}
                className="w-6 h-6 rounded bg-white border border-[#E8DFD5] font-bold cursor-pointer"
              >
                +
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#6E5C52]">Y:</span>
              <button
                type="button"
                onClick={() => onChangeOffsets(offsetXmm, offsetYmm - 0.5)}
                className="w-6 h-6 rounded bg-white border border-[#E8DFD5] font-bold cursor-pointer"
              >
                -
              </button>
              <span className="font-mono font-bold w-14 text-center">{offsetYmm.toFixed(1)}mm</span>
              <button
                type="button"
                onClick={() => onChangeOffsets(offsetXmm, offsetYmm + 0.5)}
                className="w-6 h-6 rounded bg-white border border-[#E8DFD5] font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        ) : null}

        {/* A4 Sheet Canvas */}
        <div className="flex-1 overflow-auto bg-[#E5E0DA] p-4 sm:p-6 flex justify-center">
          <div
            className="relative bg-white shadow-xl overflow-hidden shrink-0 text-[#111]"
            style={{ width: sheetWidth, height: sheetHeight }}
          >
            {isPlain && showPlainRefOverlay ? (
              <img
                src="/print-format-reference.jpg"
                alt="Pre-printed reference sheet"
                className="absolute inset-0 w-full h-full object-fill pointer-events-none"
              />
            ) : null}

            <div
              className="absolute inset-0"
              style={{
                transform: isPlain
                  ? `translate(${mm(offsetXmm)}px, ${mm(offsetYmm)}px)`
                  : undefined,
              }}
            >
              {/* Banner in Format mode */}
              {!isPlain ? (
                <div
                  className="flex items-center text-white"
                  style={{
                    height: mm(PRINT_LAYOUT.bannerHeightMm),
                    padding: `${mm(2)}px ${mm(2.5)}px`,
                    background: 'linear-gradient(180deg, #2D3264 0%, #314C8C 42%, #247BB9 100%)',
                  }}
                >
                  <div
                    className="rounded-full overflow-hidden bg-white shrink-0"
                    style={{
                      width: mm(38),
                      height: mm(38),
                      border: `${Math.max(1, mm(0.45))}px solid #fff`,
                    }}
                  >
                    <img
                      src={PRINT_LEFT_BADGE_DATA_URI}
                      alt="Sri Nilaya Badge"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-center" style={{ padding: `0 ${mm(3)}px` }}>
                    <div
                      className="font-extrabold leading-tight"
                      style={{
                        fontSize: pt(28),
                        color: '#DC2626',
                        WebkitTextStroke: `${mm(0.8)}px #FFFFFF`,
                        paintOrder: 'stroke fill',
                      }}
                    >
                      {vm.labels.brand}
                    </div>
                    <div
                      className="mx-auto font-extrabold text-white"
                      style={{
                        width: '94%',
                        background: '#15803D',
                        border: `${Math.max(1, mm(0.55))}px solid #FDE047`,
                        fontSize: pt(13.8),
                        padding: `${mm(0.7)}px ${mm(4)}px`,
                        borderRadius: mm(2),
                        margin: `${mm(1)}px auto`,
                      }}
                    >
                      {vm.labels.subBrand}
                    </div>
                    <div className="font-semibold text-white" style={{ fontSize: pt(10.2) }}>
                      {vm.labels.addressLine}
                    </div>
                    <div className="font-bold text-white" style={{ fontSize: pt(10.8) }}>
                      {vm.labels.contactLine}
                    </div>
                    <div
                      className="font-extrabold"
                      style={{
                        fontSize: pt(12),
                        color: '#DC2626',
                        WebkitTextStroke: `${mm(0.38)}px #FFFFFF`,
                        paintOrder: 'stroke fill',
                      }}
                    >
                      {vm.labels.propLine}
                    </div>
                  </div>
                  <div
                    className="rounded-full overflow-hidden bg-white shrink-0"
                    style={{
                      width: mm(38),
                      height: mm(38),
                      border: `${Math.max(1, mm(0.45))}px solid #fff`,
                    }}
                  >
                    <img
                      src={PRINT_PROPRIETOR_PHOTO_DATA_URI}
                      alt="Proprietor"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              ) : null}

              {/* Metadata Fields */}
              {renderMetaField(
                meta.name,
                meta.row1TopMm,
                `${vm.labels.name}:`,
                vm.customerName,
                metaFonts.namePt,
                true
              )}
              {renderMetaField(
                meta.members,
                meta.row1TopMm,
                vm.labels.members,
                vm.members,
                metaFonts.membersPt,
                true
              )}
              {renderMetaField(
                meta.address,
                meta.row2TopMm,
                `${vm.labels.address}:`,
                vm.address,
                metaFonts.addressPt,
                true
              )}
              {renderMetaField(
                meta.rate,
                meta.row2TopMm,
                `${vm.labels.ratePerPlate}:`,
                vm.rate,
                metaFonts.ratePt,
                true
              )}
              {renderMetaField(
                meta.time,
                meta.row3TopMm,
                `${vm.labels.time}:`,
                vm.deliveryTime,
                metaFonts.timePt,
                false
              )}
              {renderMetaField(
                meta.phone,
                meta.row3TopMm,
                `${vm.labels.phoneNo}:`,
                vm.phone,
                metaFonts.phonePt,
                false
              )}

              {/* 25-Row Numbered Grid */}
              <div
                className="absolute"
                style={{
                  top: mm(PRINT_LAYOUT.gridTopMm),
                  left: mm(PRINT_LAYOUT.gridLeftMm),
                  width: mm(PRINT_LAYOUT.gridWidthMm),
                  height: mm(PRINT_LAYOUT.rowsPerPage * PRINT_LAYOUT.rowHeightMm),
                  border: isPlain ? 'none' : `${Math.max(1, mm(0.35))}px solid #222`,
                }}
              >
                {!isPlain ? (
                  <img
                    src={PRINT_CHEF_WATERMARK_DATA_URI}
                    alt=""
                    className="absolute pointer-events-none object-contain"
                    style={{
                      top: mm(22),
                      left: mm(24),
                      width: mm(124),
                      height: mm(124),
                      opacity: 0.45,
                    }}
                  />
                ) : null}

                {currentPage.rows.map((row, rIdx) => (
                  <div
                    key={row.rowNum}
                    className="relative z-10 flex overflow-hidden"
                    style={{
                      height: mm(PRINT_LAYOUT.rowHeightMm),
                      borderBottom:
                        !isPlain && rIdx < currentPage.rows.length - 1
                          ? `${Math.max(0.5, mm(0.25))}px solid #333`
                          : 'none',
                    }}
                  >
                    <div
                      className="flex items-center justify-center font-semibold shrink-0"
                      style={{
                        width: mm(PRINT_LAYOUT.colNumWidthMm),
                        height: mm(PRINT_LAYOUT.rowHeightMm),
                        fontSize: pt(10),
                        borderRight: isPlain ? 'none' : `${Math.max(1, mm(0.35))}px solid #222`,
                      }}
                    >
                      {isPlain ? '' : row.rowNum}
                    </div>
                    {!vm.hasTiffins ? (
                      <div
                        className="flex-1 flex items-center overflow-hidden"
                        style={{ padding: `0 ${mm(2.5)}px` }}
                      >
                        {renderCell(row.mainItem)}
                      </div>
                    ) : (
                      <div className="flex-1 flex overflow-hidden">
                        <div
                          className="flex-1 min-w-0 flex items-center overflow-hidden"
                          style={{ padding: `0 ${mm(2.5)}px` }}
                        >
                          {renderCell(row.mainItem)}
                        </div>
                        <div
                          className="shrink-0 flex items-center overflow-hidden"
                          style={{
                            width: mm(PRINT_LAYOUT.tiffinColWidthMm),
                            padding: `0 ${mm(2.5)}px`,
                            borderLeft: isPlain
                              ? 'none'
                              : `${Math.max(1, mm(0.35))}px solid #222`,
                          }}
                        >
                          {row.tiffinHeading ? (
                            <span
                              className="font-bold underline"
                              style={{ fontSize: pt(10) }}
                            >
                              {row.tiffinHeading}
                            </span>
                          ) : row.tiffinItem && row.tiffinIndex !== undefined ? (
                            renderCell(
                              row.tiffinItem,
                              <span
                                className="font-semibold shrink-0"
                                style={{ fontSize: pt(9.5) }}
                              >
                                {row.tiffinIndex}.
                              </span>
                            )
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Bottom Charges */}
              {currentPage.showBottomCharges && (vm.advanceVal || vm.autoChargeVal) ? (
                <div
                  className="absolute flex items-center justify-end font-bold text-[#111]"
                  style={{
                    top: mm(PRINT_LAYOUT.bottomChargesTopMm),
                    right: mm(PRINT_LAYOUT.bottomChargesRightMm),
                    gap: mm(6),
                    fontSize: pt(9.5),
                  }}
                >
                  {vm.advanceVal ? (
                    <span>
                      {vm.labels.advance}: {vm.advanceVal}
                    </span>
                  ) : null}
                  {vm.autoChargeVal ? (
                    <span>
                      {vm.labels.autoCharge}: {vm.autoChargeVal}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Page Navigation if multi-page */}
        {vm.pages.length > 1 ? (
          <div className="px-5 py-2.5 border-t border-[#E8DFD5] flex items-center justify-center gap-4 text-xs">
            <button
              type="button"
              disabled={safePageIdx === 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              className="px-3 py-1 rounded-full bg-[#F5EFE8] font-semibold disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="font-semibold text-[#1F140E]">
              {t('print.pageCounter', { current: safePageIdx + 1, total: vm.pages.length })}
            </span>
            <button
              type="button"
              disabled={safePageIdx >= vm.pages.length - 1}
              onClick={() => setPageIdx((p) => Math.min(vm.pages.length - 1, p + 1))}
              className="px-3 py-1 rounded-full bg-[#F5EFE8] font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
