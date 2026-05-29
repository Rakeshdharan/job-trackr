import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'JobTrackr — AI-Powered Job Application Tracker',
  description: 'Track job applications, score JD matches with AI, and sync email updates automatically.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="app-shell">
          <nav className="sidebar" aria-label="Main navigation">
            <div className="sidebar-brand">
              <div className="brand-icon">⚡</div>
              <span className="brand-name">JobTrackr</span>
            </div>
            
            <ul className="nav-list">
              <li><a href="/" className="nav-link" id="nav-dashboard">
                <span className="nav-icon">📊</span>
                <span>Dashboard</span>
              </a></li>
              <li><a href="/jobs" className="nav-link" id="nav-jobs">
                <span className="nav-icon">🔍</span>
                <span>Job Discovery</span>
              </a></li>
              <li><a href="/applications" className="nav-link" id="nav-applications">
                <span className="nav-icon">📋</span>
                <span>Applications</span>
              </a></li>
              <li><a href="/documents" className="nav-link" id="nav-documents">
                <span className="nav-icon">📄</span>
                <span>Documents</span>
              </a></li>
              <li><a href="/email" className="nav-link" id="nav-email">
                <span className="nav-icon">✉️</span>
                <span>Email Sync</span>
              </a></li>
              <li><a href="/settings" className="nav-link" id="nav-settings">
                <span className="nav-icon">⚙️</span>
                <span>Settings</span>
              </a></li>
            </ul>
            
            <div className="sidebar-footer">
              <div className="sync-status" id="sync-status-indicator">
                <span className="status-dot status-idle"></span>
                <span className="status-text">Ready</span>
              </div>
            </div>
          </nav>
          
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
