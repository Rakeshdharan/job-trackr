'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function JobDiscoveryPage() {
  const router = useRouter();
  const [keywords, setKeywords] = useState('');
  const [location, setLocation] = useState('');
  const [boards, setBoards] = useState({
    linkedin: true,
    indeed: true,
    xing: true,
    stepstone: true,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const toggleBoard = (board: string) => {
    setBoards(prev => ({ ...prev, [board as keyof typeof prev]: !prev[board as keyof typeof prev] }));
  };

  const handleDiscover = async () => {
    if (!keywords.trim()) { setError('Please enter keywords'); return; }
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const selectedBoards = Object.entries(boards).filter(([, v]) => v).map(([k]) => k);
      const res = await fetch('/api/jobs/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords, location, boards: selectedBoards }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Discovery failed');
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const boardConfig = [
    { id: 'linkedin', label: 'LinkedIn', emoji: '💼', color: '#0a66c2' },
    { id: 'indeed', label: 'Indeed', emoji: '🔷', color: '#003a9b' },
    { id: 'xing', label: 'Xing', emoji: '🟢', color: '#00a550' },
    { id: 'stepstone', label: 'StepStone', emoji: '🪨', color: '#e3001b' },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Job Discovery</h1>
          <p className="page-subtitle">Find matching jobs from LinkedIn, Xing, Indeed & StepStone</p>
        </div>
        <a href="/jobs" className="btn btn-secondary" id="btn-view-all-jobs">
          View All Jobs →
        </a>
      </div>

      <div className="page-body">
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
          <div className="card" style={{ marginBottom: '24px' }}>
            <div className="card-header">
              <span className="card-title">🔍 Search Parameters</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {error && <div className="alert alert-danger">⚠️ {error}</div>}

              <div className="form-group">
                <label className="form-label" htmlFor="keywords">Job Keywords</label>
                <input
                  id="keywords"
                  className="form-input"
                  value={keywords}
                  onChange={e => setKeywords(e.target.value)}
                  placeholder="e.g. Senior Software Engineer, React, Node.js"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="location">Location</label>
                <input
                  id="location"
                  className="form-input"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="e.g. Berlin, Germany / Remote"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Job Boards</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {boardConfig.map(board => (
                    <button
                      key={board.id}
                      id={`board-${board.id}`}
                      onClick={() => toggleBoard(board.id)}
                      style={{
                        padding: '12px 16px',
                        background: boards[board.id as keyof typeof boards]
                          ? 'var(--accent-primary-dim)'
                          : 'var(--bg-glass)',
                        border: `1px solid ${boards[board.id as keyof typeof boards] ? 'rgba(99,102,241,0.3)' : 'var(--border-medium)'}`,
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13.5px',
                        fontWeight: 500,
                        fontFamily: 'var(--font-sans)',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span style={{ fontSize: '18px' }}>{board.emoji}</span>
                      <span>{board.label}</span>
                      {boards[board.id as keyof typeof boards] && (
                        <span style={{ marginLeft: 'auto', color: 'var(--accent-primary)', fontSize: '16px' }}>✓</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="alert alert-info">
                ℹ️ A Playwright browser window will open for job boards requiring login. Log in once — sessions are saved automatically.
              </div>

              <button
                id="btn-start-discovery"
                className="btn btn-primary btn-lg"
                onClick={handleDiscover}
                disabled={loading}
                style={{ width: '100%' }}
              >
                {loading ? (
                  <>
                    <div className="spinner" style={{ width: '16px', height: '16px' }} />
                    Scraping jobs... (this may take a few minutes)
                  </>
                ) : (
                  '🚀 Start Discovery & AI Scoring'
                )}
              </button>
            </div>
          </div>

          {/* Results */}
          {result && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">✅ Discovery Complete</span>
              </div>
              <div className="card-body">
                <div className="stats-grid" style={{ marginBottom: '20px' }}>
                  <div className="stat-card">
                    <div className="stat-value">{result.total}</div>
                    <div className="stat-label">Found</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-success)' }}>{result.new}</div>
                    <div className="stat-label">New Added</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-primary)' }}>{result.scored}</div>
                    <div className="stat-label">AI Scored</div>
                  </div>
                </div>

                {result.errors?.length > 0 && (
                  <div className="alert alert-warning" style={{ marginBottom: '16px' }}>
                    ⚠️ Some boards had errors:<br />
                    {result.errors.map((e: string, i: number) => <div key={i}>{e}</div>)}
                  </div>
                )}

                {result.jobs?.length > 0 && (
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Top Matches
                    </div>
                    {result.jobs.slice(0, 10).map((job: any, i: number) => (
                      <div key={i} style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 0',
                        borderBottom: '1px solid var(--border-subtle)',
                        gap: '12px',
                      }}>
                        <div>
                          <div style={{ fontSize: '13.5px', fontWeight: 500 }}>{job.title}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{job.company}</div>
                        </div>
                        {job.score !== undefined && (
                          <span className={`score-badge ${job.score >= 70 ? 'score-high' : job.score >= 50 ? 'score-medium' : 'score-low'}`}>
                            {Math.round(job.score)}%
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: '20px' }}>
                  <a href="/jobs" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                    View All Discovered Jobs →
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
