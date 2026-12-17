import { useEffect, useState } from 'react';
import { FileUp, Loader2, Plus, Printer, Save, Sparkles, Trash2 } from 'lucide-react';
import { resumeApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ResumeBuilderPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [resume, setResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    resumeApi
      .getMyResume()
      .then((res) => setResume(res.resume))
      .catch(() => toast.error('Could not load resume'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await resumeApi.saveResume(resume);
      setResume(res.resume);
      setAnalysis(res.analysis);
      toast.success(`Resume saved! ATS Score: ${res.resume.atsScore}%`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save resume');
    } finally {
      setSaving(false);
    }
  };

  const handlePdfImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('resume', file);
    setParsing(true);
    try {
      const res = await resumeApi.uploadPdf(fd);
      const info = res.detectedInfo || {};
      setResume((prev) => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          email: info.email || prev.personalInfo?.email || '',
          phone: info.phone || prev.personalInfo?.phone || '',
          linkedin: info.linkedin || prev.personalInfo?.linkedin || '',
          github: info.github || prev.personalInfo?.github || '',
        },
      }));
      toast.success('PDF parsed! Contact links auto-filled.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'PDF parsing failed');
    } finally {
      setParsing(false);
    }
  };

  if (loading || !resume) return <LoadingSpinner label="Loading ATS Resume Builder..." />;

  const pi = resume.personalInfo || {};

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">ATS Resume Builder</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Single-column ATS-friendly layout with live score evaluation &amp; PDF export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            ATS Score: {resume.atsScore}%
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
            Import PDF Info
            <input type="file" accept=".pdf" onChange={handlePdfImport} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-4 w-4" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Resume
          </button>
        </div>
      </div>

      {analysis?.improvementSuggestions?.length > 0 && (
        <div className="no-print rounded-2xl border border-primary-200 bg-primary-50/70 p-4 text-xs text-slate-700 dark:border-primary-800 dark:bg-primary-950/40 dark:text-slate-300">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-primary-700 dark:text-primary-300">
            <Sparkles className="h-4 w-4" />
            AI ATS Optimization Tips
          </div>
          <ul className="list-disc space-y-0.5 pl-5">
            {analysis.improvementSuggestions.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editor Column */}
        <div className="no-print space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-semibold">Personal Details &amp; Summary</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Full Name"
                value={pi.fullName || ''}
                onChange={(e) =>
                  setResume({ ...resume, personalInfo: { ...pi, fullName: e.target.value } })
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="email"
                placeholder="Email"
                value={pi.email || ''}
                onChange={(e) =>
                  setResume({ ...resume, personalInfo: { ...pi, email: e.target.value } })
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                placeholder="Phone"
                value={pi.phone || ''}
                onChange={(e) =>
                  setResume({ ...resume, personalInfo: { ...pi, phone: e.target.value } })
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                placeholder="GitHub URL"
                value={pi.github || ''}
                onChange={(e) =>
                  setResume({ ...resume, personalInfo: { ...pi, github: e.target.value } })
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Professional summary..."
              value={pi.summary || ''}
              onChange={(e) =>
                setResume({ ...resume, personalInfo: { ...pi, summary: e.target.value } })
              }
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-2 text-sm font-semibold">Skills (comma-separated)</h2>
            <textarea
              rows={2}
              value={(resume.skills || []).join(', ')}
              onChange={(e) =>
                setResume({
                  ...resume,
                  skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {/* Education */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Education</h2>
              <button
                type="button"
                onClick={() =>
                  setResume({
                    ...resume,
                    education: [
                      ...(resume.education || []),
                      { institution: '', degree: '', startDate: '', endDate: '', gpa: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div className="space-y-3">
              {(resume.education || []).map((ed, idx) => (
                <div key={idx} className="grid gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:grid-cols-2">
                  <input
                    placeholder="Institution"
                    value={ed.institution || ''}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...next[idx], institution: e.target.value };
                      setResume({ ...resume, education: next });
                    }}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    placeholder="Degree"
                    value={ed.degree || ''}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...next[idx], degree: e.target.value };
                      setResume({ ...resume, education: next });
                    }}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    placeholder="Years (e.g. 2021 - 2025)"
                    value={ed.endDate || ''}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...next[idx], endDate: e.target.value };
                      setResume({ ...resume, education: next });
                    }}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      placeholder="GPA / %"
                      value={ed.gpa || ''}
                      onChange={(e) => {
                        const next = [...resume.education];
                        next[idx] = { ...next[idx], gpa: e.target.value };
                        setResume({ ...resume, education: next });
                      }}
                      className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResume({
                          ...resume,
                          education: resume.education.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Projects */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Projects</h2>
              <button
                type="button"
                onClick={() =>
                  setResume({
                    ...resume,
                    projects: [
                      ...(resume.projects || []),
                      { title: '', description: '', technologies: [], link: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div className="space-y-3">
              {(resume.projects || []).map((proj, idx) => (
                <div key={idx} className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="flex gap-2">
                    <input
                      placeholder="Project Title"
                      value={proj.title || ''}
                      onChange={(e) => {
                        const next = [...resume.projects];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setResume({ ...resume, projects: next });
                      }}
                      className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResume({
                          ...resume,
                          projects: resume.projects.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Description..."
                    value={proj.description || ''}
                    onChange={(e) => {
                      const next = [...resume.projects];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setResume({ ...resume, projects: next });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Printable ATS Preview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm">
          <div className="border-b-2 border-slate-900 pb-4 text-center">
            <h2 className="text-2xl font-bold uppercase tracking-wide">
              {pi.fullName || 'Your Name'}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {[pi.email, pi.phone, pi.linkedin, pi.github].filter(Boolean).join('  •  ')}
            </p>
          </div>

          {pi.summary && (
            <div className="mt-4">
              <h3 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Summary
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{pi.summary}</p>
            </div>
          )}

          {(resume.skills || []).length > 0 && (
            <div className="mt-4">
              <h3 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Technical Skills
              </h3>
              <p className="mt-1.5 text-xs text-slate-700">{resume.skills.join(' • ')}</p>
            </div>
          )}

          {(resume.education || []).length > 0 && (
            <div className="mt-4">
              <h3 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Education
              </h3>
              <div className="mt-2 space-y-1.5">
                {resume.education.map((ed, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <div>
                      <span className="font-semibold">{ed.institution}</span>
                      {ed.degree && ` — ${ed.degree}`}
                    </div>
                    <div className="text-slate-600">
                      {[ed.endDate, ed.gpa].filter(Boolean).join(' | ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(resume.experience || []).length > 0 && (
            <div className="mt-4">
              <h3 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Experience
              </h3>
              <div className="mt-2 space-y-2">
                {resume.experience.map((ex, i) => (
                  <div key={i} className="text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{ex.role} — {ex.company}</span>
                      <span className="text-slate-600">{ex.startDate} - {ex.endDate || 'Present'}</span>
                    </div>
                    {ex.description && <p className="mt-0.5 text-slate-700">{ex.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(resume.projects || []).length > 0 && (
            <div className="mt-4">
              <h3 className="border-b border-slate-300 pb-1 text-xs font-bold uppercase tracking-wider text-slate-800">
                Projects
              </h3>
              <div className="mt-2 space-y-2">
                {resume.projects.map((p, i) => (
                  <div key={i} className="text-xs">
                    <div className="font-semibold">{p.title}</div>
                    <p className="mt-0.5 text-slate-700">{p.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
