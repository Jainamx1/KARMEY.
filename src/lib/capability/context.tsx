'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { type CapabilityMode, computeCapabilityMode } from './detect';

interface CapabilityContextValue {
  mode: CapabilityMode;
  manualLiteOverride: boolean;
  setManualLiteOverride: (v: boolean) => void;
  webglSupported: boolean;
}

const CapabilityContext = createContext<CapabilityContextValue>({
  mode: 'lite',
  manualLiteOverride: false,
  setManualLiteOverride: () => {},
  webglSupported: false,
});

const LITE_STORAGE_KEY = 'karmey_lite_mode';

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function CapabilityProvider({ children }: { children: React.ReactNode }) {
  const [manualLiteOverride, setManualState] = useState(false);
  const [mode, setMode] = useState<CapabilityMode>('lite');
  const [webglSupported, setWebglSupported] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      let savedLite = false;
      try {
        savedLite = window.localStorage.getItem(LITE_STORAGE_KEY) === '1';
        setManualState(savedLite);
      } catch {
        // ignore
      }

      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { saveData?: boolean };
      };
      const saveData = Boolean(nav.connection?.saveData);
      const webgl = detectWebGL();
      setWebglSupported(webgl);

      setMode(
        computeCapabilityMode({
          prefersReducedMotion: reduced,
          manualLiteOverride: savedLite,
          saveData,
          deviceMemory: nav.deviceMemory,
          hardwareConcurrency: navigator.hardwareConcurrency,
          webglSupported: webgl,
        })
      );
    });
  }, []);

  const setManualLiteOverride = (v: boolean) => {
    setManualState(v);
    try {
      window.localStorage.setItem(LITE_STORAGE_KEY, v ? '1' : '0');
    } catch {
      // ignore
    }
    const reduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    setMode(
      computeCapabilityMode({
        prefersReducedMotion: reduced,
        manualLiteOverride: v,
        saveData: false,
        webglSupported,
      })
    );
  };

  return (
    <CapabilityContext.Provider
      value={{ mode, manualLiteOverride, setManualLiteOverride, webglSupported }}
    >
      {children}
    </CapabilityContext.Provider>
  );
}

export function useCapability(): CapabilityContextValue {
  return useContext(CapabilityContext);
}
