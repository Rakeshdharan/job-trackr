'use client';

import { useState } from 'react';
import type { Job } from '@/lib/db/client';

const STATUS_LABELS: Record<string, string> = {
  discovered: 'Discovered', saved: 'Saved', applied: 'Applied',
  interview: 'Interview', offer: 'Offer', rejected: 'Rejected', withdrawn: 'Withdrawn',
};

const SOURCE_LABELS: Record<string, string> = {
  linkedin: 'LinkedIn', indeed: 'Indeed', xing: 'Xing',
  stepstone: 'StepStone', manual: 'Manual', other: 'Other',
};

function ScoreRing({ score }: { score: number }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="score-ring" title={`Match score: ${score}%`}>
      <svg width="56" height="56" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
        <circle
          cx="28" cy="28" r={radius} fill="none"
          stroke={color} strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="score-ring-text" style={{ color }}>{score}%</div>
    </div>
  );
}

export default function JobsClient({ initialJobs }: { initialJobs: Job[] }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSource, setFilterSource] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'date'>('score');

  const filtered = jobs
    .filter(j => filterStatus === 'all' || j.status === filterStatus)
    .filter(j => filterSource === 'all' || j.source === filterSource)
    .filter(j => {
      const q = search.toLowerCase();
      return !q || j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'score') return (b.match_score ?? 0) - (a.match_score ?? 0);
      return new Date(b.scraped_at).getTime() - new Date(a.scraped_at).getTime();
    });

  const saveJob = async (id: number, currentStatus: string) => {
    const newStatus = currentStatus === 'saved' ? 'discovered' : 'saved';
    await fetch(`/api/jobs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    setJobs(prev => prev.map(j => j.id === id ? { ...j, status: newStatus } : j));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Job Discovery</h1>
          <p className="page-subtitle">{filtered.length} jobs found — sorted by AI match score</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <a href="/jobs/discover" className="btn btn-primary" id="btn-run-discovery">
            🔍 Run Discovery
          </a>
          <a href="/jobs/add" className="btn btn-secondary" id="btn-add-manual-job">
            + Add Manual
          </a>
        </div>
      </div>

      <div className="page-body">
        {/* Filters */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-body" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: '1 1 200px' }}>
              <label className="form-label" htmlFor="search-jobs">Search</label>
              <input id="search-jobs" className="form-input" placeholder="Search jobs..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="filter-status">Status</label>
              <select id="filter-status" className="form-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="all">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="filter-source">Source</label>
              <select id="filter-source" className="form-select" value={filterSource} onChange={e => setFilterSource(e.target.value)}>
                <option value="all">All Sources</option>
                {Object.entries(SOURCE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="sort-by">Sort By</label>
              <select id="sort-by" className="form-select" value={sortBy} onChange={e => setSortBy(e.target.value as 'score' | 'date')}>
                <option value="score">Match Score</option>
                <option value="date">Date Added</option>
              </select>
            </div>
          </div>
        </div>

        {/* Jobs Grid */}
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <div className="empty-title">No jobs found</div>
            <div className="empty-text">Run job discovery to find matching positions from LinkedIn, Indeed, Xing, and StepStone.</div>
            <a href="/jobs/discover" className="btn btn-primary" style={{ marginTop: '16px' }}>
              Start Discovery
            </a>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map(job => {
              const breakdown = job.match_breakdown ? JSON.parse(job.match_breakdown) : null;
              return (
                <div key={job.id} className="card" style={{ padding: '0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px' }}>
                    {/* Score Ring */}
                    {job.match_score !== null && job.match_score !== undefined ? (
                      <ScoreRing score={Math.round(job.match_score)} />
                    ) : (
                      <div style={{ width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
                        N/A
                      </div>
                    )}

                    {/* Job Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <a href={`/jobs/${job.id}`}
                          id={`job-link-${job.id}`}
                          style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', textDecoration: 'none' }}>
                          {job.title}
                        </a>
                        <span className={`badge badge-${job.status}`}>{STATUS_LABELS[job.status] ?? job.status}</span>
                        {job.remote ? <span className="badge badge-saved">🌍 Remote</span> : null}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                        {job.company} {job.location ? `· ${job.location}` : ''} {job.salary_range ? `· ${job.salary_range}` : ''}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className={`source-tag source-${job.source}`}>{SOURCE_LABELS[job.source]}</span>
                        {breakdown?.recommendation && (
                          <span style={{
                            fontSize: '11px', padding: '2px 8px', borderRadius: '999px', fontWeight: 600,
                            background: breakdown.recommendation === 'apply' ? 'rgba(16,185,129,0.15)' : breakdown.recommendation === 'tailor' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                            color: breakdown.recommendation === 'apply' ? '#34d399' : breakdown.recommendation === 'tailor' ? '#fbbf24' : '#f87171',
                          }}>
                            AI: {breakdown.recommendation.toUpperCase()}
                          </span>
                        )}
                        {breakdown?.missingKeywords?.slice(0, 3).map((kw: string) => (
                          <span key={kw} className="keyword-tag keyword-gap">{kw}</span>
                        ))}
                        {breakdown?.matchingKeywords?.slice(0, 3).map((kw: string) => (
                          <span key={kw} className="keyword-tag keyword-match">{kw}</span>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                      <button
                        id={`save-job-${job.id}`}
                        className="btn btn-sm btn-secondary"
                        onClick={() => saveJob(job.id, job.status)}
                        title={job.status === 'saved' ? 'Unsave' : 'Save'}
                      >
                        {job.status === 'saved' ? '🔖' : '🔲'}
                      </button>
                      {job.url && (
                        <a href={job.url} target="_blank" rel="noreferrer" className="btn btn-sm btn-secondary" id={`open-job-${job.id}`}>
                          Open ↗
                        </a>
                      )}
                      <a href={`/applications/new?jobId=${job.id}`} className="btn btn-sm btn-primary" id={`apply-job-${job.id}`}>
                        Apply
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
