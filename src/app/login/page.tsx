'use client';

import {
  ArrowRight01Icon,
  Clock01Icon,
  LockPasswordIcon,
  Mail01Icon,
  PrinterIcon,
  Restaurant01Icon,
  UtensilsIcon,
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { supabase } from '@/services/supabase';

const REMEMBER_IDENTIFIER_KEY = 'copper_pot_remember_identifier';

const FEATURE_HIGHLIGHTS = [
  {
    icon: Restaurant01Icon,
    title: 'Event Menus',
    subtitle: 'Trays & bulk packs',
  },
  {
    icon: Clock01Icon,
    title: 'Live Dispatch',
    subtitle: 'Venue delivery slots',
  },
  {
    icon: PrinterIcon,
    title: 'Kitchen Slips',
    subtitle: '1-tap thermal print',
  },
];

export default function LoginPage() {
  const { t } = useTranslation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(REMEMBER_IDENTIFIER_KEY);
      if (saved) {
        setIdentifier(saved);
        setRememberMe(true);
      }
    }
  }, []);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 16, y: ny * 16 });
  };

  const handleHeroMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = identifier.trim();
    if (!trimmed || !password) return;

    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      if (typeof window !== 'undefined') {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBER_IDENTIFIER_KEY, trimmed);
        } else {
          window.localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
        }
      }

      const isEmail = trimmed.includes('@');
      const { error } = isEmail
        ? await supabase.auth.signInWithPassword({ email: trimmed, password })
        : await supabase.auth.signInWithPassword({ phone: trimmed, password });

      if (error) {
        setErrorMsg(error.message || t('auth.invalidCredentials'));
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t('auth.invalidCredentials'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmed = identifier.trim();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMsg('Enter your registered email address above to receive a password reset link.');
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed);
      if (error) {
        setErrorMsg(error.message);
      } else {
        setInfoMsg(`Password reset instructions sent to ${trimmed}.`);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send reset email.');
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF7F2] text-[#1F140E] overflow-hidden">
      {/* LEFT COLUMN: Immersive Catering Photography & Copper Pot Branding */}
      <section
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
        className="relative lg:col-span-7 min-h-[420px] lg:min-h-screen flex flex-col justify-between p-6 sm:p-10 lg:p-14 overflow-hidden bg-[#1A0E0A] text-[#FAF7F2]"
        style={{ perspective: '1400px' }}
      >
        {/* Parallax Catering Photography */}
        <div
          className="absolute inset-0 transition-transform duration-500 ease-out will-change-transform"
          style={{
            transform: `translate3d(${-parallax.x}px, ${-parallax.y}px, 0) scale(1.07)`,
          }}
        >
          <img
            src="/copper-pot-catering.jpg"
            alt="Traditional Indian catering spread in hammered copper vessels"
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Layered Warm Scrims for Contrast & Depth */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(145deg, rgba(22, 11, 7, 0.86) 0%, rgba(44, 20, 12, 0.56) 45%, rgba(20, 10, 7, 0.92) 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 78% 22%, rgba(201, 151, 44, 0.22) 0%, transparent 48%), radial-gradient(circle at 18% 82%, rgba(180, 83, 9, 0.28) 0%, transparent 52%)',
          }}
        />

        {/* Floating 3D Metallic Copper Elements */}
        <div
          aria-hidden="true"
          className="cp-float-orb pointer-events-none absolute -top-12 right-12 w-40 h-40 rounded-full opacity-50 blur-[1px]"
          style={{
            background:
              'radial-gradient(circle at 30% 30%, #F3D8CC 0%, #C86D3B 38%, #7C2D12 72%, #2D1108 100%)',
            boxShadow: '0 24px 60px rgba(124, 45, 18, 0.55)',
          }}
        />
        <div
          aria-hidden="true"
          className="cp-float-orb pointer-events-none hidden sm:block absolute bottom-28 right-10 w-20 h-20 rounded-full opacity-45"
          style={{
            animationDelay: '1.8s',
            background:
              'radial-gradient(circle at 32% 28%, #FCE7C8 0%, #C9972C 45%, #7C2D12 85%)',
            boxShadow: '0 16px 40px rgba(201, 151, 44, 0.35)',
          }}
        />

        {/* Top Brand Badge */}
        <div
          className="relative z-10 flex items-center justify-between gap-4 cp-reveal"
          style={{ animationDelay: '60ms' }}
        >
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-[#F3D8CC]/20 shadow-lg">
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C86D3B] to-[#7C2D12] flex items-center justify-center text-white shadow-inner">
              <HugeiconsIcon icon={UtensilsIcon} size={16} strokeWidth={2} />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-wide text-[#FAF7F2]">
                {t('appName')}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-[#E6C08A]">
                Catering Operations Portal
              </span>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-[#C9972C]/15 text-[#F6D594] border border-[#C9972C]/30 backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-pulse" />
            Kitchen &amp; Dispatch Live
          </span>
        </div>

        {/* Center/Bottom Hospitality Copy & Feature Highlights */}
        <div className="relative z-10 mt-10 lg:mt-0 space-y-7 max-w-2xl">
          <div className="space-y-3 cp-reveal" style={{ animationDelay: '150ms' }}>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E6C08A]">
              Catering Operations Portal
            </p>
            <h2 className="text-3xl sm:text-4xl xl:text-[2.75rem] font-extrabold leading-[1.12] tracking-tight text-white">
              From bulk kitchen prep to on-time venue delivery
            </h2>
            <p className="text-sm sm:text-base text-[#E8DFD5]/90 max-w-xl leading-relaxed">
              Track daily event orders, tray counts, and kitchen dispatch slips in one place.
            </p>
          </div>

          {/* Three Visual Feature Highlights */}
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 cp-reveal"
            style={{ animationDelay: '240ms' }}
          >
            {FEATURE_HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="group rounded-2xl p-4 bg-white/[0.08] hover:bg-white/[0.13] backdrop-blur-md border border-white/15 hover:border-[#E6C08A]/40 transition-all duration-300 hover:-translate-y-1 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)]"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C86D3B]/35 to-[#7C2D12]/60 border border-[#E6C08A]/30 flex items-center justify-center text-[#F6D594] mb-3 group-hover:scale-105 transition-transform">
                  <HugeiconsIcon icon={item.icon} size={18} strokeWidth={1.9} />
                </div>
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="text-xs text-[#E8DFD5]/80 mt-0.5">{item.subtitle}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RIGHT COLUMN: Elevated 3D SaaS Login Card */}
      <section className="relative lg:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-[#FAF7F2]">
        {/* Ambient Warm Copper Lighting & Floating 3D Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 80% 15%, rgba(201, 151, 44, 0.12) 0%, transparent 45%), radial-gradient(circle at 15% 88%, rgba(124, 45, 18, 0.08) 0%, transparent 50%)',
          }}
        />
        <div
          aria-hidden="true"
          className="cp-float-orb pointer-events-none hidden sm:block absolute top-14 right-14 w-16 h-16 rounded-full opacity-30"
          style={{
            background:
              'radial-gradient(circle at 30% 30%, #FAF7F2 0%, #C86D3B 55%, #7C2D12 100%)',
          }}
        />

        <div
          className="relative z-10 w-full max-w-[440px] cp-reveal"
          style={{ animationDelay: '180ms' }}
        >
          <div className="rounded-3xl bg-white border border-[#E8DFD5] p-7 sm:p-9 shadow-[0_28px_65px_-20px_rgba(31,20,14,0.16),0_10px_24px_-12px_rgba(124,45,18,0.12)] transition-all duration-300 hover:shadow-[0_34px_75px_-20px_rgba(31,20,14,0.2),0_14px_30px_-12px_rgba(124,45,18,0.16)]">
            {/* Floating Copper Pot Logo */}
            <div className="flex flex-col items-center text-center mb-7">
              <div className="cp-float-logo relative mb-4">
                <div
                  className="w-16 h-16 rounded-2xl p-[2px] shadow-[0_16px_32px_-10px_rgba(124,45,18,0.45)]"
                  style={{
                    background:
                      'linear-gradient(135deg, #E6C08A 0%, #B45309 45%, #7C2D12 100%)',
                  }}
                >
                  <div className="w-full h-full rounded-[14px] bg-[#1F140E] flex items-center justify-center overflow-hidden">
                    <img
                      src="/sri-nilaya-logo.jpg"
                      alt={t('appName')}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B45309]">
                {t('appName')}
              </span>
              <h1 className="text-2xl sm:text-[1.75rem] font-extrabold text-[#1F140E] tracking-tight mt-1">
                Welcome Back
              </h1>
              <p className="text-sm text-[#6E5C52] mt-1.5">
                Sign in to manage catering orders, kitchen prep, and deliveries.
              </p>
            </div>

            {errorMsg ? (
              <div className="mb-5 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] px-4 py-3 text-xs font-semibold text-[#B91C1C]">
                {errorMsg}
              </div>
            ) : null}

            {infoMsg ? (
              <div className="mb-5 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-3 text-xs font-semibold text-[#15803D]">
                {infoMsg}
              </div>
            ) : null}

            <form onSubmit={handleLogin} className="space-y-4">
              {/* Phone or Email Field */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6E5C52] mb-1.5">
                  Phone or Email
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-[#9A887E] pointer-events-none flex items-center">
                    <HugeiconsIcon icon={Mail01Icon} size={17} strokeWidth={1.9} />
                  </span>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin@srinilaya.com or +91 98480 12345"
                    autoComplete="username"
                    required
                    className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] pl-10 pr-4 py-3 text-sm text-[#1F140E] placeholder-[#9A887E] transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B45309]/25 focus:border-[#7C2D12]"
                  />
                </div>
              </div>

              {/* Password Field with Visibility Toggle */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6E5C52] mb-1.5">
                  {t('auth.password')}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-[#9A887E] pointer-events-none flex items-center">
                    <HugeiconsIcon icon={LockPasswordIcon} size={17} strokeWidth={1.9} />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-[#E8DFD5] bg-[#FAF7F2] pl-10 pr-11 py-3 text-sm text-[#1F140E] placeholder-[#9A887E] transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B45309]/25 focus:border-[#7C2D12]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-[#9A887E] hover:text-[#1F140E] transition-colors cursor-pointer p-1"
                  >
                    <HugeiconsIcon
                      icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                      size={17}
                      strokeWidth={1.9}
                    />
                  </button>
                </div>
              </div>

              {/* Remember Me + Forgot Password */}
              <div className="flex items-center justify-between pt-0.5 text-xs">
                <label className="inline-flex items-center gap-2 text-[#6E5C52] font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E8DFD5] accent-[#7C2D12] cursor-pointer"
                  />
                  Remember Me
                </label>

                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="font-semibold text-[#7C2D12] hover:text-[#B45309] transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              {/* Prominent Sign In Button */}
              <button
                type="submit"
                disabled={submitting}
                className="group relative w-full mt-2 rounded-xl py-3.5 px-5 text-sm font-bold text-white flex items-center justify-center gap-2 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] disabled:opacity-60 cursor-pointer shadow-[0_14px_28px_-8px_rgba(124,45,18,0.5)] hover:shadow-[0_18px_34px_-8px_rgba(124,45,18,0.62)]"
                style={{
                  background:
                    'linear-gradient(135deg, #9A3412 0%, #7C2D12 55%, #5C1909 100%)',
                }}
              >
                <span>{submitting ? t('auth.signingIn') : t('auth.signIn')}</span>
                {!submitting ? (
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={17}
                    strokeWidth={2.2}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                ) : null}
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-[#E8DFD5] flex items-center justify-between text-[11px] text-[#9A887E]">
              <span>{t('brandFull')}</span>
              <span className="font-semibold text-[#6E5C52]">Secure Portal</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
