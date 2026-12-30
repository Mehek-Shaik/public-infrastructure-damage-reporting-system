import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PublicLayout } from "../layouts/PublicLayout";
import { adminAPI } from "../services/api";
import { ISSUE_CATEGORIES } from "../utils/constants";
import heroImg from "../assets/images/hero_civic_infrastructure_1798014857901.jpg";
import roadImg from "../assets/images/civic_road_maintenance_1798014863502.jpg";
import lightingImg from "../assets/images/civic_street_lighting_1798014860789.jpg";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Clock,
  FileSearch,
  Building2,
} from "lucide-react";

export const LandingPage: React.FC = () => {
  const [stats, setStats] = useState<{
    totalIssues: number;
    resolvedIssues: number;
    inProgressIssues: number;
    totalCitizens: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    adminAPI
      .getPublicStats()
      .then((res) => {
        if (active && res.data) setStats(res.data);
      })
      .catch(() => {
        // Leave stats null when database is not yet connected rather than showing fabricated figures
      });
    return () => {
      active = false;
    };
  }, []);

  const steps = [
    {
      num: "01",
      title: "Capture the Hazard",
      desc: "Select the damage category, describe what needs repair, and attach clear photo evidence directly from your phone or computer.",
      icon: Camera,
    },
    {
      num: "02",
      title: "Pinpoint the Location",
      desc: "Use your browser GPS to detect coordinates automatically, click the interactive map, or type the street address and coordinates manually.",
      icon: MapPin,
    },
    {
      num: "03",
      title: "Track Repair Progress",
      desc: "Follow every status transition from submission to inspection, field assignment, active work, and verified completion.",
      icon: Clock,
    },
  ];

  const benefits = [
    {
      title: "Direct Routing to Departments",
      desc: "Reports are categorized and structured so public works teams can triage hazards without manual phone queues.",
      icon: Building2,
    },
    {
      title: "Documented Resolution Proof",
      desc: "Every completed ticket records completion remarks, timestamps, and optional post-repair photography.",
      icon: ShieldCheck,
    },
    {
      title: "Private Resident Tracking",
      desc: "Your contact details and report records remain scoped to your account, with a clear timeline for each submission.",
      icon: FileSearch,
    },
    {
      title: "Accurate Geographic Context",
      desc: "Saved latitude, longitude, and street descriptions eliminate guesswork for maintenance crews in the field.",
      icon: CheckCircle2,
    },
  ];

  return (
    <PublicLayout>
      {/* Hero Section: authoritative split layout in blue-and-white civic palette */}
      <section className="relative bg-gradient-to-b from-blue-50/70 via-white to-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)] gap-10 lg:gap-14 items-stretch">
            <div className="flex flex-col justify-center space-y-6 lg:py-4">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-blue-700 shrink-0" aria-hidden="true" />
                <p className="text-xs sm:text-[13px] font-semibold text-blue-700 tracking-[0.06em]">
                  Municipal Public Works Portal
                </p>
              </div>

              <h1
                className="font-display font-bold text-slate-900 tracking-[-0.025em] leading-[1.09] max-w-[18ch]"
                style={{ fontSize: "clamp(2.2rem, 3.6vw, 3.35rem)", textWrap: "balance" }}
              >
                Public Infrastructure Damage Reporting System
              </h1>

              <p className="text-base sm:text-[1.0625rem] text-slate-600 leading-[1.68] max-w-[54ch]">
                Empowering citizens to report public infrastructure problems and helping municipal
                authorities track, manage, and resolve them efficiently.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/report-issue"
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-sm font-semibold shadow-sm shadow-blue-900/15 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                >
                  <span>Report an Issue</span>
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-slate-300 bg-white hover:bg-blue-50/60 hover:border-blue-300 text-slate-800 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                >
                  <span>Sign In to Track</span>
                </Link>
              </div>
            </div>

            <div className="flex">
              <div className="w-full h-full min-h-[280px] sm:min-h-[360px] lg:min-h-[430px] rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-100 shadow-[0_22px_50px_-28px_rgba(15,23,42,0.28)]">
                <img
                  src={heroImg}
                  alt="Modern city intersection with maintained asphalt, crosswalks, and LED streetlights"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {stats && (
            <div className="mt-14 pt-9 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-8">
              <div className="space-y-1">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-blue-950 tracking-tight tabular-nums leading-none">
                  {stats.totalIssues}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-slate-500">
                  Submitted Reports
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-blue-700 tracking-tight tabular-nums leading-none">
                  {stats.resolvedIssues}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-slate-500">
                  Resolved Hazards
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-blue-950 tracking-tight tabular-nums leading-none">
                  {stats.inProgressIssues}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-slate-500">
                  In Active Repair
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-blue-950 tracking-tight tabular-nums leading-none">
                  {stats.totalCitizens}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-slate-500">
                  Registered Citizens
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24"
      >
        <div className="max-w-2xl space-y-3 mb-12 lg:mb-14">
          <p className="text-xs sm:text-[13px] font-semibold text-blue-700 tracking-[0.06em]">
            How It Works
          </p>
          <h2
            className="font-display text-2xl sm:text-[2rem] font-bold text-slate-900 tracking-[-0.02em] leading-[1.18]"
            style={{ textWrap: "balance" }}
          >
            Three straightforward steps from hazard sighting to repair
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
          {steps.map(({ num, title, desc, icon: Icon }) => (
            <div
              key={num}
              className="group pt-7 border-t border-slate-200 hover:border-blue-600 transition-colors duration-200 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                  {num}
                </span>
                <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 transition-colors duration-200 group-hover:bg-blue-700 group-hover:text-white group-hover:border-blue-700">
                  <Icon size={18} aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-lg font-semibold text-slate-900 tracking-tight">
                  {title}
                </h3>
                <p className="text-[15px] text-slate-600 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Field Context Split */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-stretch">
            <div className="group flex flex-col space-y-5">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={roadImg}
                  alt="Municipal inspector measuring an asphalt pothole on a city roadway"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </div>
              <div className="space-y-2 pr-2">
                <h3 className="font-display text-xl font-semibold text-slate-900 tracking-tight">
                  Roadways, Potholes, and Drainage
                </h3>
                <p className="text-[15px] text-slate-600 leading-relaxed">
                  Surface craters, open storm drains, and damaged curbs are prioritized with
                  verified location pins and uploaded field photography.
                </p>
              </div>
            </div>

            <div className="group flex flex-col space-y-5">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={lightingImg}
                  alt="Modern steel streetlight illuminating a stone sidewalk and pedestrian crosswalk at dusk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </div>
              <div className="space-y-2 pr-2">
                <h3 className="font-display text-xl font-semibold text-slate-900 tracking-tight">
                  Lighting, Footpaths, and Signals
                </h3>
                <p className="text-[15px] text-slate-600 leading-relaxed">
                  Keep pedestrian corridors safe by flagging darkened streetlights, cracked
                  sidewalks, and malfunctioning traffic signals.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Issue Categories */}
      <section
        id="categories"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs sm:text-[13px] font-semibold text-blue-700 tracking-[0.06em]">
              Issue Categories
            </p>
            <h2
              className="font-display text-2xl sm:text-[2rem] font-bold text-slate-900 tracking-[-0.02em] leading-[1.18]"
              style={{ textWrap: "balance" }}
            >
              Structured intake for public infrastructure defects
            </h2>
          </div>
          <Link
            to="/report-issue"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 pb-0.5 border-b border-transparent hover:border-blue-700 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Start a report</span>
            <ArrowRight
              size={15}
              className="transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          {ISSUE_CATEGORIES.map((category, idx) => (
            <div
              key={category.name}
              className="p-7 lg:p-8 border-b border-slate-200 sm:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r lg:[&:nth-last-child(-n+3)]:border-b-0 last:border-b-0 hover:bg-blue-50/40 transition-colors duration-150 space-y-2.5"
            >
              <span className="inline-block font-mono text-xs font-semibold text-blue-700/80 tabular-nums">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-[1.0625rem] font-semibold text-slate-900 tracking-tight">
                {category.name}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{category.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Benefits */}
      <section
        id="benefits"
        className="scroll-mt-20 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white py-20 lg:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-14">
            <p className="text-xs sm:text-[13px] font-semibold text-sky-300 tracking-[0.06em]">
              Platform Benefits
            </p>
            <h2
              className="font-display text-2xl sm:text-[2rem] font-bold tracking-[-0.02em] leading-[1.18]"
              style={{ textWrap: "balance" }}
            >
              Built for accountable municipal maintenance
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 lg:gap-x-16 gap-y-10 lg:gap-y-12">
            {benefits.map(({ title, desc, icon: Icon }) => (
              <div key={title} className="pt-7 border-t border-white/15 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center text-sky-300">
                  <Icon size={19} aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-white tracking-tight">
                  {title}
                </h3>
                <p className="text-[15px] text-slate-300 leading-relaxed max-w-lg">{desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 pt-10 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <p className="text-[15px] text-slate-200 max-w-xl leading-relaxed">
              Create a free citizen account to submit reports and receive timeline updates.
            </p>
            <Link
              to="/register"
              className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white text-blue-950 hover:bg-blue-50 text-sm font-semibold shadow-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 whitespace-nowrap shrink-0"
            >
              <span>Create Citizen Account</span>
              <ArrowRight
                size={16}
                className="transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
