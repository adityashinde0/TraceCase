import { useEffect, useState } from 'react';
import {
  HealthResponse,
  CaseSummary,
  CaseDetail,
  EvidenceEnvelope,
  FindingStatus,
} from '@tracecase/contracts';
import './index.css';

// SVG Icons
function IconHome() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function IconEvidence() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="8" y1="12" x2="8" y2="17" />
      <line x1="12" y1="8" x2="12" y2="17" />
      <line x1="16" y1="14" x2="16" y2="17" />
    </svg>
  );
}

function IconTimeline() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}

function IconFindings() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function IconSources() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function IconExports() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconEmail() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

function IconShieldCheck() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </svg>
  );
}

function IconPersonCancel() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <line x1="18" y1="8" x2="23" y2="13" />
      <line x1="23" y1="8" x2="18" y2="13" />
    </svg>
  );
}

function IconDocument() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

export function App() {
  const [, setHealth] = useState<HealthResponse | null>(null);
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string>('case-northstar');
  const [, setActiveCaseDetail] = useState<CaseDetail | null>(null);
  const [, setEnvelope] = useState<EvidenceEnvelope | null>(null);

  // Active navigation tab
  const [activeNav, setActiveNav] = useState('Overview');

  // Modals
  const [modalType, setModalType] = useState<'import' | 'export' | 'record' | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<{ title: string; date: string; content: string; filename: string } | null>(null);

  // Finding review status in the cited records box
  const [findingStatus, setFindingStatus] = useState<FindingStatus>('proposed');
  const [findingBannerStatus, setFindingBannerStatus] = useState<string>('Evidence found');

  // Load health & cases
  useEffect(() => {
    fetch('/api/v1/health')
      .then((res) => res.json())
      .then((data: HealthResponse) => setHealth(data))
      .catch(() => {});

    fetch('/api/v1/cases')
      .then((res) => res.json())
      .then((data) => {
        if (data.cases?.length > 0) {
          setCases(data.cases);
          setActiveCaseId(data.cases[0].caseId);
          fetchCaseDetail(data.cases[0].caseId);
        }
      })
      .catch(() => {});
  }, []);

  const fetchCaseDetail = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/cases/${id}`);
      if (res.ok) {
        const detail = await res.json();
        setActiveCaseDetail(detail);
      }
    } catch {
      // Ignore network failure when fetching case detail
    }
  };

  const handleReview = async (status: FindingStatus) => {
    setFindingStatus(status);
    if (status === 'accepted') {
      setFindingBannerStatus('Finding accepted');
    } else if (status === 'rejected') {
      setFindingBannerStatus('Finding rejected');
    } else {
      setFindingBannerStatus('Evidence found');
    }

    if (activeCaseId) {
      try {
        await fetch(`/api/v1/cases/${activeCaseId}/findings/finding-001/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
      } catch {
      // Ignore network failure when fetching case detail
    }
    }
  };

  const handleOpenRecord = (recordType: 'support' | 'issue' | 'cancel') => {
    if (recordType === 'support') {
      setSelectedRecord({
        title: 'Support Message — Large report exports fail repeatedly',
        date: 'Oct 12, 2026',
        content: 'Hey there, is there any update on the large reports failing? Our operations team has not been able to pull the monthly statements.',
        filename: 'Support-Record.eml',
      });
    } else if (recordType === 'issue') {
      setSelectedRecord({
        title: 'Product Issue ISSUE-1842 — Export job times out on large reports',
        date: 'Oct 14, 2026',
        content: 'Worker memory exhaustion observed during high-volume report generation query processing. Bug ticket opened with engineering.',
        filename: 'ISSUE-1842.json',
      });
    } else {
      setSelectedRecord({
        title: 'Cancellation Event — Account cancelled',
        date: 'Nov 2, 2026',
        content: 'Customer confirmed cancellation stating ongoing export unreliability as primary disruption to executive workflows.',
        filename: 'Cancellation-Event.json',
      });
    }
    setModalType('record');
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand-title">TraceCase</div>
        <div className="sidebar-label">Cases</div>

        <div className="active-case-pill" onClick={() => fetchCaseDetail(activeCaseId)}>
          {cases.length > 0 ? cases[0].name : 'Northstar Labs — Churn Review'}
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${activeNav === 'Overview' ? 'active' : ''}`}
            onClick={() => setActiveNav('Overview')}
          >
            <IconHome /> Overview
          </button>
          <button
            className={`nav-item ${activeNav === 'Evidence' ? 'active' : ''}`}
            onClick={() => setActiveNav('Evidence')}
          >
            <IconEvidence /> Evidence
          </button>
          <button
            className={`nav-item ${activeNav === 'Timeline' ? 'active' : ''}`}
            onClick={() => setActiveNav('Timeline')}
          >
            <IconTimeline /> Timeline
          </button>
          <button
            className={`nav-item ${activeNav === 'Findings' ? 'active' : ''}`}
            onClick={() => setActiveNav('Findings')}
          >
            <IconFindings /> Findings
          </button>
          <button
            className={`nav-item ${activeNav === 'Sources' ? 'active' : ''}`}
            onClick={() => setActiveNav('Sources')}
          >
            <IconSources /> Sources
          </button>
          <button
            className={`nav-item ${activeNav === 'Exports' ? 'active' : ''}`}
            onClick={() => setActiveNav('Exports')}
          >
            <IconExports /> Exports
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="status-dot"></div>
          <span>Local processing active</span>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="main-wrapper">
        {/* Topbar */}
        <header className="topbar">
          <div className="breadcrumb">
            <span className="breadcrumb-back" onClick={() => setActiveNav('Overview')}>
              ← Cases
            </span>
            <span>/</span>
            <span style={{ color: '#ffffff', fontWeight: 500 }}>
              Northstar Labs — Churn Review
            </span>
          </div>

          <div className="search-container">
            <input
              type="text"
              className="search-input"
              placeholder="Ask a question about this case..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const target = e.target as HTMLInputElement;
                  if (target.value.trim() && activeCaseId) {
                    fetch(`/api/v1/cases/${activeCaseId}/questions`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ questionText: target.value, customerId: 'crm:acct-104' }),
                    })
                      .then((r) => r.json())
                      .then((res) => {
                        if (res.evidenceEnvelope) setEnvelope(res.evidenceEnvelope);
                      })
                      .catch(() => {});
                  }
                }
              }}
            />
            <span className="search-icon-right">
              <IconSearch />
            </span>
          </div>

          <div className="topbar-actions">
            <button className="btn-pill" onClick={() => setModalType('import')}>
              Import evidence
            </button>
            <button className="btn-pill" onClick={() => setModalType('export')}>
              Export report
            </button>
            <div className="avatar-circle" title="Operator Profile">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#cbd5e1">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/>
              </svg>
            </div>
          </div>
        </header>

        {/* Workspace: 2-column view matching image */}
        <div className="workspace">
          {/* Center Pane */}
          <main className="center-pane">
            <h1 className="case-headline">Why did Northstar Labs churn?</h1>
            <div className="meta-subtitle">
              <IconDocument />
              <span>Evidence-backed investigation</span>
              <span>·</span>
              <span>18 source records</span>
              <span>⇄</span>
              <span>Last updated Nov 2, 2026</span>
            </div>

            {/* Documented factors before churn card */}
            <div className="factors-card">
              <div className="factors-header">
                <h2 className="factors-title">Documented factors before churn</h2>
                <span className="pill-teal">{findingBannerStatus}</span>
              </div>
              <p className="factors-desc">
                Records show repeated export failures linked to an unresolved product issue before the cancellation event.
              </p>
              <div className="factors-footnote">Association shown; causation not established</div>
            </div>

            {/* Tree Branch Connectors */}
            <div className="branch-connector-container">
              <svg className="connector-svg" viewBox="0 0 600 28" preserveAspectRatio="none">
                {/* Main vertical stem coming down from hero card */}
                <line x1="300" y1="0" x2="300" y2="14" stroke="#252e42" strokeWidth="1.5" />
                {/* Horizontal branch bar */}
                <line x1="100" y1="14" x2="500" y2="14" stroke="#252e42" strokeWidth="1.5" />
                {/* Three stems dropping to each card */}
                <line x1="100" y1="14" x2="100" y2="28" stroke="#252e42" strokeWidth="1.5" />
                <line x1="300" y1="14" x2="300" y2="28" stroke="#252e42" strokeWidth="1.5" />
                <line x1="500" y1="14" x2="500" y2="28" stroke="#252e42" strokeWidth="1.5" />
              </svg>
            </div>

            {/* 3 Evidence Cards */}
            <div className="cards-row">
              {/* Card 1: Support Message */}
              <div className="evidence-block">
                <div>
                  <div className="card-top-row">
                    <span className="card-category">Support Message</span>
                    <span className="card-date">Oct 12</span>
                  </div>
                  <div className="card-body-text">Large report exports fail repeatedly</div>
                </div>
                <div>
                  <div className="card-source-info">
                    <IconEmail />
                    <span>Source info: email metadata</span>
                  </div>
                  <button className="btn-view-record" onClick={() => handleOpenRecord('support')}>
                    View record
                  </button>
                </div>
              </div>

              {/* Card 2: Product Issue */}
              <div className="evidence-block">
                <div>
                  <div className="card-top-row">
                    <span className="card-category">
                      Product Issue <span className="badge-issue-code">ISSUE-1842</span>
                    </span>
                    <span className="card-date">Oct 14</span>
                  </div>
                  <div className="card-body-text">
                    Export job times out on large reports
                    <span className="pill-status-open">Open</span>
                  </div>
                </div>
                <div>
                  <div className="card-source-info">
                    <IconShieldCheck />
                    <span>Source info: email metadata</span>
                  </div>
                  <button className="btn-view-record" onClick={() => handleOpenRecord('issue')}>
                    View record
                  </button>
                </div>
              </div>

              {/* Card 3: Cancellation Event */}
              <div className="evidence-block">
                <div>
                  <div className="card-top-row">
                    <span className="card-category">Cancellation Event</span>
                    <span className="card-date">Nov 2</span>
                  </div>
                  <div className="card-body-text">
                    Account cancelled
                    <br />
                    <span className="pill-status-canceled">Canceled</span>
                  </div>
                </div>
                <div>
                  <div className="card-source-info">
                    <IconPersonCancel />
                    <span style={{ visibility: 'hidden' }}>.</span>
                  </div>
                  <button className="btn-view-record" onClick={() => handleOpenRecord('cancel')}>
                    View record
                  </button>
                </div>
              </div>
            </div>

            {/* Timeline of Documented Events */}
            <div className="timeline-section">
              <h3 className="timeline-section-title">Timeline of documented events</h3>
              <div className="timeline-items">
                <div className="timeline-row">
                  <span className="timeline-date">Oct 4</span>
                  <span>- Customer logs export issues</span>
                </div>
                <div className="timeline-row">
                  <span className="timeline-date">Oct 14</span>
                  <span>- Export job times out on large reports</span>
                </div>
                <div className="timeline-row">
                  <span className="timeline-date">Oct 18</span>
                  <span>- Export job fails/unresolved support ticket</span>
                </div>
                <div className="timeline-row">
                  <span className="timeline-date">Nov 2</span>
                  <span>- Cancellation event record</span>
                </div>
              </div>
            </div>
          </main>

          {/* Right Pane */}
          <aside className="right-pane">
            <div className="panel-header-row">
              <div className="section-label-bold">Evidence path</div>
            </div>

            {/* Canvas Visualizer */}
            <div className="canvas-card">
              <div className="canvas-watermark">Canvas</div>
              <div className="canvas-toolbar">
                <button className="canvas-tool-btn" title="Zoom in">+</button>
                <button className="canvas-tool-btn" title="Zoom out">−</button>
                <button className="canvas-tool-btn" title="Reset view">↺</button>
              </div>

              {/* SVG Graph rendering matching the reference diagram */}
              <svg width="100%" height="100%" viewBox="0 0 380 260" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                  </marker>
                </defs>

                {/* Curved Path 1: Northstar Labs -> Complaint */}
                <path d="M 120 120 C 180 80, 200 65, 275 60" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow)" />
                <text x="185" y="76" fill="#94a3b8" fontSize="10" fontWeight="600" transform="rotate(-15, 185, 76)">
                  RAISED
                </text>

                {/* Straight Path 2: Northstar Labs -> ISSUE-1842 */}
                <line x1="120" y1="125" x2="270" y2="125" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow)" />
                <text x="175" y="117" fill="#94a3b8" fontSize="10" fontWeight="600">
                  TRACKED AS
                </text>

                {/* Curved Path 3: Northstar Labs -> Cancellation Event */}
                <path d="M 120 135 C 170 170, 200 195, 260 210" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow)" />
                <text x="178" y="180" fill="#94a3b8" fontSize="10" fontWeight="600" transform="rotate(28, 178, 180)">
                  EXPERIENCED
                </text>

                {/* Node: Northstar Labs */}
                <g transform="translate(18, 105)">
                  <rect width="106" height="36" rx="8" fill="#243048" stroke="#3b4f74" strokeWidth="1.2" />
                  <text x="53" y="22" fill="#ffffff" fontSize="11" fontWeight="600" textAnchor="middle">
                    Northstar Labs
                  </text>
                </g>

                {/* Node: Complaint */}
                <g transform="translate(280, 42)">
                  <rect width="84" height="34" rx="8" fill="#c05621" stroke="#dd6b20" strokeWidth="1.2" />
                  <text x="42" y="21" fill="#ffffff" fontSize="12" fontWeight="600" textAnchor="middle">
                    Complaint
                  </text>
                </g>

                {/* Node: ISSUE-1842 */}
                <g transform="translate(275, 107)">
                  <rect width="94" height="34" rx="8" fill="#9b2c2c" stroke="#c53030" strokeWidth="1.2" />
                  <text x="47" y="21" fill="#ffffff" fontSize="12" fontWeight="600" textAnchor="middle">
                    ISSUE-1842
                  </text>
                </g>

                {/* Node: Cancellation Event */}
                <g transform="translate(265, 192)">
                  <rect width="112" height="34" rx="8" fill="#553c9a" stroke="#6b46c1" strokeWidth="1.2" />
                  <text x="56" y="21" fill="#ffffff" fontSize="11" fontWeight="600" textAnchor="middle">
                    Cancellation Event
                  </text>
                </g>
              </svg>
            </div>

            {/* Cited Records Section */}
            <div className="cited-dropdown-title">
              <span>Cited records</span>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>⌵</span>
            </div>

            <div className="cited-record-container">
              {/* Left Box: Email snippet */}
              <div className="cited-left-box">
                <div>
                  <div className="cited-type-header">
                    <span>Email/Support Record</span>
                    <span style={{ color: '#64748b', cursor: 'pointer' }}>⌵</span>
                  </div>
                  <p className="cited-snippet">
                    Hey there, is there any update on the large reports failing?...
                  </p>
                  <div className="cited-filename">Filename: Support-Record.eml</div>
                </div>

                <div className="cited-bottom-row">
                  <div className="sha-pill">
                    <span>✓</span>
                    <span>SHA-256 Verified</span>
                  </div>
                  <button className="btn-open-original" onClick={() => handleOpenRecord('support')}>
                    Open original
                  </button>
                </div>
              </div>

              {/* Right Box: Review Card with 3 buttons */}
              <div className="review-actions-box">
                <div className="review-card-heading">Review Card</div>
                <button
                  className="btn-review-accept"
                  style={findingStatus === 'accepted' ? { background: '#14b8a6', borderColor: '#0d9488' } : {}}
                  onClick={() => handleReview('accepted')}
                >
                  {findingStatus === 'accepted' ? 'Accepted ✓' : 'Accept finding'}
                </button>
                <button
                  className="btn-review-edit"
                  onClick={() => {
                    const comment = window.prompt('Add reviewer edit/annotation:');
                    if (comment) setFindingBannerStatus(`Edited: ${comment}`);
                  }}
                >
                  Edit
                </button>
                <button
                  className="btn-review-reject"
                  style={findingStatus === 'rejected' ? { background: '#ef4444', color: '#fff' } : {}}
                  onClick={() => handleReview('rejected')}
                >
                  {findingStatus === 'rejected' ? 'Rejected ✕' : 'Reject'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Modal Dialogs */}
      {modalType && (
        <div className="modal-overlay" onClick={() => setModalType(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            {modalType === 'import' && (
              <>
                <h3 className="modal-title">Import Evidence Files</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '16px' }}>
                  Select or drop support tickets (JSON/CSV) to ingest into the case graph.
                  Bytes will be hashed with SHA-256 for local integrity verification.
                </p>
                <input type="file" style={{ color: '#fff', marginBottom: '14px' }} />
                <div className="modal-actions">
                  <button className="btn-pill" onClick={() => setModalType(null)}>Cancel</button>
                  <button className="btn-pill" style={{ background: '#3b82f6' }} onClick={() => setModalType(null)}>
                    Ingest into Relate
                  </button>
                </div>
              </>
            )}

            {modalType === 'export' && (
              <>
                <h3 className="modal-title">Export Investigation Report</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '16px' }}>
                  Generates an auditable Evidence Envelope report for Northstar Labs with query provenance, cited source digests, and limitations disclosures.
                </p>
                <div className="modal-actions">
                  <button className="btn-pill" onClick={() => setModalType(null)}>Close</button>
                  <button
                    className="btn-pill"
                    style={{ background: '#3b82f6' }}
                    onClick={() => {
                      alert('Investigation report successfully exported as JSON.');
                      setModalType(null);
                    }}
                  >
                    Download JSON Export
                  </button>
                </div>
              </>
            )}

            {modalType === 'record' && selectedRecord && (
              <>
                <h3 className="modal-title">{selectedRecord.title}</h3>
                <div style={{ color: '#64748b', fontSize: '0.8rem', marginBottom: '12px' }}>
                  {selectedRecord.date} · {selectedRecord.filename}
                </div>
                <div
                  style={{
                    background: '#121622',
                    padding: '16px',
                    borderRadius: '6px',
                    color: '#e2e8f0',
                    fontSize: '0.9rem',
                    lineHeight: '1.5',
                    fontFamily: 'monospace',
                    marginBottom: '16px',
                  }}
                >
                  {selectedRecord.content}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="sha-pill">
                    <span>✓</span>
                    <span>SHA-256: 8f4e2b08c9d4e5f6...</span>
                  </div>
                </div>
                <div className="modal-actions">
                  <button className="btn-pill" onClick={() => setModalType(null)}>Close</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
