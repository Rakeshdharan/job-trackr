'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Job {
  id: number;
  title: string;
  company: string;
  location?: string;
  jd_text?: string;
  match_score?: number;
}

interface Document {
  id: number;
  name: string;
  type: string;
  is_default: number;
}

export default function NewApplicationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preSelectedJobId = searchParams.get('jobId');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [formData, setFormData] = useState({
    job_id: preSelectedJobId ?? '',
    applied_at: new Date().toISOString().split('T')[0],
    resume_doc_id: '',
    cover_letter_doc_id: '',
    application_url: '',
    contact_person: '',
    contact_email: '',
    referral: '',
    notes: '',
  });
  const [customAnswers, setCustomAnswers] = useState<{ question: string; answer: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/jobs').then(r => r.json()).then(setJobs).catch(() => {});
    fetch('/api/documents').then(r => r.json()).then(setDocuments).catch(() => {});
  }, []);

  useEffect(() => {
    if (formData.job_id) {
      const job = jobs.find(j => j.id === parseInt(formData.job_id));
      setSelectedJob(job ?? null);
    }
  }, [formData.job_id, jobs]);

  const addAnswer = () => {
    setCustomAnswers(prev => [...prev, { question: '', answer: '' }]);
  };

  const updateAnswer = (i: number, field: 'question' | 'answer', value: string) => {
    setCustomAnswers(prev => prev.map((a, idx) => idx === i ? { ...a, [field]: value } : a));
  };

  const removeAnswer = (i: number) => {
    setCustomAnswers(prev => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.job_id) { setError('Please select a job'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          job_id: parseInt(formData.job_id),
          resume_doc_id: formData.resume_doc_id ? parseInt(formData.resume_doc_id) : null,
          cover_letter_doc_id: formData.cover_letter_doc_id ? parseInt(formData.cover_letter_doc_id) : null,
          applied_at: new Date(formData.applied_at).toISOString(),
          custom_answers: customAnswers.filter(a => a.question.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/applications/${data.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const resumes = documents.filter(d => d.type === 'resume');
  const coverLetters = documents.filter(d => d.type === 'cover_letter');

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">New Application</h1>
          <p className="page-subtitle">Log a job application and track your submitted materials</p>
        </div>
        <a href="/applications" className="btn btn-secondary">Cancel</a>
      </div>

      <div className="page-body" style={{ maxWidth: 700, margin: '0 auto' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {error && <div className="alert alert-danger">❌ {error}</div>}

          {/* Job Selection */}
          <div className="card">
            <div className="card-header"><span className="card-title">Job Details</span></div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="select-job">Select Job *</label>
                <select
                  id="select-job"
                  className="form-select"
                  value={formData.job_id}
                  onChange={e => setFormData(p => ({ ...p, job_id: e.target.value }))}
                  required
                >
                  <option value="">-- Select a job --</option>
                  {jobs.map(j => (
                    <option key={j.id} value={j.id}>
                      {j.title} @ {j.company} {j.match_score ? `(${Math.round(j.match_score)}% match)` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {selectedJob && (
                <div style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                  <div style={{ fontWeight: 600 }}>{selectedJob.title}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{selectedJob.company} · {selectedJob.location}</div>
                </div>
              )}

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="applied-at">Applied Date *</label>
                  <input
                    id="applied-at"
                    className="form-input"
                    type="date"
                    value={formData.applied_at}
                    onChange={e => setFormData(p => ({ ...p, applied_at: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="application-url">Application URL</label>
                  <input
                    id="application-url"
                    className="form-input"
                    type="url"
                    placeholder="https://..."
                    value={formData.application_url}
                    onChange={e => setFormData(p => ({ ...p, application_url: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Documents Used */}
          <div className="card">
            <div className="card-header"><span className="card-title">📄 Documents Used</span></div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="select-resume">Resume Version</label>
                  <select
                    id="select-resume"
                    className="form-select"
                    value={formData.resume_doc_id}
                    onChange={e => setFormData(p => ({ ...p, resume_doc_id: e.target.value }))}
                  >
                    <option value="">-- Not tracked --</option>
                    {resumes.map(d => (
                      <option key={d.id} value={d.id}>{d.name} {d.is_default ? '(default)' : ''}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="select-cl">Cover Letter</label>
                  <select
                    id="select-cl"
                    className="form-select"
                    value={formData.cover_letter_doc_id}
                    onChange={e => setFormData(p => ({ ...p, cover_letter_doc_id: e.target.value }))}
                  >
                    <option value="">-- Not tracked --</option>
                    {coverLetters.map(d => (
                      <option key={d.id} value={d.id}>{d.name} {d.is_default ? '(default)' : ''}</option>
                    ))}
                  </select>
                </div>
              </div>
              {(resumes.length === 0 || coverLetters.length === 0) && (
                <div className="alert alert-warning">
                  ⚠️ <a href="/documents" style={{ color: 'inherit' }}>Upload your documents</a> to track which version you used.
                </div>
              )}
            </div>
          </div>

          {/* Custom Q&A */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">💬 Application Questions & Answers</span>
              <button type="button" className="btn btn-sm btn-secondary" id="btn-add-qa" onClick={addAnswer}>
                + Add Q&A
              </button>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {customAnswers.length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '12px' }}>
                  Track custom screening questions for this application
                </div>
              )}
              {customAnswers.map((qa, i) => (
                <div key={i} style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>Q&A #{i + 1}</span>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => removeAnswer(i)}>✕</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <input
                      className="form-input"
                      placeholder="Question from the application..."
                      id={`qa-q-${i}`}
                      value={qa.question}
                      onChange={e => updateAnswer(i, 'question', e.target.value)}
                    />
                    <textarea
                      className="form-textarea"
                      placeholder="Your answer..."
                      id={`qa-a-${i}`}
                      rows={3}
                      value={qa.answer}
                      onChange={e => updateAnswer(i, 'answer', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Contact Info */}
          <div className="card">
            <div className="card-header"><span className="card-title">Contact & Notes</span></div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-person">Contact Person</label>
                  <input
                    id="contact-person"
                    className="form-input"
                    placeholder="Hiring Manager name..."
                    value={formData.contact_person}
                    onChange={e => setFormData(p => ({ ...p, contact_person: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-email">Contact Email</label>
                  <input
                    id="contact-email"
                    className="form-input"
                    type="email"
                    placeholder="hiring@company.com"
                    value={formData.contact_email}
                    onChange={e => setFormData(p => ({ ...p, contact_email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="referral">Referral</label>
                <input
                  id="referral"
                  className="form-input"
                  placeholder="Referred by..."
                  value={formData.referral}
                  onChange={e => setFormData(p => ({ ...p, referral: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="notes">Notes</label>
                <textarea
                  id="notes"
                  className="form-textarea"
                  placeholder="Any notes about this application..."
                  rows={3}
                  value={formData.notes}
                  onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <button type="submit" id="btn-submit-application" className="btn btn-primary btn-lg" disabled={saving} style={{ width: '100%' }}>
            {saving ? <><div className="spinner" style={{ width: '16px', height: '16px' }} /> Saving...</> : '✅ Save Application'}
          </button>
        </form>
      </div>
    </>
  );
}
