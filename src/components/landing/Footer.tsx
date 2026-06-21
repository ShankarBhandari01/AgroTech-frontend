import { ArrowRight, Shield, BarChart3, MapPin, Users, Zap, AlertTriangle, Leaf, Cloud, TrendingUp, CheckCircle, Eye } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">

        {/* TOP SECTION */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 pb-10 border-b border-stone-800">

          {/* BRAND */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-900/20">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-white text-lg">
                FarmerXential
              </span>
            </div>

            <p className="text-sm text-stone-400 leading-relaxed">
              Agricultural Extension Intervention Needs Early Warning System for real-time monitoring, alerts, and rapid response coordination.
            </p>
          </div>

          {/* PRODUCT LINKS */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-stone-200 uppercase tracking-wide">
              Product
            </h4>

            <div className="space-y-2 text-sm">
              <a className="block hover:text-white transition" href="#">
                Dashboard
              </a>
              <a className="block hover:text-white transition" href="#">
                Alerts
              </a>
              <a className="block hover:text-white transition" href="#">
                Analytics
              </a>
              <a className="block hover:text-white transition" href="#">
                Reports
              </a>
            </div>
          </div>

          {/* COMPANY LINKS */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-stone-200 uppercase tracking-wide">
              Company
            </h4>

            <div className="space-y-2 text-sm">
              <a className="block hover:text-white transition" href="#">
                About
              </a>
              <a className="block hover:text-white transition" href="#">
                Careers
              </a>
              <a className="block hover:text-white transition" href="#">
                Security
              </a>
              <a className="block hover:text-white transition" href="#">
                Contact
              </a>
            </div>
          </div>

        </div>

        {/* BOTTOM SECTION */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">

          <p className="text-xs text-stone-500 text-center sm:text-left">
            © 2026 FarmerXential. All rights reserved.
          </p>

          <div className="flex gap-6 text-xs">
            <a href="#" className="hover:text-white transition">
              Privacy
            </a>
            <a href="#" className="hover:text-white transition">
              Terms
            </a>
            <a href="#" className="hover:text-white transition">
              Security
            </a>
          </div>

        </div>
      </div>
    </footer>
  )
}