'use client';

import TenantSignupForm from '@/components/auth/register/TenantSignupForm';

// Organisation sign-up, not user sign-up: the public /auth/register endpoint this route used to
// post to no longer exists on the backend, so the previous farmer-registration form could only
// fail. A user has no meaning outside an organisation — the organisation is what registers.
export default function RegisterPage() {
  return <TenantSignupForm />;
}
