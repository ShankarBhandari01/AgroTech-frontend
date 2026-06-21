export function Section({
  children,
  variant = "white",
  id,
}: {
  children: React.ReactNode;
  variant?: "white" | "soft" | "dark" | "gradient";
  id?: string;
}) {
  const variants = {
    white: "bg-white",
    soft: "bg-stone-50",
    dark: "bg-stone-950 text-white",
    gradient: "bg-gradient-to-br from-emerald-600 to-emerald-900 text-white",
  };

  return (
    <section id={id} className={`py-16 sm:py-20 ${variants[variant]}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">{children}</div>
    </section>
  );
}