import { ArrowRight, Shield, BarChart3, MapPin, Users, Zap, AlertTriangle, Leaf, Cloud, TrendingUp, CheckCircle, Eye } from 'lucide-react';

export default function TechStackSection() {
  return (
    <section className="py-16 sm:py-20 bg-white dark:bg-stone-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        {/* TITLE */}
        <h2 className="text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-100 mb-10 sm:mb-14 text-center">
          Built With Modern Technology
        </h2>

        {/* GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">

          {[
            {
              title: "Next.js 14",
              desc: "React framework with App Router",
              color: "text-black dark:text-white"
            },
            {
              title: "TypeScript",
              desc: "Type-safe JavaScript",
              color: "text-blue-600"
            },
            {
              title: "Tailwind CSS",
              desc: "Utility-first styling",
              color: "text-blue-400"
            },
            {
              title: "Recharts",
              desc: "React charting library",
              color: "text-orange-500"
            }
          ].map((item, i) => (
            <div
              key={i}
              className="
            group relative rounded-2xl p-5 sm:p-6
            bg-stone-50 dark:bg-stone-900/40
            border border-stone-200/60 dark:border-stone-800/60
            hover:border-stone-300 dark:hover:border-stone-700
            hover:-translate-y-1 hover:shadow-lg
            transition-all duration-300
          "
            >
              <div
                className={`text-xl sm:text-2xl lg:text-3xl font-bold mb-2 ${item.color}`}
              >
                {item.title}
              </div>

              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                {item.desc}
              </p>

              {/* subtle hover glow line */}
              <div className="absolute inset-x-0 bottom-0 h-[2px] scale-x-0 group-hover:scale-x-100 transition-transform origin-left bg-gradient-to-r from-green-500 to-emerald-500 rounded-full" />
            </div>
          ))}

        </div>
      </div>
    </section>
  )
}