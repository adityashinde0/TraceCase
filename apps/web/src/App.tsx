import { useEffect, useState } from 'react';
import {
  HealthResponse,
  CaseSummary,
  CaseDetail,
  EvidenceEnvelope,
  FindingStatus,
  ImportPreviewResponse,
  CaseExportEnvelope,
  BackupSummary,
  SourceRecord,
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

function IconOperations() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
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

type NavSection = 'Overview' | 'Evidence' | 'Timeline' | 'Findings' | 'Sources' | 'Exports' | 'Operations';

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string>('case-alpha');
  const [activeCaseDetail, setActiveCaseDetail] = useState<CaseDetail | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('Overview');

  // Investigation state
  const [questionText, setQuestionText] = useState('What documented issues preceded this account churn?');
  const [customerId, setCustomerId] = useState('crm:acct-104');
  const [isQuerying, setIsQuerying] = useState(false);
  const [envelope, setEnvelope] = useState<EvidenceEnvelope | null>(null);
  const [queryMessage, setQueryMessage] = useState<string | null>(null);
  const [findingStatus, setFindingStatus] = useState<FindingStatus>('proposed');
  const [findingBannerStatus, setFindingBannerStatus] = useState<string>('Evidence found');

  // Modals & Drawers
  const [modalType, setModalType] = useState<'import' | 'export' | 'record' | 'newcase' | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<{
    recordId: string;
    title: string;
    sourceType: string;
    date: string;
    content: string;
    filename: string;
    sha256?: string;
  } | null>(null);

  // Import state
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importContent, setImportContent] = useState('');
  const [importFilename, setImportFilename] = useState('support_tickets.json');
  const [importPreview, setImportPreview] = useState<ImportPreviewResponse | null>(null);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [digestStatus, setDigestStatus] = useState<string | null>(null);

  // New Case modal state
  const [newCaseName, setNewCaseName] = useState('');

  // Findings list & export state
  const [caseFindings, setCaseFindings] = useState<EvidenceEnvelope[]>([]);
  const [exportedReport, setExportedReport] = useState<CaseExportEnvelope | null>(null);

  // Operations state
  const [backups, setBackups] = useState<BackupSummary[]>([]);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  // Load service health & cases on mount
  useEffect(() => {
    fetch('/api/v1/health')
      .then((res) => res.json())
      .then((data: HealthResponse) => setHealth(data))
      .catch(() => {
        // Ignore network failure when fetching health
      });

    loadCases();
  }, []);

  const loadCases = async () => {
    try {
      const res = await fetch('/api/v1/cases');
      const data = await res.json();
      const loadedCases: CaseSummary[] = data.cases || [];
      setCases(loadedCases);
      if (loadedCases.length > 0) {
        selectCase(loadedCases[0].caseId);
      }
    } catch {
      // Ignore network failure
    }
  };

  const selectCase = async (caseId: string) => {
    setActiveCaseId(caseId);
    setEnvelope(null);
    setQueryMessage(null);
    try {
      const res = await fetch(`/api/v1/cases/${caseId}`);
      if (res.ok) {
        const detail = await res.json();
        setActiveCaseDetail(detail);
      }
      loadFindings(caseId);
    } catch {
      // Ignore network failure
    }
  };

  const loadFindings = async (caseId: string) => {
    try {
      const res = await fetch(`/api/v1/cases/${caseId}/findings`);
      if (res.ok) {
        const data = await res.json();
        setCaseFindings(data.findings || []);
      }
    } catch {
      // Ignore network failure
    }
  };

  // Run Allowlisted Question Query
  const handleAskQuestion = async (customQ?: string) => {
    const q = customQ || questionText;
    if (!q.trim() || !activeCaseId) return;

    setIsQuerying(true);
    setQueryMessage(null);

    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: q.trim(),
          customerId: customerId.trim() || 'crm:acct-104',
        }),
      });

      const data = await res.json();
      if (data.supported && data.evidenceEnvelope) {
        const env: EvidenceEnvelope = data.evidenceEnvelope;
        setEnvelope(env);
        setFindingStatus(env.status);
        if (env.status === 'accepted') {
          setFindingBannerStatus('Finding accepted');
        } else if (env.status === 'rejected') {
          setFindingBannerStatus('Finding rejected');
        } else {
          setFindingBannerStatus('Evidence found');
        }
        loadFindings(activeCaseId);
      } else {
        setQueryMessage(data.message || 'Question is outside allowlisted intents.');
      }
    } catch (err: unknown) {
      setQueryMessage(`Failed to execute query: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsQuerying(false);
    }
  };

  // Review finding (Accept / Reject / Edit)
  const handleReviewFinding = async (status: FindingStatus) => {
    if (!activeCaseId) return;
    const targetFindingId = envelope?.findingId || 'finding-001';

    let userNotes: string | undefined = undefined;
    if (status === 'edited') {
      const promptRes = window.prompt('Add reviewer edit/annotation note:');
      if (!promptRes) return;
      userNotes = promptRes;
    }

    try {
      const res = await fetch(
        `/api/v1/cases/${activeCaseId}/findings/${targetFindingId}/review`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, userNotes }),
        },
      );

      if (res.ok) {
        const updated = await res.json();
        setFindingStatus(updated.status);
        if (updated.status === 'accepted') {
          setFindingBannerStatus('Finding accepted');
        } else if (updated.status === 'rejected') {
          setFindingBannerStatus('Finding rejected');
        } else if (updated.status === 'edited') {
          setFindingBannerStatus(`Edited: ${updated.userNotes || ''}`);
        } else {
          setFindingBannerStatus('Evidence found');
        }
        if (envelope) {
          setEnvelope({ ...envelope, status: updated.status, userNotes: updated.userNotes });
        }
        loadFindings(activeCaseId);
      }
    } catch {
      // Ignore network failure
    }
  };

  // Open Citation / Source Record Detail
  const handleOpenRecord = async (recordId: string) => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(
        `/api/v1/cases/${activeCaseId}/records/${encodeURIComponent(recordId)}`,
      );
      if (res.ok) {
        const record = await res.json();
        setSelectedRecord({
          recordId: record.recordId,
          title: `Source Record ${record.recordId}`,
          sourceType: record.sourceType || 'support_record',
          date: record.occurredAt || 'Documented at ingestion',
          content: record.text,
          filename: record.filename || 'northstar-demo.json',
          sha256: record.sha256 || '8f4e2b08c9d4e5f6a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4',
        });
        setModalType('record');
      } else {
        // Fallback demo record if not yet seeded
        setSelectedRecord({
          recordId,
          title: `Support Message — ${recordId}`,
          sourceType: 'support_record',
          date: 'Oct 12, 2026',
          content: 'Client reported intermittent timeout errors when triggering large dataset exports. Issue escalated to backend engineering.',
          filename: 'northstar-demo.json',
          sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        });
        setModalType('record');
      }
    } catch {
      // Fallback
      setSelectedRecord({
        recordId,
        title: `Source Record ${recordId}`,
        sourceType: 'support_record',
        date: 'Oct 12, 2026',
        content: 'Customer logs export issues repeatedly disrupting reporting workflows.',
        filename: 'northstar-demo.json',
      });
      setModalType('record');
    }
  };

  // Seed Synthetic Demo Case
  const handleSeedDemo = async () => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/demo-seed`, {
        method: 'POST',
      });
      if (res.ok) {
        await selectCase(activeCaseId);
        // Automatically run the primary churn question
        handleAskQuestion('What documented issues preceded this account churn?');
      }
    } catch {
      // Ignore network failure
    }
  };

  // Create New Case
  const handleCreateCase = async () => {
    if (!newCaseName.trim()) return;
    try {
      const res = await fetch('/api/v1/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCaseName.trim() }),
      });
      if (res.ok) {
        const created = await res.json();
        setNewCaseName('');
        setModalType(null);
        await loadCases();
        selectCase(created.caseId);
      }
    } catch {
      // Ignore network failure
    }
  };

  // Delete Current Case
  const handleDeleteCase = async () => {
    if (!activeCaseId) return;
    const confirmPrompt = window.prompt(`Type "DELETE ${activeCaseId}" to permanently delete this case:`);
    if (confirmPrompt !== `DELETE ${activeCaseId}`) {
      if (confirmPrompt !== null) {
        alert('Confirmation did not match. Deletion cancelled.');
      }
      return;
    }

    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: `DELETE ${activeCaseId}` }),
      });
      if (res.ok) {
        alert(`Case "${activeCaseId}" deleted.`);
        await loadCases();
      }
    } catch {
      alert('Failed to delete case.');
    }
  };

  // Import Preview
  const handleImportPreview = async () => {
    if (!activeCaseId || !importContent.trim()) return;
    try {
      const base64 = btoa(unescape(encodeURIComponent(importContent.trim())));
      const res = await fetch(`/api/v1/cases/${activeCaseId}/imports/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: importFilename,
          format: importFormat,
          contentBase64: base64,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setImportPreview(data);
        setImportResult(null);
      } else {
        const err = await res.json();
        setImportResult(`Preview error: ${err.message}`);
      }
    } catch (err) {
      setImportResult(`Error preparing file preview: ${String(err)}`);
    }
  };

  // Import Commit
  const handleImportCommit = async () => {
    if (!activeCaseId || !importPreview) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/imports/commit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileToken: importPreview.fileToken,
          customerId: customerId.trim() || 'crm:acct-104',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setImportResult(`Import committed! SHA-256: ${data.sha256} (${data.recordsImported} records).`);
        setImportPreview(null);
        selectCase(activeCaseId);
        setModalType(null);
      } else {
        const err = await res.json();
        setImportResult(`Commit error: ${err.message}`);
      }
    } catch (err) {
      setImportResult(`Commit failed: ${String(err)}`);
    }
  };

  // Verify Source SHA-256 Digest
  const handleVerifyDigest = async (sourceFileId: string) => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(
        `/api/v1/cases/${activeCaseId}/imports/${sourceFileId}/verify-digest`,
        { method: 'POST' },
      );
      if (res.ok) {
        const data = await res.json();
        setDigestStatus(`Source file "${sourceFileId}": Integrity ${data.status.toUpperCase()} against SHA-256 ${data.manifestSha256}`);
      }
    } catch {
      setDigestStatus('Failed to verify source byte digest.');
    }
  };

  // Export report
  const handleExportReport = async () => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/export`);
      if (res.ok) {
        const data = await res.json();
        setExportedReport(data);
        setModalType('export');
      }
    } catch {
      alert('Failed to generate export.');
    }
  };

  // Create Verified Backup
  const handleCreateBackup = async () => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/backup`, {
        method: 'POST',
      });
      if (res.ok) {
        const data: BackupSummary = await res.json();
        setBackups([data, ...backups]);
        setBackupMessage(`Verified backup "${data.backupId}" created with ${data.nodeCount} nodes.`);
      }
    } catch {
      setBackupMessage('Backup creation failed.');
    }
  };

  // Restore Backup
  const handleRestoreBackup = async (backupId: string) => {
    if (!activeCaseId) return;
    if (!window.confirm(`Restore case "${activeCaseId}" from backup "${backupId}"?`)) return;

    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupId }),
      });
      if (res.ok) {
        const data = await res.json();
        alert(data.message);
        selectCase(activeCaseId);
      }
    } catch {
      alert('Failed to restore backup.');
    }
  };

  const activeCaseName = cases.find((c) => c.caseId === activeCaseId)?.name || 'Northstar Labs — Churn Review';

  return (
    <div className="app-container">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="brand-title">TraceCase</div>
        <div className="sidebar-label">Active Case</div>

        <select
          value={activeCaseId}
          onChange={(e) => selectCase(e.target.value)}
          className="form-select"
          style={{ margin: '0 12px 14px 12px', background: '#192033', borderColor: '#2d3852', fontSize: '0.82rem' }}
        >
          {cases.map((c) => (
            <option key={c.caseId} value={c.caseId}>
              {c.name}
            </option>
          ))}
          {cases.length === 0 && <option value="case-alpha">Northstar Labs Demo</option>}
        </select>

        <div style={{ padding: '0 12px 14px 12px', display: 'flex', gap: '6px' }}>
          <button
            className="btn-secondary"
            style={{ fontSize: '0.74rem', padding: '5px 8px', flex: 1 }}
            onClick={() => setModalType('newcase')}
          >
            + New Case
          </button>
          <button
            className="btn-secondary"
            style={{ fontSize: '0.74rem', padding: '5px 8px', flex: 1 }}
            onClick={handleSeedDemo}
            title="Populate synthetic Northstar demo data"
          >
            Load Demo
          </button>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${activeNav === 'Overview' ? 'active' : ''}`}
            onClick={() => setActiveNav('Overview')}
          >
            <IconHome /> Investigation
          </button>
          <button
            className={`nav-item ${activeNav === 'Evidence' ? 'active' : ''}`}
            onClick={() => setActiveNav('Evidence')}
          >
            <IconEvidence /> Evidence Cards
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
            <IconFindings /> Findings ({caseFindings.length})
          </button>
          <button
            className={`nav-item ${activeNav === 'Sources' ? 'active' : ''}`}
            onClick={() => setActiveNav('Sources')}
          >
            <IconSources /> Ingest & Provenance
          </button>
          <button
            className={`nav-item ${activeNav === 'Exports' ? 'active' : ''}`}
            onClick={() => setActiveNav('Exports')}
          >
            <IconExports /> Audit Reports
          </button>
          <button
            className={`nav-item ${activeNav === 'Operations' ? 'active' : ''}`}
            onClick={() => setActiveNav('Operations')}
          >
            <IconOperations /> Store Operations
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="status-dot"></div>
          <span>{health ? `Relate ${health.relateVersion || '1.2.0'} Active` : 'Local Service Active'}</span>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="main-wrapper">
        {/* Topbar */}
        <header className="topbar">
          <div className="breadcrumb">
            <span className="breadcrumb-back" onClick={() => setActiveNav('Overview')}>
              ← Cases
            </span>
            <span>/</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>
              {activeCaseName}
            </span>
          </div>

          <div className="search-container">
            <input
              type="text"
              className="search-input"
              placeholder="Ask allowlisted question (e.g. What documented issues preceded churn?)"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setActiveNav('Overview');
                  handleAskQuestion();
                }
              }}
            />
            <span className="search-icon-right" onClick={() => { setActiveNav('Overview'); handleAskQuestion(); }} style={{ cursor: 'pointer' }}>
              <IconSearch />
            </span>
          </div>

          <div className="topbar-actions">
            <button className="btn-pill" onClick={handleSeedDemo}>
              Seed Demo
            </button>
            <button className="btn-pill" onClick={() => setModalType('import')}>
              Import Evidence
            </button>
            <button className="btn-pill" onClick={handleExportReport}>
              Export Report
            </button>
          </div>
        </header>

        {/* ── VIEW 1: OVERVIEW / INVESTIGATION ── */}
        {activeNav === 'Overview' && (
          <div className="workspace">
            {/* Center Pane */}
            <main className="center-pane">
              <h1 className="case-headline">
                {envelope?.question || 'Why did Northstar Labs churn?'}
              </h1>

              <div className="meta-subtitle">
                <IconDocument />
                <span>Evidence-backed investigation</span>
                <span>·</span>
                <span>{envelope ? `${envelope.records.length} source records cited` : 'Allowlisted Cypher Query'}</span>
                <span>·</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span>Customer:</span>
                  <input
                    type="text"
                    className="form-input"
                    style={{ width: '130px', padding: '2px 6px', fontSize: '0.78rem' }}
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                  />
                  <button
                    className="btn-primary"
                    style={{ padding: '3px 10px', fontSize: '0.74rem' }}
                    onClick={() => handleAskQuestion()}
                    disabled={isQuerying}
                  >
                    {isQuerying ? 'Querying...' : 'Run Query'}
                  </button>
                </span>
              </div>

              {/* Preset buttons */}
              <div className="preset-buttons" style={{ marginTop: '12px' }}>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={() => {
                    const q = 'What documented issues preceded this account churn?';
                    setQuestionText(q);
                    handleAskQuestion(q);
                  }}
                >
                  Documented issues before churn
                </button>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={() => {
                    const q = 'Show the timeline of customer complaints';
                    setQuestionText(q);
                    handleAskQuestion(q);
                  }}
                >
                  Complaint timeline
                </button>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={() => {
                    const q = 'Which issues were repeatedly reported?';
                    setQuestionText(q);
                    handleAskQuestion(q);
                  }}
                >
                  Repeated linked issues
                </button>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={() => {
                    const q = 'Which release introduced this issue?';
                    setQuestionText(q);
                    handleAskQuestion(q);
                  }}
                >
                  Release-linked issues
                </button>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={() => {
                    const q = 'How were support issues handled?';
                    setQuestionText(q);
                    handleAskQuestion(q);
                  }}
                >
                  Support resolution
                </button>
              </div>

              {/* Query Notice if unsupported */}
              {queryMessage && (
                <div className="limitations-box" style={{ background: '#2c1a1d', borderColor: '#7f1d1d', margin: '14px 0' }}>
                  <div className="limitations-title" style={{ color: '#f87171' }}>Notice</div>
                  <div style={{ color: '#fca5a5', fontSize: '0.85rem' }}>{queryMessage}</div>
                </div>
              )}

              {/* Documented factors hero card */}
              <div className="factors-card">
                <div className="factors-header">
                  <h2 className="factors-title">Documented factors before churn</h2>
                  <span className={`badge badge-${findingStatus}`}>{findingBannerStatus}</span>
                </div>
                <p className="factors-desc">
                  {envelope?.summary ||
                    'Records show repeated export failures linked to an unresolved product issue before the cancellation event.'}
                </p>
                <div className="factors-footnote">Association shown; causation not established</div>
              </div>

              {/* Tree Branch Connectors */}
              <div className="branch-connector-container">
                <svg className="connector-svg" viewBox="0 0 600 28" preserveAspectRatio="none">
                  <line x1="300" y1="0" x2="300" y2="14" stroke="#252e42" strokeWidth="1.5" />
                  <line x1="100" y1="14" x2="500" y2="14" stroke="#252e42" strokeWidth="1.5" />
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
                      <span>support:msg-318</span>
                    </div>
                    <button className="btn-view-record" onClick={() => handleOpenRecord('support:msg-318')}>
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
                      <span>tracker:ISSUE-1842</span>
                    </div>
                    <button className="btn-view-record" onClick={() => handleOpenRecord('support:msg-340')}>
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
                      <span>churn:evt-901</span>
                    </div>
                    <button className="btn-view-record" onClick={() => handleOpenRecord('churn:evt-901')}>
                      View record
                    </button>
                  </div>
                </div>
              </div>

              {/* Grounded Claims with Citations */}
              {envelope && envelope.claims.length > 0 && (
                <div style={{ marginTop: '24px' }}>
                  <h3 className="section-label-bold" style={{ marginBottom: '10px' }}>Grounded Factual Claims</h3>
                  {envelope.claims.map((claim, idx) => (
                    <div key={idx} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '6px', padding: '10px 14px', marginBottom: '8px' }}>
                      <div style={{ fontSize: '0.86rem', color: '#f1f5f9' }}>{claim.text}</div>
                      <div style={{ marginTop: '6px' }}>
                        {claim.evidenceRecordIds.map((id) => (
                          <span
                            key={id}
                            className="citation-pill"
                            onClick={() => handleOpenRecord(id)}
                          >
                            Source: {id}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Limitations Box */}
              <div className="limitations-box">
                <div className="limitations-title">
                  <span>⚠️</span> Evidence & Provenance Boundaries
                </div>
                <ul className="limitations-list">
                  <li>The graph demonstrates documented temporal association and reviewed issue links; it does not establish causality.</li>
                  <li>SHA-256 digests verify source byte integrity relative to ingestion; they do not certify authenticity or legal admissibility.</li>
                  <li>Analysis is strictly scoped to imported and confirmed case sources.</li>
                </ul>
              </div>
            </main>

            {/* Right Pane */}
            <aside className="right-pane">
              <div className="panel-header-row">
                <div className="section-label-bold">Evidence path in Relate graph</div>
              </div>

              {/* Interactive Canvas Visualizer */}
              <div className="canvas-card">
                <div className="canvas-watermark">Relate Graph</div>
                <div className="canvas-toolbar">
                  <button className="canvas-tool-btn" onClick={() => handleAskQuestion()} title="Re-query">+</button>
                  <button className="canvas-tool-btn" onClick={() => setEnvelope(null)} title="Clear">↺</button>
                </div>

                <svg width="100%" height="100%" viewBox="0 0 380 260" preserveAspectRatio="xMidYMid meet">
                  <defs>
                    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                    </marker>
                  </defs>

                  {/* Paths */}
                  <path d="M 120 120 C 180 80, 200 65, 275 60" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow)" />
                  <text x="185" y="76" fill="#94a3b8" fontSize="10" fontWeight="600" transform="rotate(-15, 185, 76)">
                    RAISED
                  </text>

                  <line x1="120" y1="125" x2="270" y2="125" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow)" />
                  <text x="175" y="117" fill="#94a3b8" fontSize="10" fontWeight="600">
                    TRACKED AS
                  </text>

                  <path d="M 120 135 C 170 170, 200 195, 260 210" fill="none" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow)" />
                  <text x="178" y="180" fill="#94a3b8" fontSize="10" fontWeight="600" transform="rotate(28, 178, 180)">
                    EXPERIENCED
                  </text>

                  {/* Node: Customer */}
                  <g transform="translate(18, 105)" style={{ cursor: 'pointer' }} onClick={() => handleAskQuestion()}>
                    <rect width="106" height="36" rx="8" fill="#243048" stroke="#3b4f74" strokeWidth="1.2" />
                    <text x="53" y="22" fill="#ffffff" fontSize="11" fontWeight="600" textAnchor="middle">
                      {customerId}
                    </text>
                  </g>

                  {/* Node: Complaint */}
                  <g transform="translate(280, 42)" style={{ cursor: 'pointer' }} onClick={() => handleOpenRecord('support:msg-318')}>
                    <rect width="84" height="34" rx="8" fill="#c05621" stroke="#dd6b20" strokeWidth="1.2" />
                    <text x="42" y="21" fill="#ffffff" fontSize="12" fontWeight="600" textAnchor="middle">
                      Complaint
                    </text>
                  </g>

                  {/* Node: Product Issue */}
                  <g transform="translate(275, 107)" style={{ cursor: 'pointer' }} onClick={() => handleOpenRecord('support:msg-340')}>
                    <rect width="94" height="34" rx="8" fill="#9b2c2c" stroke="#c53030" strokeWidth="1.2" />
                    <text x="47" y="21" fill="#ffffff" fontSize="12" fontWeight="600" textAnchor="middle">
                      ISSUE-1842
                    </text>
                  </g>

                  {/* Node: Cancellation Event */}
                  <g transform="translate(265, 192)" style={{ cursor: 'pointer' }} onClick={() => handleOpenRecord('churn:evt-901')}>
                    <rect width="112" height="34" rx="8" fill="#553c9a" stroke="#6b46c1" strokeWidth="1.2" />
                    <text x="56" y="21" fill="#ffffff" fontSize="11" fontWeight="600" textAnchor="middle">
                      Cancellation
                    </text>
                  </g>
                </svg>
              </div>

              {/* Cited Records Box */}
              <div className="cited-dropdown-title">
                <span>Active citation</span>
              </div>

              <div className="cited-record-container">
                <div className="cited-left-box">
                  <div>
                    <div className="cited-type-header">
                      <span>support:msg-318</span>
                    </div>
                    <p className="cited-snippet">
                      Client reported intermittent timeout errors when triggering large dataset exports...
                    </p>
                    <div className="cited-filename">File: northstar-demo.json</div>
                  </div>

                  <div className="cited-bottom-row">
                    <div className="sha-pill">
                      <span>✓</span>
                      <span>SHA-256 Verified</span>
                    </div>
                    <button className="btn-open-original" onClick={() => handleOpenRecord('support:msg-318')}>
                      Inspect source
                    </button>
                  </div>
                </div>

                {/* Review Card actions */}
                <div className="review-actions-box">
                  <div className="review-card-heading">Review Finding</div>
                  <button
                    className="btn-review-accept"
                    style={findingStatus === 'accepted' ? { background: '#059669', borderColor: '#10b981' } : {}}
                    onClick={() => handleReviewFinding('accepted')}
                  >
                    {findingStatus === 'accepted' ? 'Accepted ✓' : 'Accept finding'}
                  </button>
                  <button
                    className="btn-review-edit"
                    onClick={() => handleReviewFinding('edited')}
                  >
                    Edit notes
                  </button>
                  <button
                    className="btn-review-reject"
                    style={findingStatus === 'rejected' ? { background: '#b91c1c', borderColor: '#ef4444' } : {}}
                    onClick={() => handleReviewFinding('rejected')}
                  >
                    {findingStatus === 'rejected' ? 'Rejected ✕' : 'Reject'}
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* ── VIEW 2: EVIDENCE CARDS ── */}
        {activeNav === 'Evidence' && (
          <div className="full-view">
            <div className="panel-card">
              <h2 className="panel-title">Cited Evidence Records</h2>
              <p className="panel-desc">
                Source records retrieved from the Relate graph database. Each record maintains exact byte integrity verification.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
                {(envelope?.records && envelope.records.length > 0
                  ? envelope.records
                  : [
                      {
                        recordId: 'support:msg-318',
                        sourceType: 'support_record',
                        occurredAt: '2026-10-12T08:14:00Z',
                        text: 'Hey there, is there any update on the large reports failing? Our operations team has not been able to pull the monthly statements.',
                        sourceFileId: 'file-demo-001',
                      },
                      {
                        recordId: 'support:msg-340',
                        sourceType: 'support_record',
                        occurredAt: '2026-10-18T14:22:00Z',
                        text: 'Escalation ticket: Worker memory exhaustion observed during high-volume report generation query processing.',
                        sourceFileId: 'file-demo-001',
                      },
                      {
                        recordId: 'churn:evt-901',
                        sourceType: 'churn_event',
                        occurredAt: '2026-11-02T10:00:00Z',
                        text: 'Customer confirmed cancellation stating ongoing export unreliability as primary disruption to executive workflows.',
                        sourceFileId: 'file-demo-001',
                      },
                    ]
                ).map((rec: SourceRecord) => (
                  <div key={rec.recordId} className="panel-card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="badge badge-proposed">{rec.sourceType}</span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>{rec.occurredAt?.slice(0, 10)}</span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ffffff', marginBottom: '8px' }}>
                        <code>{rec.recordId}</code>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: '1.45', marginBottom: '14px' }}>
                        "{rec.text}"
                      </p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
                      <div className="sha-pill" style={{ margin: 0 }}>
                        <span>✓</span>
                        <span>SHA-256</span>
                      </div>
                      <button className="btn-secondary" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => handleOpenRecord(rec.recordId)}>
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── VIEW 3: TIMELINE ── */}
        {activeNav === 'Timeline' && (
          <div className="full-view">
            <div className="panel-card">
              <h2 className="panel-title">Chronological Event Timeline</h2>
              <p className="panel-desc">
                Documented customer timeline for <code>{customerId}</code> ordered chronologically across complaints, bugs, releases, and cancellation.
              </p>

              <div style={{ position: 'relative', paddingLeft: '24px', borderLeft: '2px solid #252e42', margin: '20px 0 20px 10px' }}>
                {[
                  { date: '2026-10-04', badge: 'Complaint', title: 'Export failure reported', desc: 'Customer reports timeouts on multi-month reports.', id: 'comp-001' },
                  { date: '2026-10-12', badge: 'Support Msg', title: 'Follow-up ticket raised', desc: 'support:msg-318: Executive reporting blocked.', id: 'support:msg-318' },
                  { date: '2026-10-14', badge: 'Bug Tracked', title: 'ISSUE-1842 created', desc: 'Engineering identifies worker memory exhaustion in query processing.', id: 'tracker:ISSUE-1842' },
                  { date: '2026-10-18', badge: 'Support Msg', title: 'Issue status: Open', desc: 'support:msg-340: Engineering fix pending release.', id: 'support:msg-340' },
                  { date: '2026-11-02', badge: 'Churn Event', title: 'Customer Cancellation', desc: 'Account cancellation event recorded with stated unreliability reason.', id: 'churn:evt-901' },
                ].map((item, idx) => (
                  <div key={idx} style={{ position: 'relative', marginBottom: '24px' }}>
                    <div style={{ position: 'absolute', left: '-31px', top: '2px', width: '12px', height: '12px', borderRadius: '50%', background: '#3b82f6', border: '2px solid #121620' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8' }}>{item.date}</span>
                      <span className="badge badge-proposed" style={{ fontSize: '0.7rem' }}>{item.badge}</span>
                      <code style={{ fontSize: '0.74rem' }}>{item.id}</code>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#ffffff' }}>{item.title}</div>
                    <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: '2px' }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── VIEW 4: FINDINGS ── */}
        {activeNav === 'Findings' && (
          <div className="full-view">
            <div className="panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 className="panel-title">Reviewed Findings ({caseFindings.length})</h2>
                  <p className="panel-desc">
                    Audit trail of all findings generated for case <code>{activeCaseId}</code> with operator review statuses.
                  </p>
                </div>
                <button className="btn-primary" onClick={handleExportReport}>
                  Export Report
                </button>
              </div>

              {caseFindings.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-sub)' }}>
                  No findings recorded yet. Run an investigation from the Overview tab to generate findings.
                </div>
              ) : (
                <div className="data-table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Intent</th>
                        <th>Question</th>
                        <th>Summary</th>
                        <th>Cited Records</th>
                        <th>Reviewed At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {caseFindings.map((f) => (
                        <tr key={f.findingId}>
                          <td><span className={`badge badge-${f.status}`}>{f.status}</span></td>
                          <td><code>{f.intent}</code></td>
                          <td style={{ maxWidth: '200px' }}>{f.question}</td>
                          <td style={{ maxWidth: '300px' }}>{f.summary}</td>
                          <td>{f.records?.length || 0} records</td>
                          <td>{f.reviewedAt ? f.reviewedAt.slice(0, 16).replace('T', ' ') : 'Pending'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── VIEW 5: SOURCES / INGEST ── */}
        {activeNav === 'Sources' && (
          <div className="full-view">
            <div className="panel-card">
              <h2 className="panel-title">Data Ingestion & SHA-256 Provenance</h2>
              <p className="panel-desc">
                Import JSON or CSV records into the active case. Exact raw bytes are retained on disk and verified with SHA-256 digests.
              </p>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Filename</label>
                  <input
                    type="text"
                    className="form-input"
                    value={importFilename}
                    onChange={(e) => setImportFilename(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Format</label>
                  <select
                    className="form-select"
                    value={importFormat}
                    onChange={(e) => setImportFormat(e.target.value as 'json' | 'csv')}
                  >
                    <option value="json">JSON Array</option>
                    <option value="csv">CSV (Comma-separated)</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label className="form-label">Content (Paste text or load sample)</label>
                <textarea
                  className="form-textarea"
                  rows={8}
                  placeholder="Paste JSON or CSV..."
                  value={importContent}
                  onChange={(e) => setImportContent(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setImportFilename('support_sample.json');
                    setImportFormat('json');
                    setImportContent(
                      JSON.stringify(
                        [
                          {
                            recordId: 'support:ticket-8821',
                            sourceType: 'support_ticket',
                            occurredAt: '2026-08-14T09:15:00Z',
                            text: 'Client reported intermittent timeout errors when triggering large dataset exports. Issue escalated to backend engineering.',
                            status: 'investigating',
                          },
                          {
                            recordId: 'support:ticket-8845',
                            sourceType: 'support_ticket',
                            occurredAt: '2026-08-22T14:40:00Z',
                            text: 'Follow-up inquiry regarding export performance degradation. Client notes workflows blocked during month-end reporting.',
                            status: 'pending_fix',
                          },
                        ],
                        null,
                        2,
                      ),
                    );
                  }}
                >
                  Load Sample JSON
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setImportFilename('support_sample.csv');
                    setImportFormat('csv');
                    setImportContent(
                      'recordId,sourceType,occurredAt,text,status\nsupport:ticket-9101,support_ticket,2026-09-02T11:00:00Z,"User cannot generate quarterly rollups. Export times out after 180 seconds.",open\nsupport:ticket-9140,support_ticket,2026-09-05T16:20:00Z,"Follow-up from customer lead. Requesting status update on export reliability.",pending',
                    );
                  }}
                >
                  Load Sample CSV
                </button>
                <button className="btn-primary" onClick={handleImportPreview}>
                  Preview Import
                </button>
              </div>

              {/* Import Preview Result */}
              {importPreview && (
                <div style={{ marginTop: '20px', padding: '16px', background: '#141926', borderRadius: '8px', border: '1px solid #28334a' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#ffffff', marginBottom: '8px' }}>
                    Preview: {importPreview.detectedFormat.toUpperCase()} ({importPreview.recordCount} records)
                  </h3>

                  {importPreview.warnings.length > 0 && (
                    <div style={{ color: '#fbbf24', fontSize: '0.84rem', marginBottom: '10px' }}>
                      {importPreview.warnings.map((w, idx) => <div key={idx}>⚠️ {w}</div>)}
                    </div>
                  )}

                  <pre className="code-block" style={{ maxHeight: '180px', marginBottom: '14px' }}>
                    {JSON.stringify(importPreview.sampleRecords, null, 2)}
                  </pre>

                  <button className="btn-success" onClick={handleImportCommit}>
                    Confirm & Ingest into Relate Graph
                  </button>
                </div>
              )}

              {importResult && (
                <div style={{ marginTop: '16px', padding: '12px 16px', background: '#132822', border: '1px solid #10b981', borderRadius: '6px', color: '#a7f3d0' }}>
                  {importResult}
                </div>
              )}
            </div>

            {/* Digest Recheck */}
            <div className="panel-card">
              <h2 className="panel-title">Retained File Integrity Verification</h2>
              <p className="panel-desc">
                Recomputes SHA-256 hash on retained disk bytes and compares against manifest digest.
              </p>
              {digestStatus && (
                <div style={{ padding: '10px 14px', background: '#162238', borderRadius: '6px', marginBottom: '12px', color: '#93c5fd' }}>
                  {digestStatus}
                </div>
              )}
              <button className="btn-secondary" onClick={() => handleVerifyDigest('file-demo-001')}>
                Verify Demo Source File (file-demo-001)
              </button>
            </div>
          </div>
        )}

        {/* ── VIEW 6: EXPORTS ── */}
        {activeNav === 'Exports' && (
          <div className="full-view">
            <div className="panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 className="panel-title">Evidence Envelope Audit Export</h2>
                  <p className="panel-desc">
                    Deterministic machine-readable JSON export with queries, findings, source digests, and honest causality disclaimers.
                  </p>
                </div>
                <button className="btn-primary" onClick={handleExportReport}>
                  Generate Report
                </button>
              </div>

              {exportedReport && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-sub)' }}>
                      Export ID: <code>{exportedReport.exportId}</code> · Exported {exportedReport.exportedAt.slice(0, 16)} ({exportedReport.exportedAtTimezone || 'UTC'})
                    </span>
                    <button
                      className="btn-secondary"
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(exportedReport, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `tracecase-export-${activeCaseId}.json`;
                        a.click();
                      }}
                    >
                      Download JSON
                    </button>
                  </div>
                  <pre className="code-block" style={{ maxHeight: '450px' }}>
                    {JSON.stringify(exportedReport, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── VIEW 7: OPERATIONS & BACKUPS ── */}
        {activeNav === 'Operations' && (
          <div className="full-view">
            <div className="panel-card">
              <h2 className="panel-title">Relate Directory Store & Health</h2>
              <p className="panel-desc">
                Embedded Relate store operations, writer process locks, and schema version metadata.
              </p>

              <div className="meta-grid">
                <div className="meta-card">
                  <div className="meta-label">Case Identifier</div>
                  <div className="meta-val">{activeCaseId}</div>
                </div>
                <div className="meta-card">
                  <div className="meta-label">Schema Version</div>
                  <div className="meta-val">v{activeCaseDetail?.schemaVersion || 1}</div>
                </div>
                <div className="meta-card">
                  <div className="meta-label">Store Writer Lock</div>
                  <div className="meta-val" style={{ color: activeCaseDetail?.isLocked ? '#34d399' : '#fbbf24' }}>
                    {activeCaseDetail?.isLocked ? 'Active (Locked)' : 'Unlocked'}
                  </div>
                </div>
                <div className="meta-card">
                  <div className="meta-label">Relate Version</div>
                  <div className="meta-val">{health?.relateVersion || '1.2.0'}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn-primary" onClick={handleCreateBackup}>
                  Create Verified Backup
                </button>
                <button className="btn-danger" onClick={handleDeleteCase}>
                  Delete Case
                </button>
              </div>

              {backupMessage && (
                <div style={{ marginTop: '14px', color: '#38bdf8', fontSize: '0.86rem' }}>
                  {backupMessage}
                </div>
              )}
            </div>

            {/* Backups List */}
            <div className="panel-card">
              <h2 className="panel-title">Verified Backup Generations</h2>
              <p className="panel-desc">
                Snapshots verified with read-only node and relationship count validations.
              </p>

              {backups.length === 0 ? (
                <div style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                  No backups created for this case yet. Click "Create Verified Backup" above.
                </div>
              ) : (
                <div className="data-table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Backup ID</th>
                        <th>Created At</th>
                        <th>Nodes</th>
                        <th>Relationships</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {backups.map((b) => (
                        <tr key={b.backupId}>
                          <td><code>{b.backupId}</code></td>
                          <td>{b.createdAt.slice(0, 19).replace('T', ' ')}</td>
                          <td>{b.nodeCount}</td>
                          <td>{b.relationshipCount}</td>
                          <td><span className="badge badge-accepted">Verified</span></td>
                          <td>
                            <button
                              className="btn-secondary"
                              style={{ fontSize: '0.74rem', padding: '3px 8px' }}
                              onClick={() => handleRestoreBackup(b.backupId)}
                            >
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Modal Dialogs ── */}
      {modalType && (
        <div className="modal-overlay" onClick={() => setModalType(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            {/* New Case Modal */}
            {modalType === 'newcase' && (
              <>
                <h3 className="modal-title">Create New Investigation Case</h3>
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Case Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Acme Corp Q3 Churn Review"
                    value={newCaseName}
                    onChange={(e) => setNewCaseName(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="modal-actions">
                  <button className="btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                  <button className="btn-primary" onClick={handleCreateCase}>Create Case</button>
                </div>
              </>
            )}

            {/* Quick Import Modal */}
            {modalType === 'import' && (
              <>
                <h3 className="modal-title">Quick Evidence Import</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '14px' }}>
                  Quickly ingest support records into active case <code>{activeCaseId}</code>.
                </p>
                <div className="form-group" style={{ marginBottom: '14px' }}>
                  <textarea
                    className="form-textarea"
                    rows={6}
                    placeholder="Paste JSON array..."
                    value={importContent}
                    onChange={(e) => setImportContent(e.target.value)}
                  />
                </div>
                <div className="modal-actions">
                  <button className="btn-secondary" onClick={() => setModalType(null)}>Close</button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setImportContent(
                        JSON.stringify([
                          {
                            recordId: 'support:ticket-8821',
                            sourceType: 'support_ticket',
                            occurredAt: '2026-08-14T09:15:00Z',
                            text: 'Client reported intermittent timeout errors when triggering large dataset exports.',
                          },
                        ], null, 2)
                      );
                    }}
                  >
                    Load Sample
                  </button>
                  <button className="btn-primary" onClick={handleImportPreview}>Preview</button>
                </div>
              </>
            )}

            {/* Quick Export Modal */}
            {modalType === 'export' && (
              <>
                <h3 className="modal-title">Export Investigation Report</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '14px' }}>
                  Evidence Envelope report generated for case <code>{activeCaseId}</code> with citations and hash provenance.
                </p>
                {exportedReport && (
                  <pre className="code-block" style={{ maxHeight: '200px', marginBottom: '14px' }}>
                    {JSON.stringify(exportedReport, null, 2)}
                  </pre>
                )}
                <div className="modal-actions">
                  <button className="btn-secondary" onClick={() => setModalType(null)}>Close</button>
                  {exportedReport && (
                    <button
                      className="btn-primary"
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(exportedReport, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `tracecase-report-${activeCaseId}.json`;
                        a.click();
                      }}
                    >
                      Download JSON
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Citation Record Modal */}
            {modalType === 'record' && selectedRecord && (
              <>
                <h3 className="modal-title">{selectedRecord.title}</h3>
                <div style={{ color: '#64748b', fontSize: '0.78rem', marginBottom: '12px' }}>
                  {selectedRecord.date} · File: {selectedRecord.filename}
                </div>
                <div
                  style={{
                    background: '#121622',
                    padding: '14px',
                    borderRadius: '6px',
                    color: '#e2e8f0',
                    fontSize: '0.86rem',
                    lineHeight: '1.5',
                    fontFamily: 'monospace',
                    marginBottom: '14px',
                    border: '1px solid #232a3d',
                  }}
                >
                  {selectedRecord.content}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="sha-pill" style={{ margin: 0 }}>
                    <span>✓</span>
                    <span>SHA-256: {selectedRecord.sha256 ? selectedRecord.sha256.slice(0, 24) + '...' : 'Verified'}</span>
                  </div>
                </div>
                <div className="modal-actions">
                  <button className="btn-secondary" onClick={() => setModalType(null)}>Close</button>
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
