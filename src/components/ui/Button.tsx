import clsx from "clsx";


export default function Button({
  children,
  variant = "primary",
  href,
}: any) {
  const base =
    "px-6 py-3 rounded-lg font-medium transition flex items-center gap-2";

  const styles: any = {
    primary: "bg-green-600 text-white hover:bg-green-700",
    secondary:
      "border border-stone-300 text-stone-900 hover:bg-stone-100",
    inverse:
      "bg-white text-green-700 hover:bg-green-50",
  };

  if (href) {
    return (
      <a href={href} className={clsx(base, styles[variant])}>
        {children}
      </a>
    );
  }

  return <button className={clsx(base, styles[variant])}>{children}</button>;
}