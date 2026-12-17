import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { applicationApi, jobApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    jobApi
      .getJobById(id)
      .then((res) => setJob(res.job))
      .catch(() => toast.error('Job not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await applicationApi.apply({ jobId: job._id, coverLetter });
      setJob((prev) => ({ ...prev, application: res.application }));
      setApplyOpen(false);
      toast.success('Application submitted successfully!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to apply');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      if (job.isSaved) {
        await jobApi.unsaveJob(job._id);
        setJob((prev) => ({ ...prev, isSaved: false }));
        toast.info('Bookmark removed');
      } else {
        await jobApi.saveJob(job._id);
        setJob((prev) => ({ ...prev, isSaved: true }));
        toast.success('Job saved!');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Action failed');
    }
  };

  if (loading) return <LoadingSpinner label="Loading job details..." />;
  if (!job) {
    return (
      <div className="py-12 text-center">
        <p className="text-slate-500">Job posting could not be found.</p>
        <Link to="/jobs" className="mt-3 inline-block text-sm font-semibold text-primary-600">
          Back to Job Board
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-primary-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{job.title}</h1>
              <StatusBadge status={job.jobType} />
              <StatusBadge status={job.status} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Building2 className="h-4 w-4 text-primary-600" />
                {job.company?.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {job.location} ({job.workMode})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {job.openings || 1} openings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                Apply by {new Date(job.deadline).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === 'student' && (
              <>
                <button
                  type="button"
                  onClick={toggleSave}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Bookmark className={`h-4 w-4 ${job.isSaved ? 'fill-primary-600 text-primary-600' : ''}`} />
                  {job.isSaved ? 'Saved' : 'Save'}
                </button>
                {job.application ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Applied ({job.application.status})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setApplyOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
                  >
                    <Send className="h-4 w-4" />
                    Apply Now
                  </button>
                )}
              </>
            )}
            {!user && (
              <Link
                to="/login"
                className="rounded-xl bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700"
              >
                Sign in to Apply
              </Link>
            )}
          </div>
        </div>

        {/* AI Match Breakdown */}
        {job.match && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
                AI Profile Compatibility: {job.match.matchScore}%
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Matched: {job.match.matchedSkills?.length || 0} | Missing:{' '}
                {job.match.missingSkills?.length || 0}
              </div>
            </div>
            {job.match.reasons?.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                {job.match.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
            {job.match.missingSkills?.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-amber-700 dark:text-amber-300">Skills to highlight/learn:</span>
                {job.match.missingSkills.map((s) => (
                  <span key={s} className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Role Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {job.description}
            </p>
          </div>

          {job.requiredSkills?.length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Required Skills</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {job.requiredSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-lg bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {job.requirements?.length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Requirements</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                {job.requirements.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ul>
            </div>
          )}

          {job.responsibilities?.length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Responsibilities</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                {job.responsibilities.map((resp, idx) => (
                  <li key={idx}>{resp}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply to ${job.title}`}>
        <form onSubmit={handleApply} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your saved Student Profile and uploaded resume will be attached automatically.
          </p>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Cover Letter / Pitch (optional)
            </label>
            <textarea
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly share why you're a strong fit for this role..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setApplyOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Application
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
