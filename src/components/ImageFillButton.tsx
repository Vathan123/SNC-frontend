'use client';

import { ImagePlus, Sparkles, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { api } from '@/services/api';
import type { VoiceFillExtractResponse } from '@/types/api';

interface ImageFillButtonProps {
  currentValues?: Record<string, unknown>;
  onExtractionStart: () => number;
  onExtracted: (sessionId: number, data: VoiceFillExtractResponse) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function ImageFillButton({
  currentValues,
  onExtractionStart,
  onExtracted,
  onError,
  disabled = false,
}: ImageFillButtonProps) {
  const { t } = useTranslation();
  const [extracting, setExtracting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      onError(t('imageFill.tooLarge'));
      return;
    }

    const sessionId = onExtractionStart();
    setExtracting(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const requestId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const formData = new FormData();
    formData.append('image', file, file.name || 'order-image.jpg');
    formData.append('form_type', 'order_form');
    formData.append('request_id', requestId);
    if (currentValues) {
      formData.append('current_values', JSON.stringify(currentValues));
    }

    try {
      const result = await api.voiceFillExtract(formData, controller.signal);
      onExtracted(sessionId, result);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      onError(err instanceof Error && err.message ? err.message : t('imageFill.failed'));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setExtracting(false);
    }
  };

  const handleAbort = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setExtracting(false);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />
      <button
        type="button"
        disabled={disabled || extracting}
        title={t('imageFill.consentHint')}
        onClick={() => inputRef.current?.click()}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF7F2] hover:bg-[#F5EFE8] border border-[#E8DFD5] text-[#7C2D12] text-xs font-semibold cursor-pointer disabled:opacity-50"
      >
        <ImagePlus className="w-3.5 h-3.5" />
        <span>{t('imageFill.button')}</span>
      </button>

      {extracting ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="snc-voice-3d-stage w-full max-w-sm">
            <div className="snc-voice-3d-card rounded-3xl p-6 sm:p-7 flex flex-col items-center text-center gap-5">
              <div className="w-full flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F97316] animate-ping" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6E5C52]">
                    {t('imageFill.extracting')}
                  </span>
                </div>
              </div>

              <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center my-1">
                <div
                  className="absolute inset-4 rounded-full blur-2xl"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(251,146,60,0.55), rgba(194,65,12,0.18))',
                  }}
                />
                <div
                  className="snc-orbit-ring-1 absolute inset-1 rounded-full border-2 border-[#EA580C]/45"
                  style={{ animationDuration: '1.8s' }}
                />
                <div
                  className="snc-orbit-ring-2 absolute inset-3 rounded-full border-2 border-[#FB923C]/50"
                  style={{ animationDuration: '2.2s' }}
                />
                <div
                  className="snc-orbit-ring-3 absolute inset-5 rounded-full border border-dashed border-[#FDBA74]/60"
                  style={{ animationDuration: '2.6s' }}
                />
                <div
                  className="snc-float-orb relative w-20 h-20 sm:w-22 sm:h-22 rounded-full flex items-center justify-center shadow-[0_14px_32px_rgba(194,65,12,0.45)]"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 28%, #FB923C 0%, #C2410C 52%, #5C1909 100%)',
                  }}
                >
                  <Sparkles className="w-8 h-8 text-white animate-pulse drop-shadow" />
                </div>
              </div>

              <p className="text-xs text-[#6E5C52] leading-relaxed max-w-xs">
                {t('imageFill.consentHint')}
              </p>

              <button
                type="button"
                onClick={handleAbort}
                className="flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-[#F5EFE8] border border-[#E8DFD5] text-[#1F140E] text-xs font-semibold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {t('voiceFill.cancel')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
