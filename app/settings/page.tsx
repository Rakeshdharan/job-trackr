'use client';

import { useState, useEffect } from 'react';

interface Setting {
  key: string;
  value: string;
  isSet: boolean;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [gmailStatus, setGmailStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(data => {
      setSettings(data);
      const initial: Record<string, string> = {};
      data.forEach((s: Setting) => {
        if (!['gmail_refresh_token', 'gmail_access_token'].includes(s.key)) {
          initial[s.key] = s.isSet && s.value === '••••••••' ? '' : s.value;
        }
      });
      setFormData(initial);
    });

    // Check for query params
    const params = new URLSearchParams(window.location.search);
    if (params.get('gmail') === 'connected') setGmailStatus('connected');
    if (params.get('error')) setGmailStatus('error: ' + params.get('error'));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const toSave: Record<string, string> = {};
      for (const [key, val] of Object.entries(formData)) {
        if (val && val !== '••••••••') toSave[key] = val;
      }
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toSave),
      });
      if (!res.ok) throw new Error('Failed to save');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const getSettingStatus = (key: string): boolean => {
    return settings.find(s => s.key === key)?.isSet ?? false;
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure API keys, email, and job search preferences</p>
        </div>
      </div>

      <div className="page-body" style={{ maxWidth: 700, margin: '0 auto' }}>
        {saved && <div className="alert alert-success" style={{ marginBottom: '20px' }}>✅ Settings saved successfully!</div>}
        {error && <div className="alert alert-danger" style={{ marginBottom: '20px' }}>❌ {error}</div>}
        {gmailStatus === 'connected' && <div className="alert alert-success" style={{ marginBottom: '20px' }}>✅ Gmail connected successfully!</div>}
        {gmailStatus?.startsWith('error') && <div className="alert alert-danger" style={{ marginBottom: '20px' }}>❌ Gmail error: {gmailStatus}</div>}

        {/* Gemini API */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <span className="card-title">🤖 Google Gemini API</span>
            <span className={`badge ${getSettingStatus('gemini_api_key') ? 'badge-offer' : 'badge-rejected'}`}>
              {getSettingStatus('gemini_api_key') ? '✓ Configured' : '⚠ Not set'}
            </span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="alert alert-info">
              Get your free API key at <a href="https://ai.google.dev" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>ai.google.dev</a>.
              Used for JD match scoring and email classification.
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="gemini-api-key">API Key</label>
              <input
                id="gemini-api-key"
                className="form-input"
                type="password"
                placeholder={getSettingStatus('gemini_api_key') ? '••••••••' : 'AIza...'}
                value={formData.gemini_api_key ?? ''}
                onChange={e => setFormData(p => ({ ...p, gemini_api_key: e.target.value }))}
              />
            </div>
          </div>
        </div>

        {/* Gmail */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <span className="card-title">✉️ Gmail Integration</span>
            <span className={`badge ${getSettingStatus('gmail_refresh_token') ? 'badge-offer' : 'badge-rejected'}`}>
              {getSettingStatus('gmail_refresh_token') ? '✓ Connected' : '⚠ Not connected'}
            </span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="alert alert-info">
              <strong>Setup steps:</strong><br />
              1. Go to <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>Google Cloud Console</a><br />
              2. Create a project → Enable Gmail API<br />
              3. Create OAuth2 credentials (Desktop app type)<br />
              4. Add <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--bg-glass)', padding: '1px 4px', borderRadius: '3px' }}>http://localhost:3000</code> as authorized redirect URI<br />
              5. Enter credentials below, then click Connect Gmail
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="gmail-client-id">Client ID</label>
                <input
                  id="gmail-client-id"
                  className="form-input"
                  type="password"
                  placeholder={getSettingStatus('gmail_client_id') ? '••••••••' : 'Client ID...'}
                  value={formData.gmail_client_id ?? ''}
                  onChange={e => setFormData(p => ({ ...p, gmail_client_id: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="gmail-client-secret">Client Secret</label>
                <input
                  id="gmail-client-secret"
                  className="form-input"
                  type="password"
                  placeholder={getSettingStatus('gmail_client_secret') ? '••••••••' : 'Client Secret...'}
                  value={formData.gmail_client_secret ?? ''}
                  onChange={e => setFormData(p => ({ ...p, gmail_client_secret: e.target.value }))}
                />
              </div>
            </div>
            <button
              id="btn-connect-gmail"
              className="btn btn-secondary"
              onClick={handleSave}
              style={{ marginBottom: '8px' }}
            >
              Save Credentials First
            </button>
            <a
              href="/api/auth/gmail"
              id="btn-oauth-gmail"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              🔐 Connect Gmail (OAuth2)
            </a>
          </div>
        </div>

        {/* Job Search Preferences */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <span className="card-title">🔍 Job Search Preferences</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="min-match-score">Minimum Match Score (0-100)</label>
              <input
                id="min-match-score"
                className="form-input"
                type="number"
                min="0" max="100"
                value={formData.min_match_score ?? '60'}
                onChange={e => setFormData(p => ({ ...p, min_match_score: e.target.value }))}
              />
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Jobs scoring below this threshold won't be saved
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="sync-hour">Daily Sync Hour (0-23)</label>
              <input
                id="sync-hour"
                className="form-input"
                type="number"
                min="0" max="23"
                value={formData.sync_hour ?? '8'}
                onChange={e => setFormData(p => ({ ...p, sync_hour: e.target.value }))}
              />
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Time for automatic email sync and job discovery
              </div>
            </div>
          </div>
        </div>

        <button
          id="btn-save-settings"
          className="btn btn-primary btn-lg"
          onClick={handleSave}
          disabled={saving}
          style={{ width: '100%' }}
        >
          {saving ? <><div className="spinner" style={{ width: '16px', height: '16px' }} /> Saving...</> : '💾 Save Settings'}
        </button>
      </div>
    </>
  );
}
