import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Globe, MapPin, Search, Users } from 'lucide-react';
import { companyApi } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

export default function CompaniesDirectoryPage() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedJobs, setSelectedJobs] = useState([]);

  useEffect(() => {
    setLoading(true);
    companyApi
      .getCompanies({ search: search || undefined, status: 'Verified' })
      .then((res) => setCompanies(res.companies || []))
      .catch(() => setCompanies([]))
      .finally(() => setLoading(false));
  }, [search]);

  const openCompany = async (id) => {
    try {
      const res = await companyApi.getCompanyById(id);
      setSelected(res.company);
      setSelectedJobs(res.activeJobs || []);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Hiring Partners &amp; Companies
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Explore verified organizations actively recruiting through CareerBridge AI.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search companies or industry..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading companies..." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {companies.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => openCompany(c._id)}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-primary-300 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 font-bold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-slate-900 dark:text-white">{c.name}</h2>
                      <p className="text-xs text-slate-500">{c.industry}</p>
                    </div>
                  </div>
                  <StatusBadge status={c.verificationStatus} />
                </div>
                <p className="mt-3 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {c.description || 'Verified placement partner organization.'}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                {c.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {c.location}
                  </span>
                )}
                {c.size && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {c.size}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Company Details'}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">{selected.description}</p>
            <div className="flex flex-wrap gap-4 text-xs text-slate-500">
              <span>Industry: {selected.industry}</span>
              <span>Location: {selected.location || 'India'}</span>
              {selected.website && (
                <a
                  href={selected.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary-600 hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" /> Website
                </a>
              )}
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-slate-900 dark:text-white">
                Open Positions ({selectedJobs.length})
              </h3>
              {selectedJobs.length === 0 ? (
                <p className="text-xs text-slate-500">No active openings at this moment.</p>
              ) : (
                <div className="space-y-2">
                  {selectedJobs.map((j) => (
                    <Link
                      key={j._id}
                      to={`/jobs/${j._id}`}
                      onClick={() => setSelected(null)}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:border-primary-400 dark:border-slate-800"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{j.title}</div>
                        <div className="text-xs text-slate-500">{j.location} • {j.workMode}</div>
                      </div>
                      <StatusBadge status={j.jobType} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
