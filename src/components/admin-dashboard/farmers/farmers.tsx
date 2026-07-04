'use client';

import { useState } from 'react';
import {
  Users, MapPin, ChevronDown,
  Search, Plus, MoreVertical, ChevronLeft, ChevronRight,
  Phone, Calendar, Ruler, Sprout, User2, Clock, AlertTriangle,
  ClipboardList, ArrowUpRight, type LucideIcon,
} from 'lucide-react';
import AddFarmerModal from './add-farmers/add-farmer.modal';

export type FarmerStatus = 'Active' | 'Inactive';

export interface Farmer {
  name: string;
  age: number;
  phone: string;
  state: string;
  lga: string;
  crops: string[];
  status: FarmerStatus;
  img: string;
}

interface Stat {
  label: string;
  value: string;
  delta: string;
  icon: LucideIcon;
}

interface Advisory {
  title: string;
  date: string;
  tag: string;
  icon: LucideIcon;
}

const cropStyles: Record<string, string> = {
  Maize: 'bg-emerald-50 text-emerald-700',
  Groundnut: 'bg-emerald-50 text-emerald-700',
  Rice: 'bg-rose-50 text-rose-600',
  Tomato: 'bg-rose-50 text-rose-600',
  Cowpea: 'bg-emerald-50 text-emerald-700',
  Millet: 'bg-amber-50 text-amber-700',
  Sesame: 'bg-stone-100 text-stone-600',
  Cassava: 'bg-orange-50 text-orange-700',
  Vegetables: 'bg-emerald-50 text-emerald-700',
  Pepper: 'bg-stone-100 text-stone-600',
  Cocoyam: 'bg-stone-100 text-stone-600',
};

