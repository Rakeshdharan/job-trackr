'use client';

import { useState } from 'react';

export default function EmailSyncPage() {
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleSync = async () => {
    setSyncing(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/email/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Email Sync</h1>
          <p className="page-subtitle">Read Gmail and auto-update application statuses</p>
        </div>
      </div>

      <div className="page-body" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="card-header">
            <span className="card-title">✉️ Gmail Integration</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="alert alert-info">
              The email sync scans your Gmail for job-related emails (applications, interviews, offers, rejections)
              and automatically updates your application statuses using AI classification.
            </div>

            {error && <div className="alert alert-danger">❌ {error}</div>}

            {result && (
              <div className="alert alert-success">
                ✅ Sync complete! Processed <strong>{result.processed}</strong> emails,
                updated <strong>{result.updated}</strong> application statuses.
                {result.errors?.length > 0 && (
                  <div style={{ marginTop: '8px' }}>
                    ⚠️ {result.errors.length} errors encountered.
                  </div>
                )}
              </div>
            )}

            <button
              id="btn-sync-email"
              className="btn btn-primary btn-lg"
              onClick={handleSync}
              disabled={syncing}
              style={{ width: '100%' }}
            >
              {syncing ? (
                <><div className="spinner" style={{ width: '16px', height: '16px' }} /> Syncing Gmail...</>
              ) : '🔄 Sync Gmail Now'}
            </button>

            <a href="/settings" className="btn btn-secondary" style={{ width: '100%', textAlign: 'center' }}>
              ⚙️ Configure Gmail → Settings
            </a>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">How Email Sync Works</span>
          </div>
          <div className="card-body">
            <div className="timeline">
              {[
                ['Gmail API connects', 'Securely reads your inbox using OAuth2 (read-only access)'],
                ['Filters job emails', 'Searches for keywords: "application", "interview", "offer", "rejected", etc.'],
                ['AI classification', 'Gemini analyzes each email and classifies it by stage'],
                ['Status update', 'If confidence > 70%, your application status is updated automatically'],
                ['Timeline logged', 'All emails are logged to the application timeline for reference'],
              ].map(([title, desc], i) => (
                <div className="timeline-item" key={i}>
                  <div className="timeline-content">
                    <strong style={{ color: 'var(--text-primary)' }}>{title}</strong>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '2px' }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
