import {
  BarChart3,
  AlertTriangle,
  MapPin,
  TrendingUp,
  Leaf,
  Shield,
  Eye,
  Zap,
  Users,
} from "lucide-react";

export const features = [
  {
    title: "Live Dashboard",
    icon: BarChart3,
    color: "text-blue-600",
    description:
      "Real-time monitoring of alerts, crop health, and interventions.",
    points: [
      "Alert trend visualization",
      "Intervention tracking",
      "Regional weather data",
    ],
  },
  {
    title: "Alert Management",
    icon: AlertTriangle,
    color: "text-red-600",
    description: "Manage alert lifecycle with severity and assignments.",
    points: ["Severity levels", "Instant notifications", "Worker assignment"],
  },
  {
    title: "Risk Mapping",
    icon: MapPin,
    color: "text-orange-600",
    description: "Geographic risk visualization and analysis.",
    points: ["Heatmaps", "Drill-down", "Risk scoring"],
  },
  {
    title: "Reports & Analytics",
    icon: TrendingUp,
    color: "text-purple-600",
    description: "Analytics for interventions and performance.",
    points: ["History logs", "Performance metrics", "Export reports"],
  },
  {
    title: "Crop Health",
    icon: Leaf,
    color: "text-green-600",
    description: "NDVI-based crop monitoring system.",
    points: ["NDVI scoring", "Disease detection", "Yield forecasting"],
  },
  {
    title: "Settings",
    icon: Shield,
    color: "text-indigo-600",
    description: "Fully configurable system controls.",
    points: ["Thresholds", "Notifications", "Access control"],
  },
];

export const stats = [
  { value: "48k+", label: "Farmers Protected", color: "text-green-600" },
  { value: "125k", label: "Hectares Monitored", color: "text-blue-600" },
  { value: "2.4h", label: "Avg Response Time", color: "text-orange-600" },
  { value: "98%", label: "Uptime & Reliability", color: "text-purple-600" },
];

export const faqs = [
  {
    q: "What regions does FarmerXential cover?",
    a: "Currently monitors 6 agricultural regions with expansion capability.",
  },
  {
    q: "How often is data updated?",
    a: "Real-time updates throughout the day from sensors and reports.",
  },
  {
    q: "Can I export reports?",
    a: "Yes, reports can be exported in multiple formats.",
  },
  {
    q: "How are alerts determined?",
    a: "Based on pest pressure, weather, and predictive models.",
  },
  {
    q: "Is it mobile-friendly?",
    a: "Yes, fully responsive across all devices.",
  },
];
