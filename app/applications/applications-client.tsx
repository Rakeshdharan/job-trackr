'use client';

import { useState } from 'react';

const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted', under_review: 'Under Review',
  interview_scheduled: 'Interview', offer_received: 'Offer',
  rejected: 'Rejected', withdrawn: 'Withdrawn',
};

const STATUS_BADGE: Record<string, string> = {
  submitted: 'applied', under_review: 'saved',
  interview_scheduled: 'interview', offer_received: 'offer',
  rejected: 'rejected', withdrawn: 'discovered',
};

export default function ApplicationsClient({ initialApplications }: { initialApplications: any[] }) {
  const [applications, setApplications] = useState(initialApplications);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const filtered = applications
    .filter(a => filterStatus === 'all' || a.status === filterStatus)
    .filter(a => {
      const q = search.toLowerCase();
      return !q || a.title?.toLowerCase().includes(q) || a.company?.toLowerCase().includes(q);
    });

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setApplications(prev => prev.map(a => a.id === id ? { ...a, status } : a));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Applications</h1>
          <p className="page-subtitle">{filtered.length} applications tracked</p>
        </div>
        <a href="/applications/new" className="btn btn-primary" id="btn-new-application">
          + New Application
        </a>
      </div>

      <div className="page-body">
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-body" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: '1 1 200px' }}>
              <label className="form-label" htmlFor="search-apps">Search</label>
              <input id="search-apps" className="form-input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="filter-app-status">Status</label>
              <select id="filter-app-status" className="form-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="all">All</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">No applications yet</div>
            <div className="empty-text">Apply to jobs from the Job Discovery page, or add manually.</div>
            <a href="/applications/new" className="btn btn-primary" style={{ marginTop: '16px' }}>Add Application</a>
          </div>
        ) : (
          <div className="card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Position</th>
                  <th>Company</th>
                  <th>Applied</th>
                  <th>Match</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app: any) => (
                  <tr key={app.id}>
                    <td>
                      <a href={`/applications/${app.id}`} style={{ textDecoration: 'none', color: 'var(--text-primary)', fontWeight: 500 }}>
                        {app.title}
                      </a>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{app.company}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                      {new Date(app.applied_at).toLocaleDateString()}
                    </td>
                    <td>
                      {app.match_score != null ? (
                        <span className={`score-badge ${app.match_score >= 70 ? 'score-high' : app.match_score >= 50 ? 'score-medium' : 'score-low'}`}>
                          {Math.round(app.match_score)}%
                        </span>
                      ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>
                      <select
                        id={`status-app-${app.id}`}
                        className="form-select"
                        style={{ padding: '4px 8px', fontSize: '12px', width: 'auto' }}
                        value={app.status}
                        onChange={e => updateStatus(app.id, e.target.value)}
                      >
                        {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <a href={`/applications/${app.id}`} className="btn btn-sm btn-secondary" id={`view-app-${app.id}`}>View</a>
                        {app.job_url && (
                          <a href={app.job_url} target="_blank" rel="noreferrer" className="btn btn-sm btn-secondary" id={`open-jd-${app.id}`}>JD ↗</a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
