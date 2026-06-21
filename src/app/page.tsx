'use client';
import AboutSection from '@/components/landing/AboutSection';
import ContactSection from '@/components/landing/ContactSection';
import CTASection from '@/components/landing/CTASection';
import FAQSection from '@/components/landing/FAQSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import Footer from '@/components/landing/Footer';
import HeroSection from '@/components/landing/HeroSection';
import TechStackSection from '@/components/landing/TechStackSection';
import Navbar from '@/components/nav/landing-nav';


export default function LandingPage() {
  return (
    <div className=" min-h-screen bg-stone-50">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <AboutSection />
      <TechStackSection />
      <FAQSection />
      <CTASection />
      <ContactSection />
      <Footer />
    </div>
  );
}