const initialFarmers: Farmer[] = [
  { name: 'Baba Musa', age: 45, phone: '0803 123 4567', state: 'Kaduna', lga: 'Igabi', crops: ['Maize', 'Groundnut'], status: 'Active', img: 'https://images.unsplash.com/photo-1552058544-f2b08422138a?w=100&h=100&fit=crop' },
  { name: 'Aisha Bello', age: 38, phone: '0701 987 6543', state: 'Kano', lga: 'Kumbotso', crops: ['Rice', 'Tomato'], status: 'Active', img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop' },
  { name: 'John Danladi', age: 52, phone: '0806 555 1234', state: 'Niger', lga: 'Chanchaga', crops: ['Maize', 'Cowpea'], status: 'Active', img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop' },
  { name: 'Hauwa Ibrahim', age: 29, phone: '0702 222 3344', state: 'Katsina', lga: 'Batagarawa', crops: ['Millet', 'Sesame'], status: 'Inactive', img: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=100&h=100&fit=crop' },
  { name: 'Sani Garba', age: 60, phone: '0809 876 5432', state: 'Oyo', lga: 'Ibarapa', crops: ['Cassava', 'Maize'], status: 'Active', img: 'https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?w=100&h=100&fit=crop' },
  { name: 'Grace Okafor', age: 34, phone: '0810 444 1122', state: 'Enugu', lga: 'Udi', crops: ['Vegetables', 'Pepper'], status: 'Active', img: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100&h=100&fit=crop' },
  { name: 'Haruna Yakubu', age: 41, phone: '0705 333 7788', state: 'Borno', lga: 'Maiduguri', crops: ['Rice', 'Maize'], status: 'Active', img: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop' },
  { name: 'Ngozi Eze', age: 36, phone: '0802 999 2211', state: 'Abia', lga: 'Aba North', crops: ['Cassava', 'Cocoyam'], status: 'Inactive', img: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=100&h=100&fit=crop' },
];

const stats: Stat[] = [
  { label: 'Total Farmers', value: '12,643', delta: '+12.5% from last month', icon: Users },
  { label: 'Active Farmers', value: '9,782', delta: '+8.3% from last month', icon: Sprout },
  { label: 'New This Month', value: '1,243', delta: '+15.2% from last month', icon: Sprout },
  { label: 'States Covered', value: '24', delta: '+2 new states', icon: MapPin },
];

const advisories: Advisory[] = [
  { title: 'Fall Armyworm Alert', date: 'May 28, 2025', tag: 'Maize', icon: AlertTriangle },
  { title: 'Planting Season Advisory', date: 'May 20, 2025', tag: 'General', icon: ClipboardList },
];

const detailTabs = ['Overview', 'Farm Info', 'Activity', 'Advisories'];

function StatusPill({ status }: { status: FarmerStatus }) {
  const styles = status === 'Active'
    ? 'bg-emerald-50 text-emerald-700'
    : 'bg-amber-50 text-amber-700';
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${styles}`}>
      {status}
    </span>
  );
}

function Hero() {
  return (
    <div className="relative mx-6 mt-6 overflow-hidden rounded-2xl lg:mx-8">
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1594771804886-a933bb2d609b?w=1400&h=500&fit=crop"
          alt="Farmland"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#f4f1ea] via-[#f4f1ea]/60 to-transparent" />
      </div>
      <div className="relative px-8 py-10">
        <h1 className="text-4xl font-semibold text-stone-900">Farmers</h1>
        <p className="mt-2 max-w-xs text-[15px] text-stone-600">
          Manage and support farmers across Nigeria's farming communities.
        </p>
      </div>
    </div>
  );
}

function StatCard({ label, value, delta, icon: Icon }: Stat) {
  return (
    <div className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
        <Icon className="h-5 w-5 text-emerald-600" />
      </div>
      <div>
        <p className="text-sm text-stone-500">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold text-stone-900">{value}</p>
        <p className="mt-0.5 text-xs font-medium text-emerald-600">{delta}</p>
      </div>
    </div>
  );
}

interface FarmersTableProps {
  farmers: Farmer[];
  selected: Farmer | null;
  onSelect: (farmer: Farmer) => void;
  onAddFarmerClick: () => void;
}

function FarmersTable({ farmers, selected, onSelect, onAddFarmerClick }: FarmersTableProps) {
  const [query, setQuery] = useState('');
  const filtered = farmers.filter((f) =>
    `${f.name} ${f.phone} ${f.lga}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-stone-900">Farmers</h2>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search farmers by name, phone, or LGA..."
            className="w-full rounded-lg border border-stone-200 bg-stone-50/60 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <button className="flex items-center gap-2 rounded-lg border border-stone-200 px-3.5 py-2.5 text-sm text-stone-600 hover:bg-stone-50">
          All States
          <ChevronDown className="h-4 w-4 text-stone-400" />
        </button>
        <button
          onClick={onAddFarmerClick}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Add Farmer
        </button>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs font-medium uppercase tracking-wide text-stone-400">
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Farmer</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Phone Number</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">State</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">LGA</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Crops</th>
              <th className="pb-3 pr-4 font-medium normal-case text-sm">Status</th>
              <th className="pb-3 font-medium normal-case text-sm" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.map((f) => (
              <tr
                key={f.name}
                onClick={() => onSelect(f)}
                className={`cursor-pointer text-sm transition-colors ${selected?.name === f.name ? 'bg-emerald-50/60' : 'hover:bg-stone-50'
                  }`}
              >
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    <img src={f.img} alt={f.name} className="h-9 w-9 rounded-full object-cover" />
                    <div>
                      <p className="font-medium text-stone-800">{f.name}</p>
                      <p className="text-xs text-stone-400">{f.age} years</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 pr-4 text-stone-600">{f.phone}</td>
                <td className="py-3 pr-4 text-stone-600">{f.state}</td>
                <td className="py-3 pr-4 text-stone-600">{f.lga}</td>
                <td className="py-3 pr-4">
                  <div className="flex flex-wrap gap-1.5">
                    {f.crops.map((c) => (
                      <span
                        key={c}
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${cropStyles[c] || 'bg-stone-100 text-stone-600'}`}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <StatusPill status={f.status} />
                </td>
                <td className="py-3 text-right">
                  <button className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100">
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex items-center justify-between text-sm text-stone-500">
        <p>Showing 1 to {Math.min(8, farmers.length)} of {farmers.length.toLocaleString()} farmers</p>
        <div className="flex items-center gap-1.5">
          <button className="rounded-md p-1.5 hover:bg-stone-100">
            <ChevronLeft className="h-4 w-4" />
          </button>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              className={`h-8 w-8 rounded-md text-sm font-medium ${n === 1 ? 'bg-emerald-600 text-white' : 'text-stone-600 hover:bg-stone-100'
                }`}
            >
              {n}
            </button>
          ))}
          <span className="px-1 text-stone-400">...</span>
          <button className="h-8 w-8 rounded-md text-sm font-medium text-stone-600 hover:bg-stone-100">
            1,581
          </button>
          <button className="rounded-md p-1.5 hover:bg-stone-100">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function FarmerDetail({ farmer }: { farmer: Farmer }) {
  const [tab, setTab] = useState('Overview');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <img src={farmer.img} alt={farmer.name} className="h-14 w-14 rounded-full object-cover" />
            <div>
              <p className="font-semibold text-stone-900">{farmer.name}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                <Phone className="h-3.5 w-3.5" /> {farmer.phone}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                <MapPin className="h-3.5 w-3.5" /> {farmer.lga}, {farmer.state} State
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                <MapPin className="h-3.5 w-3.5" /> {farmer.age} years old
              </p>
            </div>
          </div>
          <StatusPill status={farmer.status} />
        </div>

        <div className="mt-5 flex gap-5 border-b border-stone-100 text-sm">
          {detailTabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`-mb-px border-b-2 pb-2.5 font-medium transition-colors ${tab === t
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-stone-400 hover:text-stone-600'
                }`}
            >
              {t}
            </button>
          ))}
        </div>

        <dl className="mt-4 space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-stone-500">
              <Calendar className="h-4 w-4" /> Registration Date
            </dt>
            <dd className="font-medium text-stone-800">Jan 15, 2024</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-stone-500">
              <Ruler className="h-4 w-4" /> Farm Size
            </dt>
            <dd className="font-medium text-stone-800">2.5 hectares</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-stone-500">
              <Sprout className="h-4 w-4" /> Primary Crops
            </dt>
            <dd className="font-medium text-stone-800">{farmer.crops.join(', ')}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-stone-500">
              <User2 className="h-4 w-4" /> Extension Officer
            </dt>
            <dd className="font-medium text-stone-800">Maryam Usman</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-stone-500">
              <Clock className="h-4 w-4" /> Last Contact
            </dt>
            <dd className="font-medium text-stone-800">May 30, 2025</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-stone-900">Recent Advisories</h3>
          <button className="flex items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-700">
            View all <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {advisories.map(({ title, date, tag, icon: Icon }) => (
            <div key={title} className="flex items-center justify-between rounded-xl bg-stone-50 p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50">
                  <Icon className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-stone-800">{title}</p>
                  <p className="text-xs text-stone-400">{date}</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
                {tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const FarmerPage = () => {
  const [farmers, setFarmers] = useState<Farmer[]>(initialFarmers);
  const [selected, setSelected] = useState<Farmer>(initialFarmers[0]);
  const [isAddOpen, setIsAddOpen] = useState(false);

  function handleAddFarmer(farmer: Farmer) {
    setFarmers((prev) => [farmer, ...prev]);
    setSelected(farmer);
  }

  return (
    <div className="min-h-screen bg-[#f4f1ea]">
      <Hero />

      <main className="px-6 py-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((s) => (
            <StatCard key={s.label} {...s} />
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <FarmersTable
            farmers={farmers}
            selected={selected}
            onSelect={setSelected}
            onAddFarmerClick={() => setIsAddOpen(true)}
          />
          <FarmerDetail farmer={selected} />
        </div>
      </main>

      <AddFarmerModal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdd={handleAddFarmer}
      />
    </div>
  );
};

export default FarmerPage;