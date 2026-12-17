import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Trash2 } from 'lucide-react';
import { jobApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';

export default function SavedJobsPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = () => {
    jobApi
      .getSavedJobs()
      .then((res) => setJobs(res.jobs || []))
      .catch(() => toast.error('Failed to load saved jobs'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleUnsave = async (jobId) => {
    try {
      await jobApi.unsaveJob(jobId);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
      toast.info('Removed from saved jobs');
    } catch {
      toast.error('Failed to remove bookmark');
    }
  };

  if (loading) return <LoadingSpinner label="Loading saved jobs..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Saved Jobs</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Bookmarked openings you want to review or apply to later.
        </p>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Bookmark interesting jobs or internships while browsing to quickly return to them here."
          action={
            <Link
              to="/jobs"
              className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Browse Jobs
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/jobs/${job._id}`}
                      className="text-lg font-semibold text-slate-900 hover:text-primary-600 dark:text-white"
                    >
                      {job.title}
                    </Link>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {job.company?.name || 'Company'}
                    </p>
                  </div>
                  <StatusBadge status={job.jobType} />
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {job.location} ({job.workMode})
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <Link
                  to={`/jobs/${job._id}`}
                  className="text-sm font-semibold text-primary-600 hover:underline"
                >
                  View &amp; Apply
                </Link>
                <button
                  type="button"
                  onClick={() => handleUnsave(job._id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
