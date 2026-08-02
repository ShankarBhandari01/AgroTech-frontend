export function FAQItem({ faq }: any) {
  return (
    <div className="p-5 rounded-2xl bg-surface border hover:shadow-md transition">
      <h3 className="font-semibold text-content">Q. {faq.q}</h3>
      <p className="mt-2 text-muted">{faq.a}</p>
    </div>
  );
}