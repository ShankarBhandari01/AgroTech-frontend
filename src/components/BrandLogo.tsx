'use client';

import React from 'react';
import Link from 'next/link';

interface BrandLogoProps {
  variant?: 'full' | 'icon' | 'auto';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'dark' | 'light' | 'auto';
  className?: string;
  href?: string;
}

export default function BrandLogo({
  variant = 'auto',
  size = 'md',
  theme = 'auto',
  className = '',
  href,
}: BrandLogoProps) {
  const sizeMap = {
    xs: { img: 'h-8', icon: 'h-8 w-8' },
    sm: { img: 'h-10', icon: 'h-10 w-10' },
    md: { img: 'h-12', icon: 'h-12 w-12' },
    lg: { img: 'h-14', icon: 'h-14 w-14' },
    xl: { img: 'h-20', icon: 'h-20 w-20' },
  };

  const logoContent = (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {variant === 'icon' ? (
        <img
          src="/logo-icon.svg"
          alt="FarmerXential Icon"
          className={`${sizeMap[size].icon} object-contain transition-transform hover:scale-105 filter drop-shadow-md`}
        />
      ) : (
        <img
          src="/logo-full.svg"
          alt="FarmerXential Logo"
          className={`${sizeMap[size].img} w-auto object-contain max-w-[220px] transition-transform hover:scale-105 filter drop-shadow-md`}
        />
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none">
        {logoContent}
      </Link>
    );
  }

  return logoContent;
}
