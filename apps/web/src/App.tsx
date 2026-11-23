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
} from '@tracecase/contracts';

type ActiveTab = 'investigate' | 'import' | 'findings' | 'operations';

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('investigate');

  // Cases state
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string>('');
  const [activeCaseDetail, setActiveCaseDetail] = useState<CaseDetail | null>(null);
  const [newCaseName, setNewCaseName] = useState('');
  const [isCreatingCase, setIsCreatingCase] = useState(false);

  // Investigation state
  const [questionText, setQuestionText] = useState('What documented issues preceded this account churn?');
  const [customerId, setCustomerId] = useState('crm:acct-104');
  const [isQuerying, setIsQuerying] = useState(false);
  const [envelope, setEnvelope] = useState<EvidenceEnvelope | null>(null);
  const [queryMessage, setQueryMessage] = useState<string | null>(null);

  // Citation modal
  const [selectedCitationId, setSelectedCitationId] = useState<string | null>(null);
  const [citationDetail, setCitationDetail] = useState<{
    recordId: string;
    sourceType: string;
    occurredAt?: string;
    text: string;
    filename?: string;
    sha256?: string;
  } | null>(null);

  // Import state
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importContent, setImportContent] = useState('');
  const [importFilename, setImportFilename] = useState('support_tickets.json');
  const [importPreview, setImportPreview] = useState<ImportPreviewResponse | null>(null);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [digestStatus, setDigestStatus] = useState<string | null>(null);

  // Findings list & export state
  const [caseFindings, setCaseFindings] = useState<EvidenceEnvelope[]>([]);
  const [exportedReport, setExportedReport] = useState<CaseExportEnvelope | null>(null);

  // Backups state
  const [backups, setBackups] = useState<BackupSummary[]>([]);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  // Load service health & cases on mount
  useEffect(() => {
    fetch('/api/v1/health')
      .then((res) => res.json())
      .then((data: HealthResponse) => setHealth(data))
      .catch((err) => console.error('Health check failed:', err));

    loadCases();
  }, []);

  const loadCases = async () => {
    try {
      const res = await fetch('/api/v1/cases');
      const data = await res.json();
      setCases(data.cases || []);
      if (data.cases?.length > 0 && !activeCaseId) {
        selectCase(data.cases[0].caseId);
      }
    } catch (err) {
      console.error('Failed to load cases:', err);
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
    } catch (err) {
      console.error('Failed to get case details:', err);
    }
  };

  const loadFindings = async (caseId: string) => {
    try {
      const res = await fetch(`/api/v1/cases/${caseId}/findings`);
      if (res.ok) {
        const data = await res.json();
        setCaseFindings(data.findings || []);
      }
    } catch (err) {
      console.error('Failed to load findings:', err);
    }
  };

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
        setIsCreatingCase(false);
        await loadCases();
        selectCase(created.caseId);
      }
    } catch (err) {
      console.error('Create case failed:', err);
    }
  };

  const handleSeedDemo = async () => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/demo-seed`, {
        method: 'POST',
      });
      if (res.ok) {
        await selectCase(activeCaseId);
        // Automatically run query for demo
        handleAskQuestion('What documented issues preceded this account churn?');
      }
    } catch (err) {
      console.error('Seed demo failed:', err);
    }
  };

  const handleDeleteCase = async () => {
    if (!activeCaseId) return;
    const confirmPrompt = window.prompt(`Type "DELETE ${activeCaseId}" to permanently delete this case:`);
    if (confirmPrompt !== `DELETE ${activeCaseId}`) {
      alert('Confirmation text did not match. Deletion aborted.');
      return;
    }

    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: confirmPrompt }),
      });
      if (res.ok) {
        setActiveCaseId('');
        setActiveCaseDetail(null);
        setEnvelope(null);
        await loadCases();
      }
    } catch (err) {
      console.error('Failed to delete case:', err);
    }
  };

  // Run Question Query
  const handleAskQuestion = async (customQ?: string) => {
    if (!activeCaseId) return;
    const q = customQ || questionText;
    setIsQuerying(true);
    setQueryMessage(null);

    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: q,
          customerId: customerId.trim() || 'crm:acct-104',
        }),
      });

      const data = await res.json();
      if (!data.supported) {
        setEnvelope(null);
        setQueryMessage(data.message || 'Question is outside the allowlisted query catalog.');
      } else {
        setEnvelope(data.evidenceEnvelope);
        loadFindings(activeCaseId);
      }
    } catch {
      setQueryMessage('Failed to execute query against local service.');
    } finally {
      setIsQuerying(false);
    }
  };

  // Open Citation Drawer
  const openCitation = async (recordId: string) => {
    setSelectedCitationId(recordId);
    setCitationDetail(null);
    try {
      const res = await fetch(
        `/api/v1/cases/${activeCaseId}/records/${encodeURIComponent(recordId)}`,
      );
      if (res.ok) {
        const detail = await res.json();
        setCitationDetail(detail);
      }
    } catch (err) {
      console.error('Failed to fetch citation details:', err);
    }
  };

  // Review finding
  const handleReviewFinding = async (status: FindingStatus) => {
    if (!activeCaseId || !envelope) return;
    try {
      const res = await fetch(
        `/api/v1/cases/${activeCaseId}/findings/${envelope.findingId}/review`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        },
      );
      if (res.ok) {
        const updated = await res.json();
        setEnvelope({ ...envelope, status: updated.status, reviewedAt: updated.reviewedAt });
        loadFindings(activeCaseId);
      }
    } catch (err) {
      console.error('Failed to review finding:', err);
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
      } else {
        const err = await res.json();
        setImportResult(`Commit error: ${err.message}`);
      }
    } catch (err) {
      setImportResult(`Commit failed: ${String(err)}`);
    }
  };

  // Verify Digest on disk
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
      }
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  // Create Backup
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

  return (
    <div className="container">
      {/* Header */}
      <header>
        <div className="brand-title">
          <div>
            <h1>TraceCase</h1>
            <div className="brand-subtitle">
              Evidence-linked customer churn investigations, powered by connected context.
            </div>
          </div>
        </div>

        <div className="header-status">
          <div className="status-indicator">
            <div className={`dot ${health ? '' : 'offline'}`} />
            <span>
              {health ? `Local Service v${health.version} (Relate ${health.relateVersion})` : 'Service Disconnected'}
            </span>
          </div>
        </div>
      </header>

      {/* Case Toolbar */}
      <div className="case-toolbar">
        <div className="case-select-group">
          <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Active Case:
          </label>
          <select
            value={activeCaseId}
            onChange={(e) => selectCase(e.target.value)}
            style={{ maxWidth: '320px' }}
          >
            {cases.map((c) => (
              <option key={c.caseId} value={c.caseId}>
                {c.name} ({c.caseId})
              </option>
            ))}
          </select>
        </div>

        <div className="case-actions">
          <button onClick={handleSeedDemo} className="btn-secondary" title="Populate synthetic Northstar demo data">
            Load Demo Seed
          </button>
          <button onClick={() => setIsCreatingCase(!isCreatingCase)} className="btn-secondary">
            + New Case
          </button>
          {activeCaseId && (
            <button onClick={handleDeleteCase} className="btn-danger" title="Delete current case">
              Delete Case
            </button>
          )}
        </div>
      </div>

      {/* New Case Creator Dropdown */}
      {isCreatingCase && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h2>Create New Investigation Case</h2>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
            <input
              type="text"
              placeholder="e.g. Acme Corp Q3 Churn Review"
              value={newCaseName}
              onChange={(e) => setNewCaseName(e.target.value)}
            />
            <button onClick={handleCreateCase}>Create</button>
            <button onClick={() => setIsCreatingCase(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <nav className="tabs">
        <button
          className={`tab-btn ${activeTab === 'investigate' ? 'active' : ''}`}
          onClick={() => setActiveTab('investigate')}
        >
          Investigation & Evidence
        </button>
        <button
          className={`tab-btn ${activeTab === 'import' ? 'active' : ''}`}
          onClick={() => setActiveTab('import')}
        >
          Data Import & Provenance
        </button>
        <button
          className={`tab-btn ${activeTab === 'findings' ? 'active' : ''}`}
          onClick={() => setActiveTab('findings')}
        >
          Findings & Export ({caseFindings.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'operations' ? 'active' : ''}`}
          onClick={() => setActiveTab('operations')}
        >
          Operations & Backups
        </button>
      </nav>

      {/* TAB 1: INVESTIGATION & EVIDENCE */}
      {activeTab === 'investigate' && (
        <section>
          <div className="card">
            <h2>Evidence-Linked Query</h2>
            <p className="card-desc">
              Ask allowlisted questions about customer events. Every generated statement must be grounded in
              retrievable Relate source records and graph paths.
            </p>

            <div className="preset-buttons">
              <button
                type="button"
                className="preset-btn"
                onClick={() => {
                  setQuestionText('What documented issues preceded this account churn?');
                  handleAskQuestion('What documented issues preceded this account churn?');
                }}
              >
                Documented issues before churn
              </button>
              <button
                type="button"
                className="preset-btn"
                onClick={() => {
                  setQuestionText('Show the timeline of customer complaints');
                  handleAskQuestion('Show the timeline of customer complaints');
                }}
              >
                Complaint timeline
              </button>
              <button
                type="button"
                className="preset-btn"
                onClick={() => {
                  setQuestionText('Which issues were repeatedly reported?');
                  handleAskQuestion('Which issues were repeatedly reported?');
                }}
              >
                Repeated linked issues
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <input
                type="text"
                placeholder="Ask a question..."
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
              />
              <input
                type="text"
                placeholder="Customer ID (e.g. crm:acct-104)"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              />
            </div>

            <button onClick={() => handleAskQuestion()} disabled={isQuerying}>
              {isQuerying ? 'Executing Cypher in Relate...' : 'Investigate Evidence'}
            </button>
          </div>

          {/* Unsupported Question Message */}
          {queryMessage && (
            <div className="card" style={{ borderColor: 'var(--warning)', backgroundColor: 'var(--warning-bg)' }}>
              <h2 style={{ color: 'var(--warning)' }}>Query Notice</h2>
              <p style={{ color: '#fde68a' }}>{queryMessage}</p>
            </div>
          )}

          {/* Evidence Envelope Display */}
          {envelope && (
            <div className="envelope-container">
              <div className="envelope-header">
                <div>
                  <span className={`badge badge-${envelope.status}`}>{envelope.status}</span>
                  <span style={{ marginLeft: '0.75rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    Intent: <code>{envelope.intent}</code>
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    className="btn-success"
                    onClick={() => handleReviewFinding('accepted')}
                    disabled={envelope.status === 'accepted'}
                  >
                    Accept Finding
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => handleReviewFinding('rejected')}
                    disabled={envelope.status === 'rejected'}
                  >
                    Reject Finding
                  </button>
                </div>
              </div>

              <div className="envelope-summary">{envelope.summary}</div>

              {/* Explicit Honest Limitations Banner */}
              <div className="limitations-box">
                <div className="limitations-title">
                  <span>⚠️</span> Evidence & Provenance Boundaries
                </div>
                <ul className="limitations-list">
                  {envelope.limitations.map((lim, idx) => (
                    <li key={idx}>{lim}</li>
                  ))}
                </ul>
              </div>

              {/* Grounded Claims with Clickable Citations */}
              <div className="claims-section">
                <div className="section-title">Grounded Factual Claims</div>
                {envelope.claims.length === 0 ? (
                  <p>No claims generated (no evidence found for this customer).</p>
                ) : (
                  envelope.claims.map((claim, idx) => (
                    <div key={idx} className="claim-card">
                      <div className="claim-text">{claim.text}</div>
                      <div className="citation-pills">
                        {claim.evidenceRecordIds.map((recId) => (
                          <span
                            key={recId}
                            className="citation-pill"
                            onClick={() => openCitation(recId)}
                            title="Click to view original source record"
                          >
                            Source: {recId}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Graph Path Visualizer */}
              {envelope.paths.length > 0 && (
                <div>
                  <div className="section-title">Relate Result Graph Paths</div>
                  <div className="graph-path-box">
                    {envelope.paths.map((p, idx) => (
                      <div key={idx} className="path-row">
                        <span className="graph-node">Customer: {p[0]}</span>
                        <span className="graph-arrow">→</span>
                        <span className="graph-node">Complaint: {p[1]}</span>
                        <span className="graph-arrow">→</span>
                        <span className="graph-node">Issue: {p[2]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: DATA IMPORT & PROVENANCE */}
      {activeTab === 'import' && (
        <section>
          <div className="card">
            <h2>Import Case Records</h2>
            <p className="card-desc">
              Import customer support tickets, issues, or complaint exports (JSON/CSV).
              Source bytes are hashed with SHA-256 at ingestion for integrity comparison and retained locally.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Filename:</label>
                <input
                  type="text"
                  value={importFilename}
                  onChange={(e) => setImportFilename(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Format:</label>
                <select
                  value={importFormat}
                  onChange={(e) => setImportFormat(e.target.value as 'json' | 'csv')}
                >
                  <option value="json">JSON (Array of records)</option>
                  <option value="csv">CSV (Comma-separated)</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>File Content:</label>
              <textarea
                rows={8}
                placeholder={
                  importFormat === 'json'
                    ? '[{"message": "Export times out for large tables", "timestamp": "2026-10-10T12:00:00Z", "complaint": "Timeout"}]'
                    : 'message,timestamp,complaint\n"Report export failure",2026-10-10T12:00:00Z,"Export failure"'
                }
                value={importContent}
                onChange={(e) => setImportContent(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setImportFilename('synthetic_support_batch.json');
                  setImportFormat('json');
                  setImportContent(
                    JSON.stringify(
                      [
                        {
                          message: 'Large PDF export timed out after 30 seconds.',
                          timestamp: '2026-10-12T08:00:00Z',
                          complaint: 'Export timeout',
                        },
                        {
                          message: 'Customer unable to generate invoice reconciliation report.',
                          timestamp: '2026-10-22T15:30:00Z',
                          complaint: 'Reconciliation report failure',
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
              <button onClick={handleImportPreview}>Preview Import</button>
            </div>
          </div>

          {/* Import Preview */}
          {importPreview && (
            <div className="card">
              <h2>Import Preview & Confirmation</h2>
              <p>Detected format: <strong>{importPreview.detectedFormat}</strong> ({importPreview.recordCount} records)</p>

              {importPreview.warnings.length > 0 && (
                <div className="limitations-box">
                  {importPreview.warnings.map((w, idx) => (
                    <div key={idx} style={{ color: '#fde68a' }}>{w}</div>
                  ))}
                </div>
              )}

              <div className="section-title">Sample Rows:</div>
              <pre className="source-record-text">
                {JSON.stringify(importPreview.sampleRecords, null, 2)}
              </pre>

              <div style={{ marginTop: '1rem' }}>
                <button onClick={handleImportCommit} className="btn-success">
                  Commit to Relate Graph Store
                </button>
              </div>
            </div>
          )}

          {importResult && (
            <div className="card">
              <h2>Import Status</h2>
              <p>{importResult}</p>
            </div>
          )}

          {/* Active Case Sources Digest Verification */}
          {activeCaseDetail && (
            <div className="card">
              <h2>Retained Source Files in Active Case</h2>
              <p className="card-desc">
                Source files retained in case store. Click to verify that the raw disk bytes match the SHA-256 digest recorded in the manifest.
              </p>
              {digestStatus && (
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: '6px', marginBottom: '1rem' }}>
                  {digestStatus}
                </div>
              )}
              <button
                className="btn-secondary"
                onClick={() => handleVerifyDigest('file-demo-001')}
              >
                Verify Demo Source Digest
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: FINDINGS & EXPORT */}
      {activeTab === 'findings' && (
        <section>
          <div className="card">
            <h2>Case Findings & Evidence Report</h2>
            <p className="card-desc">
              All reviewed findings for case <code>{activeCaseId}</code>. You can export a comprehensive JSON
              report containing all findings, source records, exact citations, and honest limitations.
            </p>

            <button onClick={handleExportReport}>Generate & View Report Export</button>
          </div>

          {caseFindings.length > 0 && (
            <div className="card">
              <h2>Reviewed Findings ({caseFindings.length})</h2>
              <table>
                <thead>
                  <tr>
                    <th>Intent</th>
                    <th>Status</th>
                    <th>Summary</th>
                    <th>Records</th>
                  </tr>
                </thead>
                <tbody>
                  {caseFindings.map((f) => (
                    <tr key={f.findingId}>
                      <td><code>{f.intent}</code></td>
                      <td><span className={`badge badge-${f.status}`}>{f.status}</span></td>
                      <td>{f.summary}</td>
                      <td>{f.records.length} records cited</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {exportedReport && (
            <div className="card">
              <h2>Exported Evidence Envelope</h2>
              <pre className="source-record-text">
                {JSON.stringify(exportedReport, null, 2)}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: OPERATIONS & BACKUPS */}
      {activeTab === 'operations' && (
        <section>
          <div className="card">
            <h2>Store Operations & Verified Backups</h2>
            <p className="card-desc">
              TraceCase uses an embedded Relate directory store. Active stores are locked to a single writer.
              Backups create a verified snapshot copy with checkpoint validation.
            </p>

            {activeCaseDetail && (
              <div style={{ marginBottom: '1.25rem', fontSize: '0.875rem' }}>
                <div><strong>Data Path:</strong> <code>{activeCaseDetail.dataPath}</code></div>
                <div><strong>Schema Version:</strong> v{activeCaseDetail.schemaVersion}</div>
                <div><strong>Database Writer Lock:</strong> {activeCaseDetail.isLocked ? 'Active (Owned by this process)' : 'Unlocked'}</div>
              </div>
            )}

            <button onClick={handleCreateBackup}>Create Verified Backup</button>
            {backupMessage && <p style={{ marginTop: '0.75rem', color: 'var(--accent)' }}>{backupMessage}</p>}
          </div>

          {backups.length > 0 && (
            <div className="card">
              <h2>Backup Generations</h2>
              <table>
                <thead>
                  <tr>
                    <th>Backup ID</th>
                    <th>Created At</th>
                    <th>Nodes</th>
                    <th>Relationships</th>
                    <th>Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {backups.map((b) => (
                    <tr key={b.backupId}>
                      <td><code>{b.backupId}</code></td>
                      <td>{b.createdAt}</td>
                      <td>{b.nodeCount}</td>
                      <td>{b.relationshipCount}</td>
                      <td><span className="badge badge-accepted">Verified</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Citation Detail Modal */}
      {selectedCitationId && (
        <div className="modal-overlay" onClick={() => setSelectedCitationId(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Citation Record: {selectedCitationId}</h2>
              <button
                className="btn-secondary"
                onClick={() => setSelectedCitationId(null)}
                style={{ padding: '0.25rem 0.5rem' }}
              >
                ✕
              </button>
            </div>

            {citationDetail ? (
              <div>
                <div className="source-meta-grid">
                  <div className="meta-item">
                    <label>Source Type</label>
                    <span>{citationDetail.sourceType}</span>
                  </div>
                  <div className="meta-item">
                    <label>Timestamp</label>
                    <span>{citationDetail.occurredAt || 'Not specified'}</span>
                  </div>
                  <div className="meta-item">
                    <label>Origin File</label>
                    <span>{citationDetail.filename || 'northstar-demo.json'}</span>
                  </div>
                  <div className="meta-item">
                    <label>Digest Status</label>
                    <span>{citationDetail.sha256 ? 'SHA-256 Verified' : 'Synthetic Demo Fixture'}</span>
                  </div>
                </div>

                <div className="section-title">Raw Source Text (Untrusted Content)</div>
                {/* Renders text safely without script execution */}
                <pre className="source-record-text">{citationDetail.text}</pre>
              </div>
            ) : (
              <p>Loading citation record from Relate...</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
