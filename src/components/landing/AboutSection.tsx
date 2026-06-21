import { ArrowRight, Shield, BarChart3, MapPin, Users, Zap, AlertTriangle, Leaf, Cloud, TrendingUp, CheckCircle, Eye } from 'lucide-react';

export default function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-20 bg-stone-50 dark:bg-stone-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        {/* GRID LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start lg:items-center">

          {/* LEFT CONTENT */}
          <div className="space-y-6">

            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-100 mb-4">
                About FarmerXential
              </h2>

              <p className="text-base sm:text-lg text-stone-700 dark:text-stone-300 mb-4 leading-relaxed">
                FarmerXential is a production-ready web application designed to empower agricultural extension services with real-time monitoring and rapid response capabilities.
              </p>

              <p className="text-base sm:text-lg text-stone-700 dark:text-stone-300 leading-relaxed">
                Built with modern web technologies and a focus on usability, FarmerXential helps extension teams detect emerging crop threats, coordinate interventions, and ultimately protect farmer livelihoods.
              </p>
            </div>

            {/* FEATURE LIST */}
            <div className="space-y-4 pt-2">

              {[
                {
                  icon: Eye,
                  title: "Real-time Monitoring",
                  desc: "Live tracking of crop health, weather, and pest pressure across all monitored regions"
                },
                {
                  icon: Zap,
                  title: "Rapid Response",
                  desc: "Average response time of just 2.4 hours from alert detection to intervention"
                },
                {
                  icon: Users,
                  title: "Farmer Support",
                  desc: "Protecting 48,000+ farmers across 125,000 hectares in 6 monitoring regions"
                }
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="flex items-start gap-3 group">
                    <div className="
                  w-9 h-9 sm:w-10 sm:h-10
                  rounded-xl flex items-center justify-center
                  bg-green-100 dark:bg-green-900/30
                  text-green-600
                  shrink-0
                  transition group-hover:scale-105
                ">
                      <Icon className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {item.title}
                      </div>
                      <div className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}

            </div>
          </div>

          {/* RIGHT STATS GRID */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">

            {[
              {
                value: "48k+",
                label: "Farmers Protected",
                color: "text-green-600"
              },
              {
                value: "125k",
                label: "Hectares Monitored",
                color: "text-blue-600"
              },
              {
                value: "2.4h",
                label: "Avg Response Time",
                color: "text-orange-600"
              },
              {
                value: "98%",
                label: "Uptime & Reliability",
                color: "text-purple-600"
              }
            ].map((stat, i) => (
              <div
                key={i}
                className="
              rounded-2xl p-4 sm:p-5 lg:p-6
              bg-white dark:bg-stone-900/40
              border border-stone-200/60 dark:border-stone-800/60
              shadow-sm hover:shadow-md
              transition-all duration-300
            "
              >
                <div className={`text-2xl sm:text-3xl lg:text-4xl font-bold mb-1 ${stat.color}`}>
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
                  {stat.label}
                </div>
              </div>
            ))}

          </div>

        </div>
      </div>
    </section>
  )
} 