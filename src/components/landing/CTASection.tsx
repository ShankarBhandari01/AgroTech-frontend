import Link from 'next/link';
export default function CTASection() {
  return (
    <section className="relative py-16 sm:py-20 overflow-hidden">

      {/* BACKGROUND LAYER */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-600 via-emerald-700 to-stone-900" />

      {/* subtle glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-green-400/20 blur-3xl rounded-full" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-400/20 blur-3xl rounded-full" />

      {/* CONTENT */}
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">

        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 sm:mb-5">
          Ready to Protect Your Farmers?
        </h2>

        <p className="text-base sm:text-lg text-green-100 mb-8 sm:mb-10 leading-relaxed max-w-2xl mx-auto">
          Start using FarmerXential today for real-time agricultural monitoring and rapid intervention coordination.
        </p>

        {/* ACTIONS */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center">

          {/* PRIMARY BUTTON */}
          <Link
            href="/dashboard"
            className="
          w-full sm:w-auto
          bg-surface text-green-700
          px-7 sm:px-10 py-3.5 sm:py-4
          rounded-xl font-semibold
          hover:bg-green-50
          transition-all duration-300
          shadow-lg shadow-black/10
        "
          >
            Access Dashboard
          </Link>

          {/* SECONDARY BUTTON */}
          <a
            href="#contact"
            className="
          w-full sm:w-auto
          border border-white/80 text-white
          px-7 sm:px-10 py-3.5 sm:py-4
          rounded-xl font-semibold
          hover:bg-surface hover:text-green-700
          transition-all duration-300
        "
          >
            Get in Touch
          </a>

        </div>

      </div>
    </section>
  )
}