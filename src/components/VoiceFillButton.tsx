'use client';

import { Mic, Sparkles, Square, X } from 'lucide-react';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { api } from '@/services/api';
import type { VoiceFillExtractResponse } from '@/types/api';

interface VoiceFillButtonProps {
  currentValues?: Record<string, unknown>;
  onExtractionStart: () => number;
  onExtracted: (sessionId: number, data: VoiceFillExtractResponse) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VoiceFillButton({
  currentValues,
  onExtractionStart,
  onExtracted,
  onError,
  disabled = false,
}: VoiceFillButtonProps) {
  const { t } = useTranslation();
  const {
    state,
    setState,
    elapsedSec,
    audioLevel,
    maxDurationSec,
    errorCode,
    clearError,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useVoiceRecorder();

  const abortRef = useRef<AbortController | null>(null);
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    if (errorCode) {
      onError(t(`voiceFill.${errorCode}`));
      clearError();
    }
  }, [errorCode, clearError, onError, t]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const uploadAudio = async (blob: Blob, mimeType: string) => {
    const sessionId = onExtractionStart();
    setState('extracting');

    const controller = new AbortController();
    abortRef.current = controller;

    const ext = mimeType.includes('mp4')
      ? 'm4a'
      : mimeType.includes('ogg')
      ? 'ogg'
      : 'webm';
    const requestId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const formData = new FormData();
    formData.append('audio', blob, `voice-order.${ext}`);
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
      onError(err instanceof Error && err.message ? err.message : t('voiceFill.failed'));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setState('idle');
    }
  };

  useEffect(() => {
    if (state === 'recording' && elapsedSec >= maxDurationSec && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      void stopRecording().then((audio) => {
        if (audio) {
          void uploadAudio(audio.blob, audio.mimeType);
        }
      });
    }
    if (state !== 'recording') {
      autoTriggeredRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsedSec, maxDurationSec, state]);

  const handleStopAndFill = async () => {
    const audio = await stopRecording();
    if (!audio) return;
    await uploadAudio(audio.blob, audio.mimeType);
  };

  const handleAbortExtracting = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState('idle');
  };

  const isActive = state === 'recording' || state === 'extracting';
  const orbScale = state === 'recording' ? 1 + audioLevel * 0.28 : 1;
  const barMultipliers = [0.45, 0.75, 1, 0.85, 0.6, 0.92, 0.5];

  return (
    <>
      <button
        type="button"
        disabled={disabled || isActive}
        title={t('voiceFill.consentHint')}
        onClick={() => void startRecording()}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF7F2] hover:bg-[#F5EFE8] border border-[#E8DFD5] text-[#7C2D12] text-xs font-semibold cursor-pointer disabled:opacity-50"
      >
        <Mic className="w-3.5 h-3.5" />
        <span>{t('voiceFill.button')}</span>
      </button>

      {isActive ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="snc-voice-3d-stage w-full max-w-sm">
            <div className="snc-voice-3d-card rounded-3xl p-6 sm:p-7 flex flex-col items-center text-center gap-5">
              {/* Header */}
              <div className="w-full flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      state === 'recording'
                        ? 'bg-[#EF4444] animate-pulse'
                        : 'bg-[#F97316] animate-ping'
                    }`}
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6E5C52]">
                    {state === 'recording' ? t('voiceFill.recording') : t('voiceFill.extracting')}
                  </span>
                </div>
                {state === 'recording' ? (
                  <span className="text-xs font-bold tabular-nums text-[#7C2D12]">
                    {formatTimer(elapsedSec)} / {formatTimer(maxDurationSec)}
                  </span>
                ) : null}
              </div>

              {/* 3D Interactive Orb & Orbiting Rings */}
              <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center my-1">
                {/* Ambient glow */}
                <div
                  className="absolute inset-4 rounded-full blur-2xl transition-transform duration-150"
                  style={{
                    background:
                      state === 'recording'
                        ? 'radial-gradient(circle, rgba(234,88,12,0.45), rgba(124,45,18,0.12))'
                        : 'radial-gradient(circle, rgba(251,146,60,0.55), rgba(194,65,12,0.18))',
                    transform: `scale(${orbScale})`,
                  }}
                />

                {/* 3D Orbiting Rings */}
                <div
                  className="snc-orbit-ring-1 absolute inset-1 rounded-full border-2 border-[#EA580C]/45"
                  style={{
                    animationDuration: state === 'extracting' ? '1.8s' : '4.2s',
                  }}
                />
                <div
                  className="snc-orbit-ring-2 absolute inset-3 rounded-full border-2 border-[#FB923C]/50"
                  style={{
                    animationDuration: state === 'extracting' ? '2.2s' : '5.4s',
                  }}
                />
                <div
                  className="snc-orbit-ring-3 absolute inset-5 rounded-full border border-dashed border-[#FDBA74]/60"
                  style={{
                    animationDuration: state === 'extracting' ? '2.6s' : '6.8s',
                  }}
                />

                {/* 3D Core Sphere */}
                <div
                  className="snc-float-orb relative w-20 h-20 sm:w-22 sm:h-22 rounded-full flex items-center justify-center shadow-[0_14px_32px_rgba(194,65,12,0.45)] transition-transform duration-75"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 28%, #FB923C 0%, #C2410C 52%, #5C1909 100%)',
                    transform: `scale(${orbScale})`,
                  }}
                >
                  {state === 'recording' ? (
                    <Mic className="w-8 h-8 text-white drop-shadow" />
                  ) : (
                    <Sparkles className="w-8 h-8 text-white animate-pulse drop-shadow" />
                  )}
                </div>
              </div>

              {/* Reactive Audio Bars (Recording) / Extraction Progress Bars */}
              <div className="h-8 flex items-center justify-center gap-1.5">
                {barMultipliers.map((mult, idx) => {
                  const heightPx =
                    state === 'recording'
                      ? Math.max(8, Math.round(8 + audioLevel * 24 * mult))
                      : undefined;
                  return (
                    <span
                      key={idx}
                      className={`w-1.5 rounded-full bg-[#EA580C] transition-all duration-100 ${
                        state === 'extracting' ? 'animate-pulse' : ''
                      }`}
                      style={{
                        height:
                          state === 'extracting'
                            ? `${10 + ((idx * 7) % 18)}px`
                            : `${heightPx}px`,
                        animationDelay: state === 'extracting' ? `${idx * 120}ms` : undefined,
                      }}
                    />
                  );
                })}
              </div>

              <p className="text-xs text-[#6E5C52] leading-relaxed max-w-xs">
                {t('voiceFill.consentHint')}
              </p>

              {/* Actions */}
              <div className="w-full flex items-center justify-center gap-3 pt-1">
                {state === 'recording' ? (
                  <>
                    <button
                      type="button"
                      onClick={cancelRecording}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F5EFE8] border border-[#E8DFD5] text-[#1F140E] text-xs font-semibold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      {t('voiceFill.cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={handleStopAndFill}
                      className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#7C2D12] hover:bg-[#5C1909] text-white text-xs font-semibold shadow-md cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      {t('voiceFill.stopAndFill')}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleAbortExtracting}
                    className="px-6 py-2.5 rounded-full bg-[#F5EFE8] border border-[#E8DFD5] text-[#1F140E] text-xs font-semibold cursor-pointer"
                  >
                    {t('voiceFill.cancel')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
