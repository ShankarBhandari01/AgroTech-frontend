# FarmerXential — Early Warning System for Agricultural Extension Intervention Needs

A production-ready Next.js 14 web application providing real-time monitoring, alert management, and intervention coordination for agricultural extension services.

## Features

- **Dashboard** — Live stats, alert trends, crop health, and weather conditions across 6 monitoring regions
- **Alert Management** — Full alert lifecycle with filtering, sorting, severity levels (Critical / High / Medium / Low), and intervention assignment
- **Risk Map** — Interactive SVG schematic map with region-level risk visualization and drill-down details
- **Reports & Analytics** — Intervention logs, extension worker directory, caseload charts, and exportable summaries
- **Settings** — Configurable alert thresholds, notification preferences, data sources, and security controls

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS** (custom earth/forest palette)
- **Recharts** (area, bar, pie charts)
- **Lucide React** (icons)

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout with sidebar
│   ├── page.tsx            # Dashboard (main page)
│   ├── alerts/page.tsx     # Alert management
│   ├── map/page.tsx        # Regional risk map
│   ├── reports/page.tsx    # Reports & analytics
│   └── settings/page.tsx  # System settings
├── components/
│   ├── Sidebar.tsx         # Navigation sidebar
│   ├── Header.tsx          # Page header with search/refresh
│   ├── AlertCard.tsx       # Reusable alert card
│   ├── WeatherWidget.tsx   # Weather condition widget
│   └── StatsCard.tsx       # KPI stat card
├── lib/
│   ├── data.ts             # Mock data (replace with API calls)
│   └── utils.ts            # Helper functions
└── types/
    └── index.ts            # TypeScript type definitions
```

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Connecting to Real Data

Replace the mock data in `src/lib/data.ts` with API calls to your backend. The TypeScript types in `src/types/index.ts` define the expected data structures for:

- `Alert` — Early warning alerts with risk scores
- `Region` — Geographic monitoring areas
- `WeatherData` — Meteorological sensor readings
- `CropHealth` — NDVI, pest pressure, yield forecasts
- `ExtensionWorker` — Field staff directory
- `Intervention` — Intervention case records

## Deployment

```bash
npm run build
npm start
```

Compatible with Vercel, Railway, or any Node.js host.
