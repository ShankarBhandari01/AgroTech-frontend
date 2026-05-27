'use client';
import { ArrowRight, Shield, BarChart3, MapPin, Users, Zap, AlertTriangle, Leaf, Cloud, TrendingUp, CheckCircle, Eye } from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white border-b border-stone-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-stone-900">FarmerXential</span>
          </div>
          <div className="flex gap-6 items-center">
            <a href="#features" className="text-sm text-stone-600 hover:text-stone-900 transition">Features</a>
            <a href="#about" className="text-sm text-stone-600 hover:text-stone-900 transition">About</a>
            <a href="#faq" className="text-sm text-stone-600 hover:text-stone-900 transition">FAQ</a>
            <a href="#contact" className="text-sm text-stone-600 hover:text-stone-900 transition">Contact</a>
            <div className="h-4 w-px bg-stone-300" />
            <Link href="/login" className="text-sm text-stone-600 hover:text-stone-900 transition font-medium">
              Sign In
            </Link>
            <Link href="/register" className="text-sm bg-green-600 text-white px-4 py-1.5 rounded-lg hover:bg-green-700 transition font-medium">
              Register
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-green-600 via-forest-700 to-stone-900 text-white py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl font-bold leading-tight mb-6">
                Agricultural Early Warning System
              </h1>
              <p className="text-lg text-green-100 mb-8 leading-relaxed">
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

      {/* Features Section */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-stone-900 mb-4">Powerful Features</h2>
            <p className="text-lg text-stone-600">Everything you need for effective agricultural monitoring and intervention</p>
          </div>
          <div className="grid grid-cols-3 gap-8">
            {/* Dashboard */}
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200 hover:shadow-lg transition">
              <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-3">Live Dashboard</h3>
              <p className="text-stone-600 mb-4">
                Real-time monitoring of alert trends, crop health, weather conditions, and active interventions across all regions.
              </p>
              <ul className="space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Alert trend visualization</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Intervention tracking</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Regional weather data</li>
              </ul>
            </div>

            {/* Alert Management */}
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200 hover:shadow-lg transition">
              <div className="bg-red-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-3">Alert Management</h3>
              <p className="text-stone-600 mb-4">
                Comprehensive alert lifecycle management with severity levels, filtering, sorting, and immediate intervention assignment.
              </p>
              <ul className="space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Critical/High/Medium/Low severity</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Instant notifications</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Worker assignment</li>
              </ul>
            </div>

            {/* Risk Mapping */}
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200 hover:shadow-lg transition">
              <div className="bg-orange-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <MapPin className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-3">Risk Mapping</h3>
              <p className="text-stone-600 mb-4">
                Interactive geographic visualization showing risk levels, affected areas, and drill-down details for each region.
              </p>
              <ul className="space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Regional risk heatmap</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Area drill-down</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Risk scoring</li>
              </ul>
            </div>

            {/* Reports & Analytics */}
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200 hover:shadow-lg transition">
              <div className="bg-purple-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-3">Reports & Analytics</h3>
              <p className="text-stone-600 mb-4">
                Comprehensive analytics engine with intervention logs, worker performance metrics, and exportable summaries.
              </p>
              <ul className="space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Intervention history</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Worker performance</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Export reports</li>
              </ul>
            </div>

            {/* Crop Health */}
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200 hover:shadow-lg transition">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Leaf className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-3">Crop Health Monitoring</h3>
              <p className="text-stone-600 mb-4">
                NDVI-based monitoring with pest pressure tracking, disease incidence reporting, and yield forecasting.
              </p>
              <ul className="space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> NDVI scoring</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Pest & disease detection</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Yield forecasting</li>
              </ul>
            </div>

            {/* Configurable Settings */}
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200 hover:shadow-lg transition">
              <div className="bg-indigo-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-stone-900 mb-3">Settings & Control</h3>
              <p className="text-stone-600 mb-4">
                Fully configurable alert thresholds, notification preferences, data sources, and security controls.
              </p>
              <ul className="space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Custom thresholds</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Notifications</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Access control</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-stone-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-stone-900 mb-6">About AgriEWS</h2>
              <p className="text-lg text-stone-700 mb-4">
                AgriEWS (Agricultural Early Warning System) is a production-ready web application designed to empower agricultural extension services with real-time monitoring and rapid response capabilities.
              </p>
              <p className="text-lg text-stone-700 mb-6">
                Built with modern web technologies and a focus on usability, AgriEWS helps extension teams detect emerging crop threats, coordinate interventions, and ultimately protect farmer livelihoods.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Eye className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-stone-900">Real-time Monitoring</div>
                    <div className="text-sm text-stone-600">Live tracking of crop health, weather, and pest pressure across all monitored regions</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Zap className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-stone-900">Rapid Response</div>
                    <div className="text-sm text-stone-600">Average response time of just 2.4 hours from alert detection to intervention</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-stone-900">Farmer Support</div>
                    <div className="text-sm text-stone-600">Protecting 48,000+ farmers across 125,000 hectares in 6 monitoring regions</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm">
                <div className="text-4xl font-bold text-green-600 mb-2">48k+</div>
                <div className="text-sm text-stone-600">Farmers Protected</div>
              </div>
              <div className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm">
                <div className="text-4xl font-bold text-blue-600 mb-2">125k</div>
                <div className="text-sm text-stone-600">Hectares Monitored</div>
              </div>
              <div className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm">
                <div className="text-4xl font-bold text-orange-600 mb-2">2.4h</div>
                <div className="text-sm text-stone-600">Avg Response Time</div>
              </div>
              <div className="bg-white rounded-xl p-6 border border-stone-200 shadow-sm">
                <div className="text-4xl font-bold text-purple-600 mb-2">98%</div>
                <div className="text-sm text-stone-600">Uptime & Reliability</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-stone-900 mb-12 text-center">Built With Modern Technology</h2>
          <div className="grid grid-cols-4 gap-6">
            <div className="bg-stone-50 rounded-xl p-6 border border-stone-200 text-center">
              <div className="text-3xl font-bold text-black mb-2">Next.js 14</div>
              <p className="text-sm text-stone-600">React framework with App Router</p>
            </div>
            <div className="bg-stone-50 rounded-xl p-6 border border-stone-200 text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">TypeScript</div>
              <p className="text-sm text-stone-600">Type-safe JavaScript</p>
            </div>
            <div className="bg-stone-50 rounded-xl p-6 border border-stone-200 text-center">
              <div className="text-3xl font-bold text-blue-400 mb-2">Tailwind CSS</div>
              <p className="text-sm text-stone-600">Utility-first styling</p>
            </div>
            <div className="bg-stone-50 rounded-xl p-6 border border-stone-200 text-center">
              <div className="text-3xl font-bold text-orange-500 mb-2">Recharts</div>
              <p className="text-sm text-stone-600">React charting library</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-stone-50">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-stone-900 mb-12 text-center">Frequently Asked Questions</h2>
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 border border-stone-200">
              <h3 className="text-lg font-semibold text-stone-900 mb-3">What regions does FarmerXential cover?</h3>
              <p className="text-stone-600">Currently, FarmerXential monitors 6 primary agricultural regions with real-time data collection. Coverage can be expanded based on monitoring infrastructure availability.</p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-stone-200">
              <h3 className="text-lg font-semibold text-stone-900 mb-3">How often is data updated?</h3>
              <p className="text-stone-600">The system provides real-time monitoring with data refreshed continuously. Weather data, NDVI scores, and alert statuses are updated throughout the day based on sensor inputs and field reports.</p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-stone-200">
              <h3 className="text-lg font-semibold text-stone-900 mb-3">Can I export reports from the system?</h3>
              <p className="text-stone-600">Yes. The Reports section allows you to generate and export intervention logs, worker performance summaries, and crop health analytics in multiple formats.</p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-stone-200">
              <h3 className="text-lg font-semibold text-stone-900 mb-3">How are alert severity levels determined?</h3>
              <p className="text-stone-600">Alert severity is calculated based on pest pressure thresholds, disease incidence rates, weather conditions, and yield forecast models. Thresholds can be customized in Settings.</p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-stone-200">
              <h3 className="text-lg font-semibold text-stone-900 mb-3">What integration options are available?</h3>
              <p className="text-stone-600">FarmerXential is designed to connect with your existing backend via APIs. The system uses TypeScript types to define data structures for easy integration with weather APIs, NDVI platforms, and farmer databases.</p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-stone-200">
              <h3 className="text-lg font-semibold text-stone-900 mb-3">Is FarmerXential mobile-friendly?</h3>
              <p className="text-stone-600">Yes. The dashboard is fully responsive and works on tablets and mobile devices, allowing field staff to access alerts and coordinate interventions on the go.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-green-600 to-forest-700 text-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Protect Your Farmers?</h2>
          <p className="text-lg text-green-100 mb-8">
            Start using FarmerXential today for real-time agricultural monitoring and rapid intervention coordination.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/dashboard" className="bg-white text-green-600 px-10 py-4 rounded-lg font-bold hover:bg-green-50 transition text-lg">
              Access Dashboard
            </Link>
            <a href="#contact" className="border-2 border-white text-white px-10 py-4 rounded-lg font-bold hover:bg-white hover:text-green-600 transition text-lg">
              Get in Touch
            </a>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-stone-900 mb-6">Contact & Support</h2>
          <p className="text-lg text-stone-600 mb-12">
            Have questions or need assistance? We're here to help.
          </p>
          <div className="grid grid-cols-3 gap-8">
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200">
              <div className="text-2xl font-bold text-stone-900 mb-2">Email</div>
              <p className="text-stone-600">support@FarmerXential.org</p>
            </div>
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200">
              <div className="text-2xl font-bold text-stone-900 mb-2">Phone</div>
              <p className="text-stone-600">+1 (555) 123-4567</p>
            </div>
            <div className="bg-stone-50 rounded-xl p-8 border border-stone-200">
              <div className="text-2xl font-bold text-stone-900 mb-2">Documentation</div>
              <p className="text-stone-600">View full tech docs</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-8">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between pb-6 border-b border-stone-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-white">FarmerXential</span>
            </div>
            <div className="flex gap-6 text-sm">
              <a href="#" className="hover:text-white transition">Privacy</a>
              <a href="#" className="hover:text-white transition">Terms</a>
              <a href="#" className="hover:text-white transition">Security</a>
            </div>
          </div>
          <div className="pt-6 text-sm text-center">
            <p>© 2026 FarmerXential. Agricultural Extension Intervention Needs Early Warning System. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
