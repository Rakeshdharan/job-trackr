'use client';

import { useState } from 'react';

const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted', under_review: 'Under Review',
  interview_scheduled: 'Interview Scheduled', offer_received: 'Offer Received',
  rejected: 'Rejected', withdrawn: 'Withdrawn',
};

export default function ApplicationDetail({
  application,
  emails,
  statusHistory,
}: {
  application: any;
  emails: any[];
  statusHistory: any[];
}) {
  const [currentStatus, setCurrentStatus] = useState(application.status);
  const [generatingCL, setGeneratingCL] = useState(false);
  const [generatedCL, setGeneratedCL] = useState('');
  const [tab, setTab] = useState<'overview' | 'documents' | 'emails' | 'timeline' | 'ai'>('overview');

  const updateStatus = async (newStatus: string) => {
    await fetch(`/api/applications/${application.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    setCurrentStatus(newStatus);
  };

  const generateCoverLetter = async () => {
    setGeneratingCL(true);
    setGeneratedCL('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'cover_letter',
          resumeText: application.resume_text ?? '',
          jobDescription: application.jd_text ?? '',
          jobTitle: application.title,
          company: application.company,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setGeneratedCL(data.text);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setGeneratingCL(false);
    }
  };

  const breakdown = application.match_breakdown ? JSON.parse(application.match_breakdown) : null;
  const customAnswers = application.custom_answers ? JSON.parse(application.custom_answers) : [];

  const statusColors: Record<string, string> = {
    submitted: 'var(--accent-primary)', under_review: 'var(--accent-info)',
    interview_scheduled: 'var(--accent-warning)', offer_received: 'var(--accent-success)',
    rejected: 'var(--accent-danger)', withdrawn: 'var(--text-muted)',
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{application.title}</h1>
          <p className="page-subtitle">
            {application.company} {application.location ? `· ${application.location}` : ''} ·
            Applied {new Date(application.applied_at).toLocaleDateString()}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {application.match_score != null && (
            <span className={`score-badge ${application.match_score >= 70 ? 'score-high' : application.match_score >= 50 ? 'score-medium' : 'score-low'}`} style={{ fontSize: '14px', padding: '4px 12px' }}>
              {Math.round(application.match_score)}% Match
            </span>
          )}
          <select
            id="status-selector"
            className="form-select"
            style={{ width: 'auto' }}
            value={currentStatus}
            onChange={e => updateStatus(e.target.value)}
          >
            {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <a href="/applications" className="btn btn-secondary">← Back</a>
        </div>
      </div>

      {/* Status Progress Bar */}
      <div style={{ padding: '0 32px', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', gap: '0', overflow: 'hidden', borderRadius: 'var(--radius-sm)', height: '3px', marginBottom: '16px' }}>
          {Object.keys(STATUS_LABELS).filter(s => s !== 'withdrawn').map((s, i, arr) => {
            const statusIdx = arr.indexOf(currentStatus);
            const isActive = i <= statusIdx;
            return (
              <div key={s} style={{ flex: 1, background: isActive ? `var(--accent-primary)` : 'var(--border-subtle)', transition: 'background 0.3s ease' }} />
            );
          })}
        </div>
      </div>

      <div className="page-body">
        <div className="tabs">
          {[
            { id: 'overview', label: '📊 Overview' },
            { id: 'documents', label: '📄 Documents' },
            { id: 'emails', label: `✉️ Emails (${emails.length})` },
            { id: 'timeline', label: '📅 Timeline' },
            { id: 'ai', label: '🤖 AI Tools' },
          ].map(t => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id as typeof tab)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="grid-2" style={{ alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="card">
                <div className="card-header"><span className="card-title">Application Info</span></div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {[
                    ['Company', application.company],
                    ['Location', application.location ?? '—'],
                    ['Applied', new Date(application.applied_at).toLocaleDateString()],
                    ['Contact', application.contact_person ?? '—'],
                    ['Referral', application.referral ?? '—'],
                  ].map(([label, value]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
                      <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{value}</span>
                    </div>
                  ))}
                  {application.application_url && (
                    <a href={application.application_url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                      View Application ↗
                    </a>
                  )}
                </div>
              </div>

              {application.notes && (
                <div className="card">
                  <div className="card-header"><span className="card-title">Notes</span></div>
                  <div className="card-body">
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>{application.notes}</p>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {breakdown && (
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">AI Match Analysis</span>
                    <span style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: application.match_score >= 70 ? '#10b981' : application.match_score >= 50 ? '#f59e0b' : '#ef4444' }}>
                      {Math.round(application.match_score)}%
                    </span>
                  </div>
                  <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>{breakdown.summary}</div>
                    <div className="score-breakdown">
                      <div className="score-section">
                        <div className="score-section-title">Matching Skills</div>
                        <div className="keyword-list">
                          {breakdown.matchingKeywords?.map((kw: string) => <span key={kw} className="keyword-tag keyword-match">{kw}</span>)}
                        </div>
                      </div>
                      <div className="score-section">
                        <div className="score-section-title">Missing Keywords</div>
                        <div className="keyword-list">
                          {breakdown.missingKeywords?.map((kw: string) => <span key={kw} className="keyword-tag keyword-gap">{kw}</span>)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {customAnswers.length > 0 && (
                <div className="card">
                  <div className="card-header"><span className="card-title">💬 Application Q&A</span></div>
                  <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {customAnswers.map((qa: any, i: number) => (
                      <div key={i} style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-primary)', marginBottom: '6px' }}>Q: {qa.question}</div>
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>{qa.answer}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {tab === 'documents' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[
              { label: '📄 Resume Used', docId: application.resume_doc_id },
              { label: '✉️ Cover Letter Used', docId: application.cover_letter_doc_id },
            ].map(({ label, docId }) => (
              <div key={label} className="card">
                <div className="card-header"><span className="card-title">{label}</span></div>
                <div className="card-body">
                  {docId ? (
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Document ID: {docId} — <a href="/documents" style={{ color: 'var(--accent-primary)' }}>View in Documents</a></div>
                  ) : (
                    <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Not tracked for this application</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Emails Tab */}
        {tab === 'emails' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {emails.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✉️</div>
                <div className="empty-title">No emails synced yet</div>
                <div className="empty-text">Run email sync to automatically detect job-related emails</div>
                <a href="/email" className="btn btn-primary" style={{ marginTop: '12px' }}>Sync Email</a>
              </div>
            ) : emails.map(email => (
              <div key={email.id} className="card">
                <div style={{ padding: '14px 18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ fontWeight: 600, fontSize: '14px' }}>{email.subject}</div>
                    {email.classified_status && (
                      <span className={`badge badge-${email.classified_status === 'interview_scheduled' ? 'interview' : email.classified_status === 'offer_received' ? 'offer' : email.classified_status === 'rejected' ? 'rejected' : 'applied'}`}>
                        {email.classified_status.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    From: {email.sender} · {email.received_at ? new Date(email.received_at).toLocaleDateString() : 'Unknown date'}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{email.snippet}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Timeline Tab */}
        {tab === 'timeline' && (
          <div className="card">
            <div className="card-body">
              {statusHistory.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📅</div>
                  <div className="empty-title">No history yet</div>
                </div>
              ) : (
                <div className="timeline">
                  {statusHistory.map((h: any) => (
                    <div key={h.id} className="timeline-item">
                      <div className="timeline-date">{new Date(h.changed_at).toLocaleString()}</div>
                      <div className="timeline-content">
                        Status changed to <strong>{h.new_status.replace(/_/g, ' ')}</strong>
                        {h.old_status ? ` (was: ${h.old_status.replace(/_/g, ' ')})` : ''}
                        {h.note && <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{h.note}</div>}
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}> via {h.changed_by}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* AI Tools Tab */}
        {tab === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: 700 }}>
            <div className="card">
              <div className="card-header"><span className="card-title">🤖 Generate Cover Letter</span></div>
              <div className="card-body">
                <button
                  id="btn-gen-cover-letter"
                  className="btn btn-primary"
                  onClick={generateCoverLetter}
                  disabled={generatingCL}
                >
                  {generatingCL ? <><div className="spinner" style={{ width: '14px', height: '14px' }} /> Generating...</> : '✨ Generate AI Cover Letter'}
                </button>
                {generatedCL && (
                  <div style={{ marginTop: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Generated Cover Letter</span>
                      <button className="btn btn-sm btn-secondary" onClick={() => navigator.clipboard.writeText(generatedCL)}>Copy</button>
                    </div>
                    <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '16px', fontSize: '13px', lineHeight: 1.8, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                      {generatedCL}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
