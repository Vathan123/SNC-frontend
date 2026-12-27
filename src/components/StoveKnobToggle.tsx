'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import './StoveKnobToggle.css';

export function StoveKnobToggle() {
  const { theme, setTheme } = useApp();
  const isDark = theme === 'dark';
  const [sparking, setSparking] = useState(false);
  const sparkTimerRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      window.clearTimeout(sparkTimerRef.current);
    };
  }, []);

  const handleToggle = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    if (nextTheme === 'dark') {
      setSparking(false);
      window.clearTimeout(sparkTimerRef.current);
      requestAnimationFrame(() => {
        setSparking(true);
        sparkTimerRef.current = window.setTimeout(() => setSparking(false), 260);
      });
    } else {
      setSparking(false);
    }
    setTheme(nextTheme);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Turn stove knob off for light mode' : 'Turn stove knob on for dark mode'}
      title={isDark ? 'Dark Mode (ON) — Click to turn OFF' : 'Light Mode (OFF) — Click to turn ON'}
      data-state={isDark ? 'on' : 'off'}
      onClick={handleToggle}
      className="stove-toggle"
    >
      <span className="stove-ambient-glow" aria-hidden="true" />
      <span className="stove-spark" data-sparking={sparking ? 'true' : 'false'} aria-hidden="true" />

      <span className="stove-outer-ring" aria-hidden="true">
        <span className="stove-bezel-notch" />
        <span className="stove-led-channel">
          <span className="stove-knob-disc">
            <span className="stove-knob-ridge">
              <span className="stove-ridge-slot" />
            </span>
          </span>
        </span>
      </span>

      {/* Glowing blue/orange gas flame icon when ON */}
      <svg className="stove-flame-badge" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12.5 2C12.5 2 18 6.8 18 12.2C18 16.2 15.2 19.5 12 19.5C8.8 19.5 6 16.2 6 12.2C6 9.5 7.5 6.8 9.2 5.2C9.1 7.2 10.2 8.4 10.2 8.4C10.2 8.4 10.6 5.1 12.5 2Z"
          fill="#38BDF8"
        />
        <path
          d="M12.2 8.5C12.2 8.5 15 11.1 15 14C15 16.2 13.6 17.8 12 17.8C10.4 17.8 9 16.2 9 14C9 12.2 10.2 10.4 12.2 8.5Z"
          fill="#FB923C"
        />
      </svg>
    </button>
  );
}
