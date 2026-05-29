import { db } from '@/lib/db/client';

export default function DashboardPage() {
  const appStats = db.applications.getStats();
  const jobStats = db.jobs.getStats();
  
  const byStatus = (appStats.byStatus as { status: string; count: number }[]);
  const statusCounts: Record<string, number> = {};
  byStatus.forEach(s => { statusCounts[s.status] = s.count; });
  
  const jobByStatus = (jobStats.byStatus as { status: string; count: number }[]);
  const jobStatusCounts: Record<string, number> = {};
  jobByStatus.forEach(s => { jobStatusCounts[s.status] = s.count; });

  const kanbanColumns = [
    { id: 'discovered', label: 'Discovered', emoji: '🔍', count: jobStatusCounts['discovered'] ?? 0 },
    { id: 'saved', label: 'Saved', emoji: '🔖', count: jobStatusCounts['saved'] ?? 0 },
    { id: 'applied', label: 'Applied', emoji: '📤', count: statusCounts['submitted'] ?? 0 },
    { id: 'interview', label: 'Interview', emoji: '🎤', count: statusCounts['interview_scheduled'] ?? 0 },
    { id: 'offer', label: 'Offer', emoji: '🎉', count: statusCounts['offer_received'] ?? 0 },
    { id: 'rejected', label: 'Rejected', emoji: '❌', count: statusCounts['rejected'] ?? 0 },
  ];

  const recentApps = db.applications.getAll().slice(0, 10);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Your job search at a glance</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <a href="/jobs/discover" className="btn btn-primary" id="btn-discover-jobs">
            🔍 Discover Jobs
          </a>
          <a href="/applications/new" className="btn btn-secondary" id="btn-add-application">
            + Add Application
          </a>
        </div>
      </div>

      <div className="page-body">
        {/* Stats Row */}
        <div className="stats-grid">
          <div className="stat-card" style={{ '--accent-gradient': 'linear-gradient(90deg, #6366f1, #8b5cf6)' } as React.CSSProperties}>
            <div className="stat-value">{jobStats.total}</div>
            <div className="stat-label">Jobs Discovered</div>
          </div>
          <div className="stat-card" style={{ '--accent-gradient': 'linear-gradient(90deg, #8b5cf6, #a855f7)' } as React.CSSProperties}>
            <div className="stat-value">{appStats.total}</div>
            <div className="stat-label">Applications</div>
          </div>
          <div className="stat-card" style={{ '--accent-gradient': 'linear-gradient(90deg, #f59e0b, #f97316)' } as React.CSSProperties}>
            <div className="stat-value">{statusCounts['interview_scheduled'] ?? 0}</div>
            <div className="stat-label">Interviews</div>
          </div>
          <div className="stat-card" style={{ '--accent-gradient': 'linear-gradient(90deg, #10b981, #34d399)' } as React.CSSProperties}>
            <div className="stat-value">{appStats.interviewRate}%</div>
            <div className="stat-label">Interview Rate</div>
          </div>
          <div className="stat-card" style={{ '--accent-gradient': 'linear-gradient(90deg, #10b981, #059669)' } as React.CSSProperties}>
            <div className="stat-value">{statusCounts['offer_received'] ?? 0}</div>
            <div className="stat-label">Offers</div>
          </div>
          <div className="stat-card" style={{ '--accent-gradient': 'linear-gradient(90deg, #3b82f6, #60a5fa)' } as React.CSSProperties}>
            <div className="stat-value">
              {jobStats.avgScore ? Math.round(jobStats.avgScore) : '—'}
            </div>
            <div className="stat-label">Avg Match Score</div>
          </div>
        </div>

        {/* Pipeline Overview */}
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="card-header">
            <span className="card-title">Application Pipeline</span>
            <a href="/applications" className="btn btn-sm btn-secondary">View All →</a>
          </div>
          <div style={{ padding: '20px', display: 'flex', gap: '12px', overflowX: 'auto' }}>
            {kanbanColumns.map(col => (
              <div key={col.id} style={{
                flex: '1 0 120px',
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>{col.emoji}</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                  {col.count}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {col.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid-2">
          {/* Recent Applications */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Recent Applications</span>
              <a href="/applications" className="btn btn-sm btn-secondary">All →</a>
            </div>
            <div>
              {recentApps.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📋</div>
                  <div className="empty-title">No applications yet</div>
                  <div className="empty-text">Start by discovering jobs and applying</div>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Job</th>
                      <th>Status</th>
                      <th>Applied</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentApps.map((app: any) => (
                      <tr key={app.id}>
                        <td>
                          <a href={`/applications/${app.id}`} style={{ textDecoration: 'none', color: 'var(--text-primary)' }}>
                            <div style={{ fontWeight: 500, fontSize: '13px' }}>{app.title}</div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{app.company}</div>
                          </a>
                        </td>
                        <td>
                          <span className={`badge badge-${app.status.replace('_', '-')}`}>
                            {app.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                          {new Date(app.applied_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Quick Actions</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <a href="/jobs/discover" className="btn btn-primary btn-lg" id="qa-discover" style={{ justifyContent: 'flex-start' }}>
                🔍 Discover Jobs from LinkedIn, Xing, Indeed, StepStone
              </a>
              <a href="/email" className="btn btn-secondary btn-lg" id="qa-email-sync" style={{ justifyContent: 'flex-start' }}>
                ✉️ Sync Emails &amp; Update Statuses
              </a>
              <a href="/documents" className="btn btn-secondary btn-lg" id="qa-documents" style={{ justifyContent: 'flex-start' }}>
                📄 Manage Resume &amp; Cover Letters
              </a>
              <a href="/applications/new" className="btn btn-secondary btn-lg" id="qa-new-application" style={{ justifyContent: 'flex-start' }}>
                ✍️ Log a New Application Manually
              </a>
              <a href="/settings" className="btn btn-secondary btn-lg" id="qa-settings" style={{ justifyContent: 'flex-start' }}>
                ⚙️ Configure Gmail &amp; Gemini API
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
