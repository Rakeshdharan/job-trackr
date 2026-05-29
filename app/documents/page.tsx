'use client';

import { useState, useEffect, useRef } from 'react';

interface Document {
  id: number;
  type: string;
  name: string;
  content_text: string;
  version: number;
  is_default: number;
  created_at: string;
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [tab, setTab] = useState<'resume' | 'cover_letter' | 'custom'>('resume');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', content_text: '', is_default: false });
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Document | null>(null);
  const [aiScoring, setAiScoring] = useState(false);
  const [jdText, setJdText] = useState('');
  const [scoreResult, setScoreResult] = useState<any>(null);

  const fetchDocs = () => {
    fetch('/api/documents').then(r => r.json()).then(setDocuments);
  };

  useEffect(fetchDocs, []);

  const filtered = documents.filter(d => d.type === tab);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, type: tab }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      fetchDocs();
      setShowAddForm(false);
      setFormData({ name: '', content_text: '', is_default: false });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleScoreAgainstJD = async () => {
    if (!selected || !jdText.trim()) return;
    setAiScoring(true);
    setScoreResult(null);
    try {
      const res = await fetch('/api/ai/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: selected.content_text,
          jobDescription: jdText,
          jobTitle: 'Position',
          company: 'Company',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setScoreResult(data);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAiScoring(false);
    }
  };

  const TAB_LABELS = { resume: '📄 Resumes', cover_letter: '✉️ Cover Letters', custom: '📝 Custom' };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Document Vault</h1>
          <p className="page-subtitle">Manage and version your resumes and cover letters</p>
        </div>
        <button id="btn-add-document" className="btn btn-primary" onClick={() => setShowAddForm(true)}>
          + Add Document
        </button>
      </div>

      <div className="page-body">
        <div className="tabs">
          {(Object.entries(TAB_LABELS) as [typeof tab, string][]).map(([t, l]) => (
            <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} id={`tab-${t}`} onClick={() => setTab(t)}>
              {l} ({documents.filter(d => d.type === t).length})
            </button>
          ))}
        </div>

        <div className="grid-2" style={{ alignItems: 'flex-start' }}>
          {/* Document List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📄</div>
                <div className="empty-title">No {tab === 'resume' ? 'resumes' : 'cover letters'} yet</div>
                <div className="empty-text">Add your document text to start tracking versions</div>
              </div>
            ) : filtered.map(doc => (
              <div key={doc.id}
                className={`card`}
                style={{ cursor: 'pointer', borderColor: selected?.id === doc.id ? 'var(--accent-primary)' : '' }}
                onClick={() => { setSelected(doc); setScoreResult(null); }}
                id={`doc-${doc.id}`}
              >
                <div style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 600, fontSize: '14px' }}>{doc.name}</span>
                      {doc.is_default ? <span className="badge badge-offer">Default</span> : null}
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>v{doc.version}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {new Date(doc.created_at).toLocaleDateString()} · {doc.content_text.length} chars
                    </div>
                  </div>
                  <div style={{ fontSize: '20px' }}>{selected?.id === doc.id ? '✓' : '○'}</div>
                </div>
              </div>
            ))}

            {showAddForm && (
              <div className="card">
                <div className="card-header">
                  <span className="card-title">New Document</span>
                  <button className="modal-close" onClick={() => setShowAddForm(false)}>✕</button>
                </div>
                <div className="card-body">
                  <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="doc-name">Name</label>
                      <input
                        id="doc-name"
                        className="form-input"
                        placeholder="e.g. Resume v3 — ML Focus"
                        value={formData.name}
                        onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="doc-text">Document Text (paste full text)</label>
                      <textarea
                        id="doc-text"
                        className="form-textarea"
                        rows={10}
                        placeholder="Paste the full text of your resume or cover letter..."
                        value={formData.content_text}
                        onChange={e => setFormData(p => ({ ...p, content_text: e.target.value }))}
                        required
                      />
                    </div>
                    <label style={{ display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <input
                        type="checkbox"
                        id="doc-default"
                        checked={formData.is_default}
                        onChange={e => setFormData(p => ({ ...p, is_default: e.target.checked }))}
                      />
                      Set as default (used for AI scoring)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="submit" className="btn btn-primary" id="btn-save-document" disabled={saving}>
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>

          {/* Document Preview + AI Scoring */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {selected ? (
              <>
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">{selected.name}</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>v{selected.version}</span>
                  </div>
                  <div style={{ padding: '16px', maxHeight: '300px', overflowY: 'auto' }}>
                    <pre style={{ fontFamily: 'var(--font-sans)', fontSize: '12px', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                      {selected.content_text}
                    </pre>
                  </div>
                </div>

                {tab === 'resume' && (
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">🤖 Score Against Job Description</span>
                    </div>
                    <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="jd-text">Paste Job Description</label>
                        <textarea
                          id="jd-text"
                          className="form-textarea"
                          rows={6}
                          placeholder="Paste the job description here..."
                          value={jdText}
                          onChange={e => setJdText(e.target.value)}
                        />
                      </div>
                      <button
                        id="btn-score-resume"
                        className="btn btn-primary"
                        onClick={handleScoreAgainstJD}
                        disabled={aiScoring || !jdText.trim()}
                      >
                        {aiScoring ? <><div className="spinner" style={{ width: '14px', height: '14px' }} /> Scoring...</> : '⚡ Score Now'}
                      </button>

                      {scoreResult && (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                            <div style={{ fontSize: '40px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: scoreResult.score >= 70 ? '#10b981' : scoreResult.score >= 50 ? '#f59e0b' : '#ef4444' }}>
                              {scoreResult.score}%
                            </div>
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 600 }}>
                                Recommendation: <span style={{ color: scoreResult.recommendation === 'apply' ? '#10b981' : scoreResult.recommendation === 'tailor' ? '#f59e0b' : '#ef4444' }}>
                                  {scoreResult.recommendation?.toUpperCase()}
                                </span>
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{scoreResult.summary}</div>
                            </div>
                          </div>

                          <div className="score-breakdown">
                            <div className="score-section">
                              <div className="score-section-title">✅ Strengths</div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {scoreResult.strengths?.map((s: string, i: number) => (
                                  <div key={i} style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>• {s}</div>
                                ))}
                              </div>
                            </div>
                            <div className="score-section">
                              <div className="score-section-title">⚠️ Gaps</div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {scoreResult.gaps?.map((g: string, i: number) => (
                                  <div key={i} style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>• {g}</div>
                                ))}
                              </div>
                            </div>
                            <div className="score-section">
                              <div className="score-section-title">🔑 Matching Keywords</div>
                              <div className="keyword-list">
                                {scoreResult.matchingKeywords?.map((kw: string) => (
                                  <span key={kw} className="keyword-tag keyword-match">{kw}</span>
                                ))}
                              </div>
                            </div>
                            <div className="score-section">
                              <div className="score-section-title">❌ Missing Keywords</div>
                              <div className="keyword-list">
                                {scoreResult.missingKeywords?.map((kw: string) => (
                                  <span key={kw} className="keyword-tag keyword-gap">{kw}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state" style={{ border: '1px dashed var(--border-medium)', borderRadius: 'var(--radius-lg)' }}>
                <div className="empty-icon">👈</div>
                <div className="empty-title">Select a document</div>
                <div className="empty-text">Click any document to preview and run AI scoring</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
