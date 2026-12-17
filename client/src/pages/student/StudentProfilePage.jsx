import { useEffect, useState } from 'react';
import {
  FileUp,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getFileUrl, studentApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const TARGET_ROLES = [
  'Full Stack Developer',
  'Software Developer',
  'Cloud Engineer',
  'DevOps Engineer',
  'Data Analyst',
  'AI/ML Engineer',
  'Cybersecurity Engineer',
];

export default function StudentProfilePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [resumeAnalysis, setResumeAnalysis] = useState(null);

  const [form, setForm] = useState({
    phone: '',
    college: '',
    degree: '',
    branch: '',
    graduationYear: '',
    cgpa: '',
    targetRole: 'Full Stack Developer',
    skills: '',
    programmingLanguages: '',
    tools: '',
    github: '',
    linkedin: '',
    portfolio: '',
    projects: [],
    certifications: [],
    experience: [],
    resumeUrl: '',
    resumeOriginalName: '',
    profileCompletion: 0,
  });

  useEffect(() => {
    studentApi
      .getProfile()
      .then(({ profile }) => {
        setForm({
          phone: profile.phone || '',
          college: profile.college || '',
          degree: profile.degree || '',
          branch: profile.branch || '',
          graduationYear: profile.graduationYear || '',
          cgpa: profile.cgpa ?? '',
          targetRole: profile.targetRole || 'Full Stack Developer',
          skills: (profile.skills || []).join(', '),
          programmingLanguages: (profile.programmingLanguages || []).join(', '),
          tools: (profile.tools || []).join(', '),
          github: profile.github || '',
          linkedin: profile.linkedin || '',
          portfolio: profile.portfolio || '',
          projects: profile.projects || [],
          certifications: profile.certifications || [],
          experience: profile.experience || [],
          resumeUrl: profile.resumeUrl || '',
          resumeOriginalName: profile.resumeOriginalName || '',
          profileCompletion: profile.profileCompletion || 0,
        });
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        projects: form.projects.filter((p) => p.title && p.description),
        certifications: form.certifications.filter((c) => c.name && c.issuer),
        experience: form.experience.filter((ex) => ex.title && ex.company),
      };
      const res = await studentApi.updateProfile(payload);
      setForm((prev) => ({
        ...prev,
        profileCompletion: res.profile?.profileCompletion ?? prev.profileCompletion,
      }));
      toast.success('Student profile saved!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Error saving profile');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    try {
      const res = await studentApi.uploadResume(formData);
      setForm((prev) => ({
        ...prev,
        resumeUrl: res.resumeUrl,
        resumeOriginalName: res.fileName,
      }));
      setResumeAnalysis(res.analysis);
      toast.success('Resume uploaded and analyzed!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading student profile..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Student Profile</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Keep your academic record, skills, projects, and resume updated for recruiters.
          </p>
        </div>
        <div className="rounded-xl border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700 dark:border-primary-800 dark:bg-primary-950/60 dark:text-primary-300">
          Completion: {form.profileCompletion}%
        </div>
      </div>

      {/* Resume Upload Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Resume Document (PDF / DOC / DOCX)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {form.resumeUrl ? (
                <>
                  Current:{' '}
                  <a
                    href={getFileUrl(form.resumeUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary-600 hover:underline"
                  >
                    {form.resumeOriginalName || 'View uploaded resume'}
                  </a>
                </>
              ) : (
                'No resume uploaded yet. Upload your resume for instant AI ATS feedback.'
              )}
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
            {uploading ? 'Analyzing...' : 'Upload Resume'}
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleResumeUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        {resumeAnalysis && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
              <Sparkles className="h-4 w-4" />
              AI Resume Score: {resumeAnalysis.score}/100 (ATS Compatibility: {resumeAnalysis.atsCompatibility}%)
            </div>
            {resumeAnalysis.improvementSuggestions?.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                {resumeAnalysis.improvementSuggestions.slice(0, 3).map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Academic & Contact */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            Education &amp; Contact
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">College / University</label>
              <input
                type="text"
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Degree</label>
              <input
                type="text"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
                placeholder="B.Tech / MCA / B.Sc"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Branch / Major</label>
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                placeholder="Computer Science"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Graduation Year</label>
              <input
                type="number"
                value={form.graduationYear}
                onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                placeholder="2026"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">CGPA (0 - 10)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Target Role</label>
              <select
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">GitHub URL</label>
              <input
                type="url"
                value={form.github}
                onChange={(e) => setForm({ ...form, github: e.target.value })}
                placeholder="https://github.com/username"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">LinkedIn URL</label>
              <input
                type="url"
                value={form.linkedin}
                onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            Skills &amp; Tech Stack (comma-separated)
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Core Skills</label>
              <textarea
                rows={3}
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="React, Node.js, MongoDB, REST APIs"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Programming Languages</label>
              <textarea
                rows={3}
                value={form.programmingLanguages}
                onChange={(e) => setForm({ ...form, programmingLanguages: e.target.value })}
                placeholder="JavaScript, Python, C++"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">Tools &amp; Cloud</label>
              <textarea
                rows={3}
                value={form.tools}
                onChange={(e) => setForm({ ...form, tools: e.target.value })}
                placeholder="Git, Docker, AWS, Postman"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Projects */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Projects</h2>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  projects: [...form.projects, { title: '', description: '', technologies: [], link: '' }],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" /> Add Project
            </button>
          </div>
          <div className="space-y-4">
            {form.projects.map((proj, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Project Title"
                    value={proj.title || ''}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    placeholder="Live or GitHub URL"
                    value={proj.link || ''}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...next[idx], link: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Describe problem solved, architecture, and measurable impact..."
                  value={proj.description || ''}
                  onChange={(e) => {
                    const next = [...form.projects];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setForm({ ...form, projects: next });
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <input
                    type="text"
                    placeholder="Technologies (comma-separated)"
                    value={(proj.technologies || []).join(', ')}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = {
                        ...next[idx],
                        technologies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      };
                      setForm({ ...form, projects: next });
                    }}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, projects: form.projects.filter((_, i) => i !== idx) })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Certifications */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Certifications</h2>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  certifications: [...form.certifications, { name: '', issuer: '', credentialUrl: '' }],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" /> Add Certification
            </button>
          </div>
          <div className="space-y-3">
            {form.certifications.map((cert, idx) => (
              <div key={idx} className="grid items-center gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Certification Name"
                  value={cert.name || ''}
                  onChange={(e) => {
                    const next = [...form.certifications];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setForm({ ...form, certifications: next });
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="text"
                  placeholder="Issuer"
                  value={cert.issuer || ''}
                  onChange={(e) => {
                    const next = [...form.certifications];
                    next[idx] = { ...next[idx], issuer: e.target.value };
                    setForm({ ...form, certifications: next });
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="text"
                  placeholder="Credential URL"
                  value={cert.credentialUrl || ''}
                  onChange={(e) => {
                    const next = [...form.certifications];
                    next[idx] = { ...next[idx], credentialUrl: e.target.value };
                    setForm({ ...form, certifications: next });
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      certifications: form.certifications.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-left text-xs font-medium text-rose-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
