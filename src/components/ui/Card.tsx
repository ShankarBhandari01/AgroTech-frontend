export function Card({
  children,
  hover = true,
}: {
  children: React.ReactNode;
  hover?: boolean;
}) {
  return (
    <div
      className={`
        bg-white border border-stone-200/60
        rounded-2xl p-6 sm:p-7
        shadow-sm
        ${hover ? "hover:shadow-lg hover:-translate-y-1 transition-all duration-300" : ""}
      `}
    >
      {children}
    </div>
  );
}