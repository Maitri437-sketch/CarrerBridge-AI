import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Briefcase,
  Building2,
  CheckCircle2,
  Database,
  FileCheck2,
  LineChart,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { fetchHealthStatus } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../components/common/ProtectedRoute';

const FEATURES = [
  {
    icon: BrainCircuit,
    title: 'AI Resume & Skill-Gap Engine',
    desc: 'ATS score analysis, missing skill detection, role readiness scoring, and 12-week career roadmaps with server-side fallback.',
  },
  {
    icon: Briefcase,
    title: 'Smart Job & Internship Matching',
    desc: 'Real-time compatibility scoring between student profiles and verified campus/industry openings.',
  },
  {
    icon: FileCheck2,
    title: 'Interactive ATS Resume Builder',
    desc: 'Parse existing PDFs automatically, refine structured sections, and print-export clean ATS resumes.',
  },
  {
    icon: MessageSquare,
    title: 'Real-Time Socket.IO Messaging',
    desc: 'Instant recruiter-student chat with typing indicators, online presence, and live application notifications.',
  },
  {
    icon: Building2,
    title: 'Verified Recruiter Pipeline',
    desc: 'Company verification workflow, job approval, AI candidate ranking, and interview scheduling.',
  },
  {
    icon: LineChart,
    title: 'Placement Analytics Dashboard',
    desc: 'Interactive Recharts insights for application funnels, top in-demand skills, branch distribution, and monthly trends.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    fetchHealthStatus()
      .then((d) => setHealth(d))
      .catch(() => setHealth(null));
  }, []);

  const dbConnected = health?.database?.state === 'connected';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight">CareerBridge AI</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <Link to="/jobs" className="hover:text-primary-600">
              Explore Jobs
            </Link>
            <Link to="/companies" className="hover:text-primary-600">
              Companies
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to={getRoleHomePath(user?.role)}
                className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3.5 py-1.5 text-xs font-semibold text-primary-700 dark:border-primary-800 dark:bg-primary-950/60 dark:text-primary-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Placement &amp; Internship Management Platform
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
            Bridge Campus Talent to{' '}
            <span className="text-primary-600 dark:text-primary-400">Dream Careers</span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
            End-to-end MERN platform connecting Students, Recruiters, and Placement Cells with
            AI resume scoring, skill-gap roadmaps, real-time messaging, interview pipelines, and
            live placement analytics.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-primary-700"
            >
              Browse Jobs &amp; Internships
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Create Account
            </Link>
          </div>

          {/* Live System Health Strip */}
          <div className="mt-10 inline-flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <CheckCircle2
                className={`h-4 w-4 ${health?.status === 'online' ? 'text-emerald-500' : 'text-rose-500'}`}
              />
              API: {health?.status === 'online' ? 'Online' : 'Offline'}
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <Database className={`h-4 w-4 ${dbConnected ? 'text-emerald-500' : 'text-amber-500'}`} />
              MongoDB Atlas: {dbConnected ? 'Connected' : health?.database?.state || 'Checking'}
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 text-primary-600" />
              JWT + RBAC + Rate Limiting
            </span>
          </div>
        </div>

        {/* Features Grid */}
        <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-primary-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-primary-700"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
