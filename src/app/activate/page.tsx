'use client';

import React, { Suspense } from 'react';
import ActivateForm from '@/components/auth/activate/ActivateForm';

// useSearchParams needs a Suspense boundary, or the whole route opts out of static rendering and
// Next fails the build.
export default function ActivatePage() {
  return (
    <Suspense fallback={null}>
      <ActivateForm />
    </Suspense>
  );
}
