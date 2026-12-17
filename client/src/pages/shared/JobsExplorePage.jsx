import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { jobApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';

export default function JobsExplorePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    jobType: searchParams.get('jobType') || '',
    workMode: searchParams.get('workMode') || '',
    location: searchParams.get('location') || '',
    minSalary: searchParams.get('minSalary') || '',
    sort: searchParams.get('sort') || 'latest',
    page: Number(searchParams.get('page')) || 1,
  });

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) params[k] = v;
      });
      const res = await jobApi.getJobs(params);
      setJobs(res.jobs || []);
      setTotalJobs(res.totalJobs || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    if (q !== filters.search) {
      setFilters((prev) => ({ ...prev, search: q, page: 1 }));
    }
  }, [searchParams]);

  const updateFilter = (key, val) => {
    const next = { ...filters, [key]: val, page: key === 'page' ? val : 1 };
    setFilters(next);
    const sp = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v) sp.set(k, String(v));
    });
    setSearchParams(sp, { replace: true });
  };

  const toggleSave = async (job) => {
    if (user?.role !== 'student') {
      toast.info('Sign in as a student to bookmark jobs');
      return;
    }
    try {
      if (job.isSaved) {
        await jobApi.unsaveJob(job._id);
        setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, isSaved: false } : j)));
        toast.info('Removed from saved jobs');
      } else {
        await jobApi.saveJob(job._id);
        setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, isSaved: true } : j)));
        toast.success('Job saved!');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Action failed');
    }
  };

  const formatComp = (job) => {
    if (job.jobType === 'Internship') {
      return job.stipend?.amount
        ? `₹${job.stipend.amount.toLocaleString()} / ${job.stipend.period || 'month'}`
        : 'Competitive Stipend';
    }
    if (job.salary?.max) {
      return `${job.salary.min || 0}–${job.salary.max} ${job.salary.period || 'LPA'}`;
    }
    return 'Competitive Package';
  };

  return (
    <div className="space-y-6">
      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <Link to="/" className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-5 w-5 text-primary-600" />
            CareerBridge AI
          </Link>
          <div className="flex gap-3 text-sm">
            <Link to="/companies" className="font-medium text-slate-600 hover:text-primary-600">
              Companies
            </Link>
            <Link to="/login" className="font-semibold text-primary-600 hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Jobs &amp; Internships ({totalJobs})
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Discover verified full-time roles and campus internships with AI skill matching.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Title, skill, or company..."
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <select
          value={filters.jobType}
          onChange={(e) => updateFilter('jobType', e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">All Job Types</option>
          <option value="Full-time">Full-time</option>
          <option value="Internship">Internship</option>
        </select>
        <select
          value={filters.workMode}
          onChange={(e) => updateFilter('workMode', e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">All Work Modes</option>
          <option value="Remote">Remote</option>
          <option value="Hybrid">Hybrid</option>
          <option value="On-site">On-site</option>
        </select>
        <input
          type="text"
          placeholder="Location..."
          value={filters.location}
          onChange={(e) => updateFilter('location', e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        />
        <select
          value={filters.sort}
          onChange={(e) => updateFilter('sort', e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="latest">Latest First</option>
          <option value="deadline">Closing Soon</option>
          <option value="salary">Highest Salary</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Fetching opportunities..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching jobs found"
          description="Try broadening your search keywords or clearing filters."
          action={
            <button
              type="button"
              onClick={() =>
                setFilters({
                  search: '',
                  jobType: '',
                  workMode: '',
                  location: '',
                  minSalary: '',
                  sort: 'latest',
                  page: 1,
                })
              }
              className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <div
                key={job._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-primary-300 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/jobs/${job._id}`}
                        className="line-clamp-1 text-base font-semibold text-slate-900 hover:text-primary-600 dark:text-white"
                      >
                        {job.title}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Building2 className="h-3.5 w-3.5" />
                        <span className="truncate">{job.company?.name || 'Verified Company'}</span>
                      </div>
                    </div>
                    {user?.role === 'student' && (
                      <button
                        type="button"
                        onClick={() => toggleSave(job)}
                        className={`rounded-lg p-1.5 transition ${
                          job.isSaved
                            ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/60'
                            : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title={job.isSaved ? 'Remove bookmark' : 'Save job'}
                      >
                        <Bookmark className={`h-4 w-4 ${job.isSaved ? 'fill-current' : ''}`} />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <StatusBadge status={job.jobType} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {job.workMode}
                    </span>
                    {job.matchScore !== undefined && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {job.matchScore}% Match
                      </span>
                    )}
                    {job.hasApplied && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        Applied
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      Deadline: {new Date(job.deadline).toLocaleDateString()}
                    </div>
                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                      {formatComp(job)}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(job.requiredSkills || []).slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link
                    to={`/jobs/${job._id}`}
                    className="block w-full rounded-xl bg-primary-50 py-2 text-center text-xs font-semibold text-primary-700 transition hover:bg-primary-100 dark:bg-primary-950/50 dark:text-primary-300"
                  >
                    View Details &amp; Apply
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={filters.page <= 1}
                onClick={() => updateFilter('page', filters.page - 1)}
                className="rounded-xl border border-slate-300 px-3.5 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-slate-700"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Page {filters.page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={filters.page >= totalPages}
                onClick={() => updateFilter('page', filters.page + 1)}
                className="rounded-xl border border-slate-300 px-3.5 py-1.5 text-sm font-medium disabled:opacity-40 dark:border-slate-700"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
