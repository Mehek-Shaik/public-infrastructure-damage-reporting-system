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
      {/* Hero Section: midnight-navy split layout with restrained violet-blue-teal accents */}
      <section className="relative overflow-hidden bg-[#05091B] border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/4 h-[420px] w-[520px] rounded-full bg-[#6655F5]/18 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 right-0 h-[360px] w-[420px] rounded-full bg-[#18C9B0]/12 blur-[120px]"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)] gap-10 lg:gap-14 items-stretch">
            <div className="flex flex-col justify-center space-y-6 lg:py-4">
              <div className="inline-flex items-center self-start gap-2 px-3.5 py-1.5 rounded-full bg-[#101A30] border border-[#579BFF]/30 text-xs font-semibold text-[#8DBDFF] shadow-[0_0_24px_-8px_rgba(87,155,255,0.45)]">
                <ShieldCheck size={14} className="text-[#18C9B0] shrink-0" aria-hidden="true" />
                <span>Civic Infrastructure Reporting Platform</span>
              </div>

              <h1
                className="font-display font-bold tracking-[-0.025em] leading-[1.09] max-w-[18ch] text-[#F8FAFC]"
                style={{ fontSize: "clamp(2.25rem, 3.7vw, 3.45rem)", textWrap: "balance" }}
              >
                Public Infrastructure{" "}
                <span className="bg-gradient-to-r from-[#A59BFF] via-[#579BFF] to-[#18C9B0] bg-clip-text text-transparent">
                  Damage Reporting System
                </span>
              </h1>

              <p className="text-base sm:text-[1.0625rem] text-[#AAB5C8] leading-[1.68] max-w-[54ch]">
                Empowering citizens to report public infrastructure problems and helping municipal
                authorities track, manage, and resolve them efficiently.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/report-issue"
                  className="btn-brand group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#579BFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05091B] whitespace-nowrap shrink-0"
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
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-white/15 bg-[#101A30] hover:bg-[#162340] hover:border-[#579BFF]/45 text-[#F8FAFC] text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6655F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05091B] whitespace-nowrap shrink-0"
                >
                  <span>Sign In to Track</span>
                </Link>
              </div>
            </div>

            <div className="flex">
              <div className="relative w-full h-full min-h-[280px] sm:min-h-[360px] lg:min-h-[430px] rounded-2xl overflow-hidden border border-white/12 bg-[#101A30] shadow-[0_28px_60px_-24px_rgba(0,0,0,0.75)]">
                <img
                  src={heroImg}
                  alt="Modern city intersection with maintained asphalt, crosswalks, and LED streetlights"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05091B]/55 via-transparent to-[#6655F5]/10"
                />
              </div>
            </div>
          </div>

          {stats && (
            <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="surface-card p-5 space-y-1.5">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-[#F8FAFC] tracking-tight tabular-nums leading-none">
                  {stats.totalIssues}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-[#AAB5C8]">
                  Submitted Reports
                </p>
              </div>
              <div className="surface-card p-5 space-y-1.5">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-[#18C9B0] tracking-tight tabular-nums leading-none">
                  {stats.resolvedIssues}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-[#AAB5C8]">
                  Resolved Hazards
                </p>
              </div>
              <div className="surface-card p-5 space-y-1.5">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-[#579BFF] tracking-tight tabular-nums leading-none">
                  {stats.inProgressIssues}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-[#AAB5C8]">
                  In Active Repair
                </p>
              </div>
              <div className="surface-card p-5 space-y-1.5">
                <p className="font-display text-3xl sm:text-[2.125rem] font-bold text-[#A59BFF] tracking-tight tabular-nums leading-none">
                  {stats.totalCitizens}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-[#AAB5C8]">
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
          <p className="text-xs sm:text-[13px] font-semibold text-[#579BFF] tracking-[0.06em]">
            How It Works
          </p>
          <h2
            className="font-display text-2xl sm:text-[2rem] font-bold text-[#F8FAFC] tracking-[-0.02em] leading-[1.18]"
            style={{ textWrap: "balance" }}
          >
            Three straightforward steps from hazard sighting to repair
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {steps.map(({ num, title, desc, icon: Icon }) => (
            <div key={num} className="surface-card-hover group p-7 space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-[#18C9B0] tabular-nums">
                  {num}
                </span>
                <div className="w-10 h-10 rounded-xl bg-[#6655F5]/15 border border-[#6655F5]/30 flex items-center justify-center text-[#A59BFF] transition-colors duration-200 group-hover:bg-[#6655F5] group-hover:text-white">
                  <Icon size={18} aria-hidden="true" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-lg font-semibold text-[#F8FAFC] tracking-tight">
                  {title}
                </h3>
                <p className="text-[15px] text-[#AAB5C8] leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Field Context Split */}
      <section className="bg-[#0B1226] border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-stretch">
            <div className="group flex flex-col space-y-5">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-white/12 bg-[#101A30]">
                <img
                  src={roadImg}
                  alt="Municipal inspector measuring an asphalt pothole on a city roadway"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </div>
              <div className="space-y-2 pr-2">
                <h3 className="font-display text-xl font-semibold text-[#F8FAFC] tracking-tight">
                  Roadways, Potholes, and Drainage
                </h3>
                <p className="text-[15px] text-[#AAB5C8] leading-relaxed">
                  Surface craters, open storm drains, and damaged curbs are prioritized with
                  verified location pins and uploaded field photography.
                </p>
              </div>
            </div>

            <div className="group flex flex-col space-y-5">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-white/12 bg-[#101A30]">
                <img
                  src={lightingImg}
                  alt="Modern steel streetlight illuminating a stone sidewalk and pedestrian crosswalk at dusk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </div>
              <div className="space-y-2 pr-2">
                <h3 className="font-display text-xl font-semibold text-[#F8FAFC] tracking-tight">
                  Lighting, Footpaths, and Signals
                </h3>
                <p className="text-[15px] text-[#AAB5C8] leading-relaxed">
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
            <p className="text-xs sm:text-[13px] font-semibold text-[#18C9B0] tracking-[0.06em]">
              Issue Categories
            </p>
            <h2
              className="font-display text-2xl sm:text-[2rem] font-bold text-[#F8FAFC] tracking-[-0.02em] leading-[1.18]"
              style={{ textWrap: "balance" }}
            >
              Structured intake for public infrastructure defects
            </h2>
          </div>
          <Link
            to="/report-issue"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#579BFF] hover:text-[#18C9B0] pb-0.5 border-b border-transparent hover:border-[#18C9B0] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Start a report</span>
            <ArrowRight
              size={15}
              className="transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 bg-[#101A30] border border-white/10 rounded-2xl overflow-hidden">
          {ISSUE_CATEGORIES.map((category, idx) => (
            <div
              key={category.name}
              className="p-7 lg:p-8 border-b border-white/10 sm:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r lg:[&:nth-last-child(-n+3)]:border-b-0 last:border-b-0 hover:bg-[#152340] transition-colors duration-150 space-y-2.5"
            >
              <span className="inline-block font-mono text-xs font-semibold text-[#579BFF] tabular-nums">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-[1.0625rem] font-semibold text-[#F8FAFC] tracking-tight">
                {category.name}
              </h3>
              <p className="text-sm text-[#AAB5C8] leading-relaxed">{category.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Benefits */}
      <section
        id="benefits"
        className="scroll-mt-20 relative overflow-hidden bg-[#101A30] border-t border-white/10 py-20 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-1/4 h-[340px] w-[480px] rounded-full bg-[#6655F5]/14 blur-[120px]"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-14">
            <p className="text-xs sm:text-[13px] font-semibold text-[#A59BFF] tracking-[0.06em]">
              Platform Benefits
            </p>
            <h2
              className="font-display text-2xl sm:text-[2rem] font-bold text-[#F8FAFC] tracking-[-0.02em] leading-[1.18]"
              style={{ textWrap: "balance" }}
            >
              Built for accountable municipal maintenance
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 lg:gap-x-16 gap-y-10 lg:gap-y-12">
            {benefits.map(({ title, desc, icon: Icon }) => (
              <div key={title} className="pt-7 border-t border-white/12 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#579BFF]/12 border border-[#579BFF]/25 flex items-center justify-center text-[#18C9B0]">
                  <Icon size={19} aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F8FAFC] tracking-tight">
                  {title}
                </h3>
                <p className="text-[15px] text-[#AAB5C8] leading-relaxed max-w-lg">{desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 pt-10 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <p className="text-[15px] text-[#AAB5C8] max-w-xl leading-relaxed">
              Create a free citizen account to submit reports and receive timeline updates.
            </p>
            <Link
              to="/register"
              className="btn-brand group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18C9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101A30] whitespace-nowrap shrink-0"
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
