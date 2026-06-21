
export default function ContactSection() {
  return (
    <section id="contact" className="py-16 sm:py-20 bg-white dark:bg-stone-950">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">

        {/* HEADER */}
        <h2 className="text-3xl sm:text-4xl font-bold text-stone-900 dark:text-stone-100 mb-4 sm:mb-6">
          Contact & Support
        </h2>

        <p className="text-base sm:text-lg text-stone-600 dark:text-stone-400 mb-10 sm:mb-12">
          Have questions or need assistance? We're here to help.
        </p>

        {/* GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">

          {[
            {
              title: "Email",
              value: "support@FarmerXential.org",
              highlight: true
            },
            {
              title: "Phone",
              value: "+1 (555) 123-4567",
              highlight: false
            },
            {
              title: "Documentation",
              value: "View full tech docs",
              highlight: false
            }
          ].map((item, i) => (
            <div
              key={i}
              className={`
            group relative rounded-2xl p-6 sm:p-7
            border transition-all duration-300
            hover:-translate-y-1 hover:shadow-lg
            ${item.highlight
                  ? "bg-stone-900 text-white border-stone-800"
                  : "bg-stone-50 dark:bg-stone-900/40 border-stone-200/60 dark:border-stone-800/60"
                }
          `}
            >

              {/* TITLE */}
              <div className={`text-lg sm:text-xl font-semibold mb-2 ${item.highlight ? "text-white" : "text-stone-900 dark:text-stone-100"
                }`}>
                {item.title}
              </div>

              {/* VALUE */}
              <div className={`text-sm sm:text-base ${item.highlight ? "text-stone-300" : "text-stone-600 dark:text-stone-400"
                }`}>
                {item.value}
              </div>

              {/* subtle hover line */}
              <div className={`
            absolute bottom-0 left-0 right-0 h-[2px]
            scale-x-0 group-hover:scale-x-100
            transition-transform origin-left
            ${item.highlight ? "bg-white/30" : "bg-gradient-to-r from-green-500 to-emerald-500"}
          `} />

            </div>
          ))}

        </div>
      </div>
    </section>

  )
}