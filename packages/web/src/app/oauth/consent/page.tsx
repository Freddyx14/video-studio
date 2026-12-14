import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Consent } from './consent';

export const metadata: Metadata = { title: 'Conectar una app' };

export default function ConsentPage() {
  return (
    <Suspense>
      <Consent />
    </Suspense>
  );
}
