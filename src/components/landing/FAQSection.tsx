import { faqs } from "@/data/landing";
import { FAQItem } from "../ui/FAQItem";

export default function FAQSection() {
  return (
    <section id="faq" className="py-16 sm:py-20 bg-stone-50 dark:bg-stone-950">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">

        {/* TITLE */}
        <h2 className="text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-100 mb-10 sm:mb-14 text-center">
          Frequently Asked Questions
        </h2>

        {/* FAQ LIST */}
        <div className="space-y-4 sm:space-y-5">

          {[
            {
              q: "What regions does FarmerXential cover?",
              a: "Currently, FarmerXential monitors 6 primary agricultural regions with real-time data collection. Coverage can be expanded based on monitoring infrastructure availability."
            },
            {
              q: "How often is data updated?",
              a: "The system provides real-time monitoring with data refreshed continuously. Weather data, NDVI scores, and alert statuses are updated throughout the day based on sensor inputs and field reports."
            },
            {
              q: "Can I export reports from the system?",
              a: "Yes. The Reports section allows you to generate and export intervention logs, worker performance summaries, and crop health analytics in multiple formats."
            },
            {
              q: "How are alert severity levels determined?",
              a: "Alert severity is calculated based on pest pressure thresholds, disease incidence rates, weather conditions, and yield forecast models. Thresholds can be customized in Settings."
            },
            {
              q: "What integration options are available?",
              a: "FarmerXential is designed to connect with your existing backend via APIs. The system uses TypeScript types to define data structures for easy integration with weather APIs, NDVI platforms, and farmer databases."
            },
            {
              q: "Is FarmerXential mobile-friendly?",
              a: "Yes. The dashboard is fully responsive and works on tablets and mobile devices, allowing field staff to access alerts and coordinate interventions on the go."
            }
          ].map((item, i) => (
            <div
              key={i}
              className="
            group rounded-2xl
            bg-white dark:bg-stone-900/40
            border border-stone-200/60 dark:border-stone-800/60
            p-5 sm:p-6
            hover:border-stone-300 dark:hover:border-stone-700
            hover:shadow-md hover:-translate-y-0.5
            transition-all duration-300
          "
            >

              {/* QUESTION */}
              <h3 className="
            text-base sm:text-lg font-semibold
            text-stone-900 dark:text-stone-100
            flex items-start gap-3
          ">
                <span className="text-green-600 mt-1">Q.</span>
                <span>{item.q}</span>
              </h3>

              {/* ANSWER */}
              <p className="
            mt-3 pl-6 sm:pl-7
            text-sm sm:text-base
            text-stone-600 dark:text-stone-400
            leading-relaxed
          ">
                {item.a}
              </p>

              {/* subtle accent line */}
              <div className="mt-4 h-px bg-stone-100 dark:bg-stone-800 group-hover:bg-gradient-to-r group-hover:from-green-500 group-hover:to-emerald-500 transition-all" />
            </div>
          ))}

        </div>
      </div>
    </section>
  );
}