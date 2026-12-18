'use client';

import React from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion';
import { CapabilityProvider, useCapability } from '@/lib/capability/context';
import { I18nProvider } from '@/lib/i18n/context';

function MotionGate({ children }: { children: React.ReactNode }) {
  const { mode } = useCapability();
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion={mode === 'static' ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <CapabilityProvider>
      <I18nProvider>
        <MotionGate>{children}</MotionGate>
      </I18nProvider>
    </CapabilityProvider>
  );
}
