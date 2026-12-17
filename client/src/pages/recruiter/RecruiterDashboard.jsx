import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Plus,
  Users,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analyticsApi, recruiterApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([recruiterApi.getDashboard(), analyticsApi.getTrends().catch(() => null)])
      .then(([dash, trends]) => {
        setData(dash);
        setCharts(trends?.charts || null);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading recruiter dashboard..." />;

  const stats = data?.stats || {};
  const recentApplicants = data?.recentApplicants || [];
  const activeJobsList = data?.activeJobsList || [];

  const cards = [
    { label: 'Active Jobs', value: stats.activeJobs || 0, icon: Briefcase, to: '/recruiter/jobs' },
    { label: 'Total Applicants', value: stats.totalApplicants || 0, icon: Users, to: '/recruiter/jobs' },
    { label: 'Shortlisted', value: stats.shortlistedCandidates || 0, icon: CheckCircle2, to: '/recruiter/jobs' },
    { label: 'Interviews', value: stats.interviews || 0, icon: Calendar, to: '/recruiter/interviews' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Recruiter Workspace — {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage job postings, run AI candidate ranking, and schedule interviews.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/recruiter/company"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            <Building2 className="h-4 w-4" />
            Company Profile
          </Link>
          <Link
            to="/recruiter/jobs"
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Post / Manage Jobs
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-primary-300 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>{c.label}</span>
                <Icon className="h-4 w-4 text-primary-600" />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{c.value}</div>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Applicants */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            Recent Applicants
          </h2>
          {recentApplicants.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No applications received yet.</p>
          ) : (
            <div className="space-y-3">
              {recentApplicants.map((app) => (
                <Link
                  key={app._id}
                  to={`/recruiter/jobs/${app.job?._id}/applicants`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-primary-300 dark:border-slate-800"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {app.student?.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {app.job?.title} • {app.matchScore}% Match
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Hiring Pipeline Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            Applicant Pipeline Distribution
          </h2>
          {charts?.statusData?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.statusData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#026fc7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeJobsList.map((j) => (
                <Link
                  key={j._id}
                  to={`/recruiter/jobs/${j._id}/applicants`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800"
                >
                  <span className="font-medium">{j.title}</span>
                  <StatusBadge status={j.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
