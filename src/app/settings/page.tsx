'use client';

import {
  CheckmarkCircle02Icon,
  Logout01Icon,
  Moon02Icon,
  PrinterIcon,
  Share01Icon,
  Sun03Icon,
  TextFontIcon,
  TranslationIcon,
  UtensilsIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useApp, type AppFontSize } from '@/context/AppContext';
import { printAlignmentTestA4 } from '@/services/printOrder';
import type { WhatsAppMode } from '@/services/shareOrder';

const WHATSAPP_MODE_OPTIONS: { key: WhatsAppMode; label: string; desc: string }[] = [
  { key: 'auto', label: 'Auto (Ask)', desc: 'Opens wa.me (choose App or Web)' },
  { key: 'web', label: 'WhatsApp Web', desc: 'Opens web.whatsapp.com directly' },
  { key: 'app', label: 'WhatsApp App', desc: 'Opens Desktop App directly' },
];

const FONT_OPTIONS: { key: AppFontSize; label: string; sample: string }[] = [
  { key: 'low', label: 'Low', sample: '14px' },
  { key: 'medium', label: 'Medium', sample: '16px' },
  { key: 'high', label: 'High', sample: '18px' },
  { key: 'xl', label: 'Extra Large', sample: '20px' },
];

export default function SettingsPage() {
  const { t } = useTranslation();
  const {
    userProfile,
    language,
    setLanguage,
    theme,
    setTheme,
    fontSize,
    setFontSize,
    printOffsetXmm,
    printOffsetYmm,
    whatsappMode,
    setPrintOffsets,
    setWhatsappMode,
    signOut,
  } = useApp();

  const isDriver = userProfile?.role === 'driver';
  const [testingPrint, setTestingPrint] = useState(false);

  const handleTestPrint = () => {
    setTestingPrint(true);
    try {
      printAlignmentTestA4(printOffsetXmm, printOffsetYmm);
    } finally {
      setTestingPrint(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header Card */}
      <div className="snc-card px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/sri-nilaya-logo.jpg"
            alt={t('appName')}
            className="w-10 h-10 rounded-full object-cover border border-[#E8DFD5] shrink-0"
          />
          <h1 className="text-xl font-bold text-[#1F140E]">{t('settings.title')}</h1>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF7F2] border border-[#E8DFD5] text-[#6E5C52]">
          v1.0
        </span>
      </div>

      {/* Theme Section */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5C52] px-1">
          Appearance
        </p>
        <div className="snc-card p-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`px-4 py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer ${
              theme === 'light'
                ? 'bg-[#7C2D12] text-white'
                : 'bg-transparent text-[#6E5C52] hover:bg-[#FAF7F2]'
            }`}
          >
            <HugeiconsIcon icon={Sun03Icon} size={17} />
            Light Theme
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`px-4 py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'bg-[#7C2D12] text-white'
                : 'bg-transparent text-[#6E5C52] hover:bg-[#FAF7F2]'
            }`}
          >
            <HugeiconsIcon icon={Moon02Icon} size={17} />
            Dark Theme
          </button>
        </div>
      </div>

      {/* Font Size Section */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5C52] px-1">
          Font Size
        </p>
        <div className="snc-card p-4 space-y-3">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1F140E]">
            <span className="w-8 h-8 rounded-full bg-[#F5EFE8] flex items-center justify-center text-[#6E5C52]">
              <HugeiconsIcon icon={TextFontIcon} size={16} />
            </span>
            <span>Auto-Adjust Display Size</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FONT_OPTIONS.map((opt) => {
              const active = fontSize === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFontSize(opt.key)}
                  className={`px-3 py-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7C2D12] text-white border-[#7C2D12]'
                      : 'bg-[#FAF7F2] text-[#1F140E] border-[#E8DFD5] hover:bg-[#F5EFE8]'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      active ? 'text-white/80' : 'text-[#6E5C52]'
                    }`}
                  >
                    {opt.sample}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Language Section */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5C52] px-1">
          {t('settings.language')}
        </p>
        <div className="snc-card divide-y divide-[#E8DFD5] overflow-hidden">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#FAF7F2] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-[#F5EFE8] flex items-center justify-center text-[#6E5C52]">
                <HugeiconsIcon icon={TranslationIcon} size={16} />
              </span>
              <span className="text-sm font-semibold text-[#1F140E]">
                {t('settings.english')}
              </span>
            </div>
            {language === 'en' ? (
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} className="text-[#7C2D12]" />
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setLanguage('te')}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#FAF7F2] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-[#F5EFE8] flex items-center justify-center text-[#6E5C52]">
                <HugeiconsIcon icon={TranslationIcon} size={16} />
              </span>
              <span className="text-sm font-semibold text-[#1F140E]">
                {t('settings.telugu')}
              </span>
            </div>
            {language === 'te' ? (
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} className="text-[#7C2D12]" />
            ) : null}
          </button>
        </div>
      </div>

      {/* Printer Calibration Section (Hidden for Drivers) */}
      {!isDriver ? (
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5C52] px-1">
            {t('settings.printerCalibration')}
          </p>
          <div className="snc-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-[#F5EFE8] flex items-center justify-center text-[#6E5C52]">
                  <HugeiconsIcon icon={PrinterIcon} size={16} />
                </span>
                <span className="text-sm font-semibold text-[#1F140E]">
                  A4 / Thermal Print Alignment
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D]">
                Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E8DFD5]">
              <div className="flex items-center justify-between bg-[#FAF7F2] rounded-xl px-4 py-2.5 border border-[#E8DFD5]">
                <span className="text-xs font-medium text-[#6E5C52]">{t('settings.offsetX')}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintOffsets(printOffsetXmm - 0.5, printOffsetYmm)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#E8DFD5] text-sm font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold w-14 text-center">
                    {printOffsetXmm.toFixed(1)} mm
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrintOffsets(printOffsetXmm + 0.5, printOffsetYmm)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#E8DFD5] text-sm font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-[#FAF7F2] rounded-xl px-4 py-2.5 border border-[#E8DFD5]">
                <span className="text-xs font-medium text-[#6E5C52]">{t('settings.offsetY')}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintOffsets(printOffsetXmm, printOffsetYmm - 0.5)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#E8DFD5] text-sm font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold w-14 text-center">
                    {printOffsetYmm.toFixed(1)} mm
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrintOffsets(printOffsetXmm, printOffsetYmm + 0.5)}
                    className="w-7 h-7 rounded-lg bg-white border border-[#E8DFD5] text-sm font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestPrint}
              disabled={testingPrint}
              className="px-4 py-2 rounded-full border border-[#7C2D12] text-[#7C2D12] text-xs font-semibold hover:bg-[#F3D8CC]/40 transition-colors cursor-pointer"
            >
              {t('print.testGrid')}
            </button>
          </div>
        </div>
      ) : null}

      {/* WhatsApp Share Mode Section */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5C52] px-1">
          WhatsApp Share
        </p>
        <div className="snc-card p-4 space-y-3">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1F140E]">
            <span className="w-8 h-8 rounded-full bg-[#F5EFE8] flex items-center justify-center text-[#6E5C52]">
              <HugeiconsIcon icon={Share01Icon} size={16} />
            </span>
            <span>Open WhatsApp Using</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {WHATSAPP_MODE_OPTIONS.map((opt) => {
              const active = whatsappMode === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setWhatsappMode(opt.key)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7C2D12] text-white border-[#7C2D12]'
                      : 'bg-[#FAF7F2] text-[#1F140E] border-[#E8DFD5] hover:bg-[#F5EFE8]'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      active ? 'text-white/80' : 'text-[#6E5C52]'
                    }`}
                  >
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Account & Sign Out Card */}
      <div className="snc-card px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs font-medium text-[#6E5C52]">
          Signed in as{' '}
          <span className="font-bold text-[#1F140E]">
            {userProfile?.full_name || userProfile?.email || 'User'}
          </span>{' '}
          ({userProfile?.role || 'staff'})
        </p>

        <button
          type="button"
          onClick={signOut}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] text-xs font-semibold transition-colors cursor-pointer"
        >
          <HugeiconsIcon icon={Logout01Icon} size={15} />
          {t('auth.signOut')}
        </button>
      </div>
    </div>
  );
}
