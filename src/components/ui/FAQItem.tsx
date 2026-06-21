export function FAQItem({ faq }: any) {
  return (
    <div className="p-5 rounded-2xl bg-white border hover:shadow-md transition">
      <h3 className="font-semibold text-stone-900">Q. {faq.q}</h3>
      <p className="mt-2 text-stone-600">{faq.a}</p>
    </div>
  );
}