
'use client';

import { useEffect, useState } from 'react';
import {
  Calendar, Ruler, Clock, Cpu, Activity, Info
} from 'lucide-react';
import { Farmer } from '@/types';
import { advisories, InfoRow, StatusPill } from '../farmers';
import { useRunPredictionMutation } from '@/lib/queries/farmers/farmers';
import { socketService } from '@/lib/services';

const detailTabs = ['Overview', 'Farm Info', 'Activity', 'Risk Assessment'];

export function FarmerProfile({ farmer }: { farmer: Farmer }) {
  const [tab, setTab] = useState('Overview');
  
  // Prediction job states
  const [modelName, setModelName] = useState("farmerXential_model");
  const [modelAlias, setModelAlias] = useState("prod");
  const [predictionJobId, setPredictionJobId] = useState<string | null>(null);
  const [predictionStatus, setPredictionStatus] = useState<string | null>(null);
  const [predictionResult, setPredictionResult] = useState<any>(null);
  const [predictionError, setPredictionError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(-1);

  const runPredictionMutation = useRunPredictionMutation();

  const handleRunPrediction = async () => {
    setPredictionError(null);
    setPredictionResult(null);
    setPredictionStatus("initializing");
    setCurrentStep(0); // Queueing

    try {
      // 1. Establish global WebSocket connection
      socketService.connect("/prediction");

      // 2. Call NestJS prediction endpoint using TanStack Query mutation
      const res = await runPredictionMutation.mutateAsync({
        farmerId: farmer.id,
        modelName,
        modelAlias
      });

      const jobId = res?.jobId;
      if (!jobId) {
        throw new Error("No prediction jobId returned from server.");
      }

      setPredictionJobId(jobId);

      // 3. Join prediction room
      socketService.emit("joinPredictionRoom", { jobId });

      // 4. Listen for realtime progress events
      const handlePredictionStatus = (data: any) => {
        console.log("Realtime socket message received:", data);
        if (data.jobId !== jobId) return;

        if (data.status === "active") {
          setPredictionStatus("active");
          setCurrentStep(1); // Extracting features & OpenMeteo weather
        } else if (data.status === "processing") {
          setPredictionStatus("processing");
          setCurrentStep(2); // Classifying Risk Model
        } else if (data.status === "completed") {
          setPredictionStatus("completed");
          setCurrentStep(3); // Complete
          setPredictionResult(data.result);
          socketService.off("predictionStatus", handlePredictionStatus);
        } else if (data.status === "failed") {
          setPredictionStatus("failed");
          setPredictionError(data.error);
          socketService.off("predictionStatus", handlePredictionStatus);
        }
      };

      socketService.on("predictionStatus", handlePredictionStatus);

    } catch (err: any) {
      console.error("Prediction trigger failed:", err);
      setPredictionStatus("failed");
      setPredictionError(err.response?.data?.message || err.message || "Failed to initialize assessment job.");
    }
  };

  useEffect(() => {
    setTab('Overview');
  }, [farmer.id]);

  const renderTabContent = () => {
    switch (tab) {
      case 'Overview':
        return (
          <div className="space-y-4">
            <InfoRow icon={Calendar} label="Registration Date" value="Jan 15, 2024" />
            <InfoRow icon={Ruler} label="Farm Size" value={farmer.farmSize} />
            <InfoRow icon={Clock} label="Last Contact" value="May 30, 2025" />
          </div>
        );

      case 'Farm Info':
        return (
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-stone-500 mb-2">Primary Crops</p>
              <div className="flex flex-wrap gap-1.5">
                {farmer.crops?.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-stone-500 mb-1">Location</p>
              <p className="font-medium text-stone-800">
                {farmer.lga}, {farmer.state}
              </p>
            </div>
          </div>
        );

      case 'Activity':
        return (
          <div className="text-sm text-stone-500">
            No recent activity recorded.
          </div>
        );

      case 'Risk Assessment':
        return (
          <div className="space-y-6">
            {/* AI Controller Section */}
            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-stone-800 uppercase tracking-wider mb-2">
                AI Model Control
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-stone-500 text-xs block mb-1">Select AI Model</label>
                  <select
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-lg p-2 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="farmerXential_model">farmerXential Model (Default)</option>
                    <option value="alternative_risk_model">Alternative XGBoost Classifier</option>
                  </select>
                </div>
                <div>
                  <label className="text-stone-500 text-xs block mb-1">Model Alias / Phase</label>
                  <select
                    value={modelAlias}
                    onChange={(e) => setModelAlias(e.target.value)}
                    className="w-full bg-white border border-stone-200 rounded-lg p-2 text-xs text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="prod">Production (prod)</option>
                    <option value="staging">Staging (staging)</option>
                    <option value="latest">Latest Run (latest)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleRunPrediction}
                disabled={predictionStatus === "initializing" || predictionStatus === "active" || predictionStatus === "processing"}
                className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 px-4 rounded-xl transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Cpu size={18} />
                Run Model Assessment
              </button>
            </div>

            {/* Prediction Progress Steps */}
            {predictionStatus && (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4 shadow-sm">
                <h3 className="text-sm font-semibold text-stone-800 uppercase tracking-wider flex items-center gap-2">
                  <Activity className="text-emerald-600 animate-pulse" size={16} /> Assessment Pipeline
                </h3>
                
                {/* Step Stepper UI */}
                <div className="space-y-3.5 mt-2">
                  <div className="flex items-center gap-3 text-xs">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center border font-bold ${
                      currentStep >= 0 ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-stone-50 border-stone-200 text-stone-400"
                    }`}>
                      {currentStep > 0 ? "✓" : "1"}
                    </span>
                    <span className={currentStep >= 0 ? "text-stone-800 font-semibold" : "text-stone-500"}>
                      Enqueuing job to BullMQ queue broker
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center border font-bold ${
                      currentStep >= 1 ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-stone-50 border-stone-200 text-stone-400"
                    }`}>
                      {currentStep > 1 ? "✓" : "2"}
                    </span>
                    <span className={currentStep >= 1 ? "text-stone-800 font-semibold" : "text-stone-500"}>
                      FastAPI: Fetching satellite weather telemetry & database parameters
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center border font-bold ${
                      currentStep >= 2 ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-stone-50 border-stone-200 text-stone-400"
                    }`}>
                      {currentStep > 2 ? "✓" : "3"}
                    </span>
                    <span className={currentStep >= 2 ? "text-stone-800 font-semibold" : "text-stone-500"}>
                      Applying ML Classifiers (XGBoost/RandomForest)
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center border font-bold ${
                      currentStep >= 3 ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-stone-50 border-stone-200 text-stone-400"
                    }`}>
                      {currentStep === 3 ? "✓" : "4"}
                    </span>
                    <span className={currentStep === 3 ? "text-stone-800 font-semibold" : "text-stone-500"}>
                      Emitting prediction results
                    </span>
                  </div>
                </div>

                {/* Error State */}
                {predictionError && (
                  <div className="p-3.5 bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl flex gap-2">
                    <Info className="flex-shrink-0 mt-0.5" size={16} />
                    <span>{predictionError}</span>
                  </div>
                )}

                {/* Completed Output Results */}
                {predictionResult && (
                  <div className="border-t border-stone-100 pt-5 mt-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-stone-500 text-xs block uppercase tracking-wider">Assessment Status</span>
                        <span className={`inline-block px-3 py-1 mt-1 rounded-full text-xs font-bold ${
                          predictionResult.priority_label.includes("High")
                            ? "bg-red-50 text-red-600 border border-red-200"
                            : predictionResult.priority_label.includes("Medium")
                            ? "bg-amber-50 text-amber-600 border border-amber-200"
                            : "bg-emerald-50 text-emerald-600 border border-emerald-200"
                        }`}>
                          {predictionResult.priority_label}
                        </span>
                      </div>

                      {/* Circular Progress Gauge */}
                      <div className="flex flex-col items-center">
                        <span className="text-stone-500 text-[10px] uppercase block tracking-wider mb-1">Risk Score</span>
                        <div className="relative flex items-center justify-center">
                          <svg className="w-16 h-16 transform -rotate-90">
                            <circle
                              cx="32"
                              cy="32"
                              r="26"
                              stroke="#f5f5f4"
                              strokeWidth="4"
                              fill="transparent"
                            />
                            <circle
                              cx="32"
                              cy="32"
                              r="26"
                              stroke={predictionResult.priority_label.includes("High") ? "#ef4444" : "#10b981"}
                              strokeWidth="4"
                              fill="transparent"
                              strokeDasharray={2 * Math.PI * 26}
                              strokeDashoffset={2 * Math.PI * 26 * (1 - predictionResult.risk_score_percent / 100)}
                            />
                          </svg>
                          <span className="absolute text-xs font-bold text-stone-800">
                            {predictionResult.risk_score_percent}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Top Risk Factors list */}
                    <div>
                      <span className="text-stone-500 text-xs block uppercase tracking-wider mb-2">Key Risk Factors</span>
                      <ul className="space-y-1.5 bg-stone-50 p-3 rounded-xl border border-stone-100">
                        {predictionResult.top_risk_factors?.map((factor: string, idx: number) => (
                          <li key={idx} className="text-xs text-stone-600 flex items-start gap-2">
                            <span className="text-emerald-500 font-bold">•</span> {factor}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">

      {/* LEFT MAIN */}
      <div className="space-y-6">

        {/* SINGLE HEADER */}
        <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <img
                src={farmer.profilePicture}
                alt={`${farmer.firstName} ${farmer.lastName}`}
                className="h-14 w-14 rounded-full object-cover"
              />

              <div>
                <p className="text-lg font-semibold text-stone-900">
                  {farmer.firstName} {farmer.lastName}
                </p>
                <p className="text-xs text-stone-500">{farmer.phone}</p>
                <p className="text-xs text-stone-500">
                  {farmer.lga}, {farmer.state}
                </p>
              </div>
            </div>

            <StatusPill status={farmer.status} />
          </div>

          {/* TABS */}
          <div className="mt-5 flex gap-5 border-b border-stone-100 text-sm">
            {detailTabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 pb-2.5 font-medium transition ${tab === t
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-stone-400 hover:text-stone-600'
                  }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-4">{renderTabContent()}</div>
        </div>

        {/* ADVISORIES */}
        <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
          <h3 className="font-semibold text-stone-900 mb-4">
            Recent Advisories
          </h3>

          <div className="space-y-3">
            {advisories.map(({ title, date, tag, icon: Icon }) => (
              <div
                key={title}
                className="flex items-center justify-between rounded-xl bg-stone-50 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-emerald-600" />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-stone-900">{title}</p>
                    <p className="text-xs text-stone-400">{date}</p>
                  </div>
                </div>

                <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">
                  {tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT SIDEBAR  */}
      <div className="space-y-4 lg:sticky lg:top-6 h-fit">

        {/* STATUS SUMMARY ONLY */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Profile Summary
          </p>

          <div className="flex items-center justify-between">
            <span className="text-stone-500">Status</span>
            <StatusPill status={farmer.status} />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Farm Size</span>
            <span className="font-medium text-stone-800">
              {farmer.farmSize}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-stone-500">Age</span>
            <span className="font-medium text-stone-800">
              {farmer.age}
            </span>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Quick Actions
          </p>

          <button className="w-full rounded-lg bg-emerald-600 text-white py-2 text-sm font-medium hover:bg-emerald-700">
            Send Advisory
          </button>

          <button className="w-full mt-2 rounded-lg border border-stone-200 py-2 text-sm text-stone-600 hover:bg-stone-50">
            Contact Farmer
          </button>
        </div>

        {/* FARM OVERVIEW */}
        <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
          <p className="text-xs text-stone-400 uppercase mb-3">
            Farm Overview
          </p>

          <div className="flex justify-between text-sm">
            <span className="text-stone-500">Crops</span>
            <span className="font-medium">{farmer.crops?.length}</span>
          </div>

          <div className="mt-2 flex justify-between text-sm">
            <span className="text-stone-500">Location</span>
            <span className="font-medium">{farmer.state}</span>
          </div>
        </div>

      </div>
    </div>
  );
}