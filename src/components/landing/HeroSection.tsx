import { ArrowRight, Shield, BarChart3, MapPin, Users, Zap, AlertTriangle, Leaf, Cloud, TrendingUp, CheckCircle, Eye } from 'lucide-react';
import Link from 'next/link';
export default function HeroSection() {
  return (
    <section className="bg-gradient-to-br from-green-600 via-forest-700 to-stone-900 text-white py-24">
      <div className=" max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <h1 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.05] mb-6">
              Agricultural Early Warning System
            </h1>
            <p className="text-base md:text-lg text-stone-600 dark:text-stone-300 mb-8 leading-relaxed max-w-xl">
              Real-time monitoring, alert management, and intervention coordination for agricultural extension services. Protect crops, save yields, support farmers.
            </p>
            <div className="flex gap-4">
              <Link href="/login" className="bg-white text-green-600 px-8 py-3 rounded-lg font-semibold hover:bg-green-50 transition flex items-center gap-2">
                Go to Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/register" className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-green-600 transition">
                Create Account
              </Link>
            </div>
          </div>
          <div className="bg-white bg-opacity-10 rounded-2xl backdrop-blur border border-white border-opacity-20 p-8">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white bg-opacity-10 rounded-lg p-4 border border-white border-opacity-10">
                <div className="text-3xl font-bold mb-1">48k</div>
                <div className="text-sm text-green-100">Farmers Monitored</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-4 border border-white border-opacity-10">
                <div className="text-3xl font-bold mb-1">125k</div>
                <div className="text-sm text-green-100">Hectares Covered</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-4 border border-white border-opacity-10">
                <div className="text-3xl font-bold mb-1">6</div>
                <div className="text-sm text-green-100">Monitoring Regions</div>
              </div>
              <div className="bg-white bg-opacity-10 rounded-lg p-4 border border-white border-opacity-10">
                <div className="text-3xl font-bold mb-1">2.4h</div>
                <div className="text-sm text-green-100">Avg Response Time</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}