'use client';
import { useRouter } from 'next/navigation';
import { useSession } from '@/components/providers/SessionProvider';
import { ArrowRight, Shield, BarChart3, MapPin, Users, Zap, AlertTriangle, Leaf, Cloud, TrendingUp, CheckCircle, Eye } from 'lucide-react';

export default function FeaturesSection() {
  const router = useRouter();
  const { user, isLoading } = useSession();

  const handleNavigation = (path: string) => {
    if (isLoading) return;
    if (user) {
      router.push(path);
    } else {
      router.push('/login');
    }
  };

  return (
    <section id="features" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-stone-900 mb-4">Powerful Features</h2>
          <p className="text-lg text-stone-600">Everything you need for effective agricultural monitoring and intervention</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Dashboard */}
          <div 
            onClick={() => handleNavigation('/dashboard')}
            className="group relative rounded-2xl p-6 sm:p-7 lg:p-8 bg-white border border-stone-200/60 hover:border-stone-300 dark:hover:border-stone-700 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center mb-4 bg-blue-100 dark:bg-blue-900/30 transition-transform group-hover:scale-105">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-3">Live Dashboard</h3>
            <p className="text-stone-600 mb-4">Real-time monitoring of alert trends, crop health, weather conditions, and active interventions across all regions.</p>
            <ul className="space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Alert trend visualization</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Intervention tracking</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Regional weather data</li>
            </ul>
          </div>

          {/* Alert Management */}
          <div 
            onClick={() => handleNavigation('/dashboard/alerts')}
            className="group relative rounded-2xl p-6 sm:p-7 lg:p-8 bg-white border border-stone-200/60 hover:border-stone-300 dark:hover:border-stone-700 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center mb-4 bg-blue-100 dark:bg-blue-900/30 transition-transform group-hover:scale-105">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-3">Alert Management</h3>
            <p className="text-stone-600 mb-4">Comprehensive alert lifecycle management with severity levels, filtering, sorting, and immediate intervention assignment.</p>
            <ul className="space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Critical/High/Medium/Low severity</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Instant notifications</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Worker assignment</li>
            </ul>
          </div>

          {/* Risk Mapping */}
          <div 
            onClick={() => handleNavigation('/dashboard/map')}
            className="group relative rounded-2xl p-6 sm:p-7 lg:p-8 bg-white border border-stone-200/60 hover:border-stone-300 dark:hover:border-stone-700 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center mb-4 bg-blue-100 dark:bg-blue-900/30 transition-transform group-hover:scale-105">
              <MapPin className="w-6 h-6 text-orange-600" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-3">Risk Mapping</h3>
            <p className="text-stone-600 mb-4">Interactive geographic visualization showing risk levels, affected areas, and drill-down details for each region.</p>
            <ul className="space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Regional risk heatmap</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Area drill-down</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Risk scoring</li>
            </ul>
          </div>

          {/* Reports & Analytics */}
          <div 
            onClick={() => handleNavigation('/dashboard/reports')}
            className="group relative rounded-2xl p-6 sm:p-7 lg:p-8 bg-white border border-stone-200/60 hover:border-stone-300 dark:hover:border-stone-700 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center mb-4 bg-blue-100 dark:bg-blue-900/30 transition-transform group-hover:scale-105">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-3">Reports & Analytics</h3>
            <p className="text-stone-600 mb-4">Comprehensive analytics engine with intervention logs, worker performance metrics, and exportable summaries.</p>
            <ul className="space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Intervention history</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Worker performance</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Export reports</li>
            </ul>
          </div>

          {/* Crop Health */}
          <div 
            onClick={() => handleNavigation('/dashboard/crop-health')}
            className="group relative rounded-2xl p-6 sm:p-7 lg:p-8 bg-white border border-stone-200/60 hover:border-stone-300 dark:hover:border-stone-700 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center mb-4 bg-blue-100 dark:bg-blue-900/30 transition-transform group-hover:scale-105">
              <Leaf className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-3">Crop Health Monitoring</h3>
            <p className="text-stone-600 mb-4">NDVI-based monitoring with pest pressure tracking, disease incidence reporting, and yield forecasting.</p>
            <ul className="space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> NDVI scoring</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Pest & disease detection</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Yield forecasting</li>
            </ul>
          </div>

          {/* Configurable Settings */}
          <div 
            onClick={() => handleNavigation('/dashboard/settings')}
            className="group relative rounded-2xl p-6 sm:p-7 lg:p-8 bg-white border border-stone-200/60 hover:border-stone-300 dark:hover:border-stone-700 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl flex items-center justify-center mb-4 bg-blue-100 dark:bg-blue-900/30 transition-transform group-hover:scale-105">
              <Shield className="w-6 h-6 text-indigo-600" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-3">Settings & Control</h3>
            <p className="text-stone-600 mb-4">Fully configurable alert thresholds, notification preferences, data sources, and security controls.</p>
            <ul className="space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Custom thresholds</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Notifications</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-600" /> Access control</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}