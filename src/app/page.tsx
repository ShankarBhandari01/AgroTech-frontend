import type { Metadata } from 'next';
import Navbar from '@/components/nav/landing-nav';
import HeroSection from '@/components/landing/HeroSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import AboutSection from '@/components/landing/AboutSection';
import FAQSection from '@/components/landing/FAQSection';
import CTASection from '@/components/landing/CTASection';
import ContactSection from '@/components/landing/ContactSection';
import Footer from '@/components/landing/Footer';

// Server component (no 'use client') so the public landing page can carry its own metadata; the
// interactive sections keep their own 'use client'.
export const metadata: Metadata = {
  title: 'Agricultural Early Warning System for Extension Interventions',
  description:
    'FarmerXential predicts farmer vulnerability and crop disease risk in real time, helping agricultural extension teams target interventions where they matter most.',
  alternates: { canonical: '/' },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://farmerxential.com/#organization',
      name: 'FarmerXential',
      url: 'https://farmerxential.com',
      description:
        'FarmerXential builds an agricultural early warning system that predicts farmer vulnerability and crop disease risk for extension programmes.',
    },
    {
      '@type': 'WebSite',
      '@id': 'https://farmerxential.com/#website',
      url: 'https://farmerxential.com',
      name: 'FarmerXential',
      publisher: { '@id': 'https://farmerxential.com/#organization' },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'FarmerXential',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: 'https://farmerxential.com',
      description:
        'Predict farmer vulnerability and crop disease risk, so agricultural extension interventions reach the farmers who need them first.',
    },
  ],
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-app">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <AboutSection />
      <FAQSection />
      <CTASection />
      <ContactSection />
      <Footer />
    </div>
  );
}
