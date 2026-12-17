import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  MapPin,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { studentApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentApi
      .getDashboard()
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your placement dashboard..." />;

  const stats = data?.stats || {};
  const recommendedJobs = data?.recommendedJobs || [];
  const skillGap = data?.skillGap || {};
  const upcomingInterviews = data?.upcomingInterviews || [];

  const statCards = [
    {
      label: 'Profile Completion',
      value: `${stats.profileCompletion || 0}%`,
      icon: Target,
      color: 'text-primary-600 bg-primary-50 dark:bg-primary-950/60 dark:text-primary-400',
      to: '/student/profile',
    },
    {
      label: 'Total Applications',
      value: stats.totalApplications || 0,
      icon: ClipboardList,
      color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400',
      to: '/student/applications',
    },
    {
      label: 'Shortlisted / Review',
      value: (stats.shortlisted || 0) + (stats.underReview || 0),
      icon: TrendingUp,
      color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400',
      to: '/student/applications',
    },
    {
      label: 'Interviews & Offers',
      value: `${stats.interviews || 0} / ${stats.selected || 0}`,
      icon: Award,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
      to: '/student/interviews',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track your applications, AI job compatibility, and placement readiness.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/student/resume"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileText className="h-4 w-4" />
            ATS Resume
          </Link>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <Briefcase className="h-4 w-4" />
            Explore Jobs
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-primary-300 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`rounded-xl p-2 ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {card.value}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* AI Recommended Jobs */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                AI-Matched Jobs for You
              </h2>
            </div>
            <Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {recommendedJobs.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Complete your skills in My Profile to unlock AI job recommendations.
            </p>
          ) : (
            <div className="space-y-3">
              {recommendedJobs.map((job) => (
                <Link
                  key={job._id}
                  to={`/jobs/${job._id}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-primary-300 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900 dark:text-white">{job.title}</h3>
                      <StatusBadge status={job.jobType} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>{job.company?.name || 'Verified Partner'}</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location} ({job.workMode})
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {job.matchScore}% Match
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Skill Gap + Interviews */}
        <div className="space-y-6">
          {/* Skill Gap Snapshot */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Role Readiness
              </h2>
              <span className="text-sm font-bold text-primary-600">
                {skillGap.readinessScore ?? 0}%
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Target: {skillGap.targetRole || 'Full Stack Developer'}
            </p>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-primary-600 transition-all"
                style={{ width: `${skillGap.readinessScore ?? 0}%` }}
              />
            </div>

            {skillGap.missingSkills?.length > 0 && (
              <div className="mt-4">
                <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Top Skills to Add:
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skillGap.missingSkills.slice(0, 5).map((s) => (
                    <span
                      key={s}
                      className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      + {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Link
              to="/student/ai"
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Open AI Career Hub
            </Link>
          </div>

          {/* Upcoming Interviews */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Interviews
              </h2>
              <Link to="/student/interviews" className="text-xs font-medium text-primary-600 hover:underline">
                All
              </Link>
            </div>

            {upcomingInterviews.length === 0 ? (
              <div className="flex flex-col items-center py-6 text-center text-xs text-slate-500">
                <CheckCircle2 className="mb-2 h-6 w-6 text-slate-300" />
                No interviews scheduled yet.
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingInterviews.map((iv) => (
                  <div
                    key={iv._id}
                    className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {iv.job?.title || 'Interview'}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(iv.scheduledDate).toLocaleDateString()}
                      <Clock className="ml-1 h-3.5 w-3.5" />
                      {iv.scheduledTime}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
