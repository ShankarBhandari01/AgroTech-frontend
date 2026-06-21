import { CheckCircle } from "lucide-react";

export function FeatureCard({ feature }: any) {
  const Icon = feature.icon;

  return (
    <div className="group rounded-2xl p-6 bg-white border border-stone-200 hover:shadow-xl transition">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-blue-100">
        <Icon className={`w-6 h-6 ${feature.color}`} />
      </div>

      <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
      <p className="text-stone-600 mb-4">{feature.description}</p>

      <ul className="space-y-2 text-sm text-stone-700">
        {feature.points.map((p: string, i: number) => (
          <li key={i} className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}