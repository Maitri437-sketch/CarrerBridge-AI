import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  Sparkles,
} from 'lucide-react';
import { API_BASE_URL, fetchHealthStatus } from './services/api';

const ROADMAP_PHASES = [
  { phase: 'Phase 0–1', title: 'Setup & MERN Foundation', active: true },
  { phase: 'Phase 2', title: 'Authentication & Roles' },
  { phase: 'Phase 3', title: 'Student Module' },
  { phase: 'Phase 4', title: 'Recruiter & Company' },
  { phase: 'Phase 5', title: 'Applications & Interviews' },
  { phase: 'Phase 6', title: 'AI Features & Fallback' },
  { phase: 'Phase 7', title: 'Messaging, Analytics & Search' },
  { phase: 'Phase 8–10', title: 'Security, Deployment & Prep' },
];

function StatusBadge({ ok, warning, label }) {
  if (ok) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {label}
      </span>
    );
  }

  if (warning) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
        <AlertTriangle className="h-3.5 w-3.5" />
        {label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
      <AlertTriangle className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export default function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const checkBackend = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to reach backend server'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchHealthStatus()
      .then((data) => {
        if (!cancelled) {
          setHealth(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setHealth(null);
          setError(
            err?.response?.data?.message ||
              err?.message ||
              'Unable to reach backend server'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const backendOnline = health?.status === 'online';
  const dbState = health?.database?.state;
  const dbConnected = dbState === 'connected';
  const dbNotConfigured = dbState === 'not_configured';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                CareerBridge AI
              </h1>
              <p className="text-xs text-slate-500">
                AI-Powered Placement &amp; Internship Management System
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={checkBackend}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Checking...' : 'Re-check Health'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-10">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-md bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                Phase 0 &amp; Phase 1 — MERN Foundation
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Environment &amp; Service Health
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Verifying React + Vite client, Express API, CORS, and MongoDB
                Atlas connectivity.
              </p>
            </div>
            <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
              API Base: <code className="font-mono text-slate-900">{API_BASE_URL}</code>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <strong>Backend offline:</strong> {error}. Start the Express
              server from <code className="font-mono">server/</code> with{' '}
              <code className="font-mono">npm run dev</code>.
            </div>
          )}

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Activity className="h-4 w-4 text-primary-600" />
                  React + Vite Client
                </span>
                <StatusBadge ok label="Running" />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Tailwind CSS and Axios client configured for{' '}
                <code className="font-mono">{API_BASE_URL}</code>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Server className="h-4 w-4 text-primary-600" />
                  Express Health API
                </span>
                <StatusBadge
                  ok={backendOnline}
                  label={loading ? 'Checking' : backendOnline ? 'Online' : 'Offline'}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {health?.timestamp
                  ? `Last checked: ${new Date(health.timestamp).toLocaleTimeString()}`
                  : 'Waiting for GET /api/health response.'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Database className="h-4 w-4 text-primary-600" />
                  MongoDB Atlas
                </span>
                <StatusBadge
                  ok={dbConnected}
                  warning={dbNotConfigured}
                  label={
                    dbConnected
                      ? 'Connected'
                      : dbNotConfigured
                        ? 'Needs URI'
                        : dbState || 'Disconnected'
                  }
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {dbConnected
                  ? `Connected to ${health?.database?.host || 'Atlas cluster'} (${health?.database?.name || 'careerbridge_ai'}).`
                  : 'Set your MongoDB Atlas mongodb+srv:// URI in server/.env (no local MongoDB).'}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">
            Project Roadmap Progress
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ROADMAP_PHASES.map((item) => (
              <div
                key={item.phase}
                className={`rounded-xl border p-3.5 ${
                  item.active
                    ? 'border-primary-200 bg-primary-50/60'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="text-xs font-semibold uppercase tracking-wide text-primary-700">
                  {item.phase}
                </div>
                <div className="mt-1 text-sm font-medium text-slate-800">
                  {item.title}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
