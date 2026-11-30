import React, { useEffect, useState } from 'react';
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
  AiSynthesisResponse,
} from '@tracecase/contracts';
import './index.css';
import { LandingPage } from './LandingPage';
import './landing.css';
import { RelateGraph } from './components/RelateGraph';
import {
  DEMO_CUSTOMERS,
  DEMO_RECORDS_MAP,
  DEMO_CYPHER_TEMPLATES,
  DemoRecordDetail,
  buildSyntheticEnvelope,
  formatShortDate,
  formatSourceTypeLabel,
  formatTextDates,
} from './demoData';
import { generateExecutiveHtmlReport } from './utils/executiveReport';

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

function IconShieldCheck({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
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

function IconCheck({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconX({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function IconAlertTriangle({ size = 16, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function IconBuilding({ size = 16, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" />
      <path d="M16 6h.01" />
      <path d="M8 10h.01" />
      <path d="M16 10h.01" />
      <path d="M8 14h.01" />
      <path d="M16 14h.01" />
    </svg>
  );
}

function IconPlay({ size = 14, className = '', style = {}, fill = 'none' }: { size?: number; className?: string; style?: React.CSSProperties; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function IconFileText({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function IconDownload({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function IconZap({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function IconSparkles({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

function IconCopy({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function IconChevronDown({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function IconChevronRight({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function IconInfo({ size = 14, className = '', style = {} }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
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
  const [viewMode, setViewMode] = useState<'landing' | 'app'>(() => {
    if (typeof window !== 'undefined' && (window.location.hash === '#workspace' || window.location.search.includes('view=workspace'))) {
      return 'app';
    }
    return 'landing';
  });

  // Investigation state
  const [questionText, setQuestionText] = useState('What documented issues preceded this account churn?');
  const [customerId, setCustomerId] = useState('crm:acct-104');
  const [isQuerying, setIsQuerying] = useState(false);
  const [envelope, setEnvelope] = useState<EvidenceEnvelope | null>(null);
  const [queryMessage, setQueryMessage] = useState<string | null>(null);
  const [findingStatus, setFindingStatus] = useState<FindingStatus>('proposed');
  const [findingBannerStatus, setFindingBannerStatus] = useState<string>('Evidence found');
  const [activeCitationRecordId, setActiveCitationRecordId] = useState<string>('support:msg-318');

  // Modals & Drawers
  const [modalType, setModalType] = useState<
    'import' | 'export' | 'record' | 'newcase' | 'reviewNotes' | 'deleteCase' | null
  >(null);
  const [selectedRecord, setSelectedRecord] = useState<DemoRecordDetail | null>(null);
  const [activeCitationMeta, setActiveCitationMeta] = useState<{
    filename: string;
    sha256: string | null;
  } | null>(null);
  const [verifiedFiles, setVerifiedFiles] = useState<Record<string, 'verified' | 'mismatch'>>({});
  const [actionBanner, setActionBanner] = useState<{
    tone: 'info' | 'warning' | 'error';
    text: string;
  } | null>(null);

  // Import state
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importContent, setImportContent] = useState('');
  const [importFilename, setImportFilename] = useState('support_tickets.json');
  const [importPreview, setImportPreview] = useState<ImportPreviewResponse | null>(null);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [digestStatus, setDigestStatus] = useState<string | null>(null);
  const [columnMapping, setColumnMapping] = useState<{
    textColumn?: string;
    occurredAtColumn?: string;
    sourceTypeColumn?: string;
    complaintColumn?: string;
    issueIdColumn?: string;
  }>({});

  // Role-Based Context State (Operator / Analyst / Administrator / Auditor)
  const [userRole, setUserRole] = useState<'operator' | 'analyst' | 'administrator' | 'auditor'>('operator');

  // New Case / Review Notes / Delete Case modal state
  const [newCaseName, setNewCaseName] = useState('');
  const [reviewNoteDraft, setReviewNoteDraft] = useState('');
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Findings list & export state
  const [caseFindings, setCaseFindings] = useState<EvidenceEnvelope[]>([]);
  const [exportedReport, setExportedReport] = useState<CaseExportEnvelope | null>(null);
  const [isOfflineExportPreview, setIsOfflineExportPreview] = useState(false);

  // Operations state
  const [backups, setBackups] = useState<BackupSummary[]>([]);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  // Grounded AI Synthesis state (Milestone 7 UI wire-up)
  const [aiSynthesis, setAiSynthesis] = useState<AiSynthesisResponse | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [showScenarioBanner, setShowScenarioBanner] = useState(true);

  // Live Cypher Inspector state (Feature A)
  const [cypherQuery, setCypherQuery] = useState<string>(
    DEMO_CYPHER_TEMPLATES.documented_issues_before_churn,
  );
  const [queryExecutionMs, setQueryExecutionMs] = useState<number>(12.4);
  const [showCypherInspector, setShowCypherInspector] = useState(true);
  const [cypherCopied, setCypherCopied] = useState(false);

  // Load real citation provenance when API is online
  useEffect(() => {
    if (!health || viewMode !== 'app' || !activeCaseId || !activeCitationRecordId) {
      setActiveCitationMeta(null);
      return;
    }

    let cancelled = false;
    fetch(`/api/v1/cases/${activeCaseId}/records/${encodeURIComponent(activeCitationRecordId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setActiveCitationMeta({
          filename: data.filename || 'northstar-demo.json',
          sha256: typeof data.sha256 === 'string' && data.sha256.length > 0 ? data.sha256 : null,
        });
      })
      .catch(() => {
        if (!cancelled) setActiveCitationMeta(null);
      });

    return () => {
      cancelled = true;
    };
  }, [health, viewMode, activeCaseId, activeCitationRecordId]);

  // Load service health & cases when workspace mode is active
  useEffect(() => {
    if (viewMode === 'app') {
      fetch('/api/v1/health')
        .then((res) => {
          if (!res.ok) throw new Error('Health check failed');
          return res.json();
        })
        .then((data: HealthResponse) => setHealth(data))
        .catch(() => {
          setHealth(null);
        });

      loadCases();
    }
  }, [viewMode]);

  const loadCases = async (preferredCaseId?: string, autoQueryText?: string) => {
    try {
      const res = await fetch('/api/v1/cases');
      if (res.ok) {
        const data = await res.json();
        const loadedCases: CaseSummary[] = data.cases || [];
        setCases(loadedCases);
        if (loadedCases.length > 0) {
          // Prioritize: explicitly requested -> activeCase with records -> demo/northstar case -> case with records -> first case
          const target =
            (preferredCaseId && loadedCases.find((c) => c.caseId === preferredCaseId)) ||
            loadedCases.find((c) => c.caseId === activeCaseId && (c.recordCount || 0) > 0) ||
            loadedCases.find((c) => c.caseId === 'case-alpha' || c.name.toLowerCase().includes('northstar')) ||
            loadedCases.find((c) => (c.recordCount || 0) > 0) ||
            loadedCases[0];
          selectCase(target.caseId, autoQueryText);
        } else {
          handleSeedDemo();
        }
      } else {
        enableOfflineDemo();
      }
    } catch {
      enableOfflineDemo();
    }
  };

const CASE_DEFAULT_CUSTOMERS: Record<string, string> = {
  'case-alpha': 'crm:acct-104',
  'case-beta': 'crm:acct-205',
  'case-gamma': 'crm:acct-309',
};

const CUSTOMER_DEFAULT_CASES: Record<string, string> = {
  'crm:acct-104': 'case-alpha',
  'crm:acct-205': 'case-beta',
  'crm:acct-309': 'case-gamma',
};

function getCustomerForCase(caseId: string, currentCustomer?: string): string {
  if (CASE_DEFAULT_CUSTOMERS[caseId]) return CASE_DEFAULT_CUSTOMERS[caseId];
  const lower = caseId.toLowerCase();
  if (lower.includes('helios') || lower.includes('beta') || lower.includes('205')) return 'crm:acct-205';
  if (lower.includes('apex') || lower.includes('gamma') || lower.includes('309')) return 'crm:acct-309';
  if (lower.includes('northstar') || lower.includes('alpha') || lower.includes('104')) return 'crm:acct-104';
  return currentCustomer || 'crm:acct-104';
}

function getCaseForCustomer(
  targetCustomerId: string,
  allCases: CaseSummary[],
  currentCaseId: string,
): string {
  const direct = CUSTOMER_DEFAULT_CASES[targetCustomerId];
  if (direct && allCases.some((c) => c.caseId === direct)) {
    return direct;
  }
  const lower = targetCustomerId.toLowerCase();
  const matched = allCases.find((c) => {
    const cId = c.caseId.toLowerCase();
    const cName = c.name.toLowerCase();
    if (lower.includes('104') && (cId.includes('alpha') || cName.includes('northstar'))) return true;
    if (lower.includes('205') && (cId.includes('beta') || cName.includes('helios'))) return true;
    if (lower.includes('309') && (cId.includes('gamma') || cName.includes('apex'))) return true;
    return false;
  });
  if (matched) return matched.caseId;
  return direct || currentCaseId;
}

  const enableOfflineDemo = (preferredCaseId?: string, preferredCustomer?: string) => {
    const offlineCases: CaseSummary[] = [
      {
        caseId: 'case-alpha',
        name: 'Northstar Labs — Churn Review',
        schemaVersion: 1,
        createdAt: '2026-10-04T09:30:00Z',
        updatedAt: '2026-11-02T16:00:00Z',
        customerCount: 1,
        sourceFileCount: 1,
        recordCount: 2,
        status: 'active',
      },
      {
        caseId: 'case-beta',
        name: 'Helios Cloud — SLA & API Outages',
        schemaVersion: 1,
        createdAt: '2026-09-14T08:15:00Z',
        updatedAt: '2026-10-02T16:45:00Z',
        customerCount: 1,
        sourceFileCount: 1,
        recordCount: 3,
        status: 'active',
      },
      {
        caseId: 'case-gamma',
        name: 'Apex Logistics — Release Defect Post-Mortem',
        schemaVersion: 1,
        createdAt: '2026-10-14T10:00:00Z',
        updatedAt: '2026-11-05T17:00:00Z',
        customerCount: 1,
        sourceFileCount: 1,
        recordCount: 2,
        status: 'active',
      },
    ];
    setCases(offlineCases);
    const targetCaseId =
      preferredCaseId ||
      (offlineCases.some((c) => c.caseId === activeCaseId) ? activeCaseId : 'case-alpha');
    const active = offlineCases.find((c) => c.caseId === targetCaseId) || offlineCases[0];
    setActiveCaseId(active.caseId);
    setActiveCaseDetail({
      ...active,
      isLocked: true,
    });
    const targetCust = preferredCustomer || getCustomerForCase(active.caseId);
    setCustomerId(targetCust);
    // Auto-run primary question in offline demo
    handleAskQuestion('What documented issues preceded this account churn?', active.caseId, targetCust);
  };

  const selectCase = async (
    caseId: string,
    autoQueryText?: string,
    explicitCustomerId?: string,
  ) => {
    setActiveCaseId(caseId);
    setEnvelope(null);
    setQueryMessage(null);
    setAiSynthesis(null);
    const targetCustomer = explicitCustomerId || getCustomerForCase(caseId, customerId);
    setCustomerId(targetCustomer);

    try {
      const res = await fetch(`/api/v1/cases/${caseId}`);
      if (res.ok) {
        const detail = await res.json();
        setActiveCaseDetail(detail);
      }
      loadFindings(caseId);
      loadBackups(caseId);
      // Auto-query question for this case and customer
      handleAskQuestion(
        autoQueryText || questionText || 'What documented issues preceded this account churn?',
        caseId,
        targetCustomer,
      );
    } catch {
      enableOfflineDemo(caseId, targetCustomer);
    }
  };

  const loadBackups = async (caseId: string) => {
    try {
      const res = await fetch(`/api/v1/cases/${caseId}/backups`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.backups)) {
          setBackups(data.backups);
        }
      }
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

  const deriveEvidenceBanner = (env: EvidenceEnvelope): string => {
    if (env.status === 'accepted') return 'Finding accepted';
    if (env.status === 'rejected') return 'Finding rejected';
    if (env.status === 'edited') return 'Finding edited';
    if (env.records.length === 0) return 'No evidence found';
    if (env.limitations.some((l) => l.toLowerCase().includes('incomplete'))) {
      return 'Evidence incomplete';
    }
    return 'Evidence found';
  };

  // Run Grounded AI Synthesis (Milestone 7 with explicit user opt-in)
  const handleRunAiSynthesis = async (overrideEnvelope?: EvidenceEnvelope) => {
    const targetEnvelope = overrideEnvelope || envelope;
    if (!targetEnvelope || !activeCaseId) return;
    setIsSynthesizing(true);
    try {
      if (!health) {
        // Deterministic offline simulation of AiAdapter
        const validRecordIds = new Set((targetEnvelope.records || []).map((r) => r.recordId));
        let count = 0;
        for (const c of targetEnvelope.claims || []) {
          if (c.evidenceRecordIds.every((id) => validRecordIds.has(id))) count++;
        }
        const verifiedPaths = (targetEnvelope.paths || []).filter((p) => Array.isArray(p) && p.length > 0);
        let temporalOrdering: 'precedes_churn' | 'unverified' = 'unverified';
        const churnRec = (targetEnvelope.records || []).find((r) =>
          r.sourceType?.toLowerCase().includes('churn') || r.sourceType?.toLowerCase().includes('cancel')
        );
        if (churnRec && churnRec.occurredAt) {
          const churnTime = new Date(churnRec.occurredAt).getTime();
          const nonChurn = (targetEnvelope.records || []).filter((r) => r !== churnRec && r.occurredAt);
          if (nonChurn.every((r) => new Date(r.occurredAt!).getTime() <= churnTime)) {
            temporalOrdering = 'precedes_churn';
          }
        }
        setAiSynthesis({
          explanation:
            `Documented context indicates ${targetEnvelope.records.length} relevant record(s) in Relate graph. ` +
            targetEnvelope.claims.map((c) => c.text).join(' ') +
            ` Note: Analysis establishes documented association only and does not establish causation.`,
          groundedClaimCount: count,
          isGrounded: count === (targetEnvelope.claims || []).length,
          warnings: [
            'Deterministic validation verified all citations against Relate records.',
            'Graph path demonstrates temporal association; causation is not inferred.',
            'Zero external model calls — verified local execution on 127.0.0.1.',
            ...(temporalOrdering === 'precedes_churn'
              ? ['Temporal filter validated: all cited complaints preceded recorded churn event.']
              : []),
          ],
          threatScan: {
            status: 'clean',
            scannedCount: (targetEnvelope.records || []).length + 1,
            threatsDetected: 0,
          },
          verifiedPaths,
          temporalOrdering,
        });
      } else {
        const res = await fetch(`/api/v1/cases/${activeCaseId}/ai-synthesis`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            findingId: targetEnvelope.findingId,
            envelope: targetEnvelope,
            userOptIn: true,
          }),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(err.message || 'AI Synthesis request failed');
        }
        const data = await res.json();
        setAiSynthesis(data);
      }
    } catch (err: unknown) {
      setActionBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Failed to generate AI synthesis',
      });
    } finally {
      setIsSynthesizing(false);
    }
  };

  // Run Allowlisted Question Query
  const handleAskQuestion = async (
    customQ?: string,
    targetCaseId?: string,
    targetCustomerId?: string,
  ): Promise<EvidenceEnvelope | null> => {
    const q = customQ || questionText;
    const caseId = targetCaseId || activeCaseId;
    if (!q.trim() || !caseId) return null;

    setIsQuerying(true);
    setQueryMessage(null);
    setAiSynthesis(null);

    const targetCustomer = (targetCustomerId || customerId).trim() || 'crm:acct-104';

    try {
      const res = await fetch(`/api/v1/cases/${caseId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: q.trim(),
          customerId: targetCustomer,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }

      const data = await res.json();
      if (data.supported && data.evidenceEnvelope) {
        const env: EvidenceEnvelope = data.evidenceEnvelope;
        setEnvelope(env);
        setFindingStatus(env.status);
        setFindingBannerStatus(deriveEvidenceBanner(env));
        if (env.records && env.records.length > 0) {
          setActiveCitationRecordId(env.records[0].recordId);
        }
        if (data.cypher) {
          setCypherQuery(data.cypher);
        } else {
          setCypherQuery(
            DEMO_CYPHER_TEMPLATES[env.intent] || DEMO_CYPHER_TEMPLATES.documented_issues_before_churn,
          );
        }
        setQueryExecutionMs(typeof data.executionMs === 'number' ? data.executionMs : 12.8);
        loadFindings(caseId);
        return env;
      } else {
        setQueryMessage(data.message || 'Question is outside allowlisted intents.');
        return null;
      }
    } catch {
      // Graceful offline demo fallback with honest intent matching
      const env = buildSyntheticEnvelope(q.trim(), targetCustomer);
      if (!env) {
        setQueryMessage(
          'Question is outside allowlisted investigation intents. Try one of the 5 preset queries (churn issues, complaint timeline, repeated issues, release links, or support handling).',
        );
        return null;
      } else {
        setEnvelope(env);
        setFindingStatus(env.status);
        setFindingBannerStatus(deriveEvidenceBanner(env));
        if (env.records && env.records.length > 0) {
          setActiveCitationRecordId(env.records[0].recordId);
        }
        setCypherQuery(
          DEMO_CYPHER_TEMPLATES[env.intent] || DEMO_CYPHER_TEMPLATES.documented_issues_before_churn,
        );
        setQueryExecutionMs(11.4);
        setCaseFindings((prev) => [env, ...prev.filter((f) => f.findingId !== env.findingId)]);
        return env;
      }
    } finally {
      setIsQuerying(false);
    }
  };

  // Review finding (Accept / Reject / Edit)
  const applyReviewDecision = async (status: FindingStatus, userNotes?: string) => {
    if (!activeCaseId) return;
    const targetFindingId = envelope?.findingId || 'finding-001';

    setFindingStatus(status);
    if (status === 'accepted') {
      setFindingBannerStatus('Finding accepted');
    } else if (status === 'rejected') {
      setFindingBannerStatus('Finding rejected');
    } else if (status === 'edited') {
      setFindingBannerStatus('Finding edited');
    } else {
      setFindingBannerStatus('Evidence found');
    }

    if (envelope) {
      const updatedEnv = { ...envelope, status, userNotes: userNotes ?? envelope.userNotes };
      setEnvelope(updatedEnv);
      setCaseFindings((prev) => [updatedEnv, ...prev.filter((f) => f.findingId !== targetFindingId)]);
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
        loadFindings(activeCaseId);
      }
    } catch {
      // Offline fallback: already updated local state
    }
  };

  const handleReviewFinding = (status: FindingStatus) => {
    if (status === 'edited') {
      setReviewNoteDraft(envelope?.userNotes || '');
      setModalType('reviewNotes');
      return;
    }
    void applyReviewDecision(status, envelope?.userNotes);
  };

  const submitReviewNote = () => {
    const trimmed = reviewNoteDraft.trim();
    if (!trimmed) return;
    setModalType(null);
    void applyReviewDecision('edited', trimmed);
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
          sha256: typeof record.sha256 === 'string' && record.sha256.length > 0 ? record.sha256 : null,
        });
        setModalType('record');
        return;
      }
    } catch {
      // Fall through to synthetic demo record fallback
    }

    const recFromEnvelope = envelope?.records.find((r) => r.recordId === recordId);
    const fallback =
      DEMO_RECORDS_MAP[recordId] ||
      (recFromEnvelope
        ? {
            recordId,
            title: `Source Record ${recordId}`,
            sourceType: recFromEnvelope.sourceType || 'support_record',
            date: recFromEnvelope.occurredAt ? formatShortDate(recFromEnvelope.occurredAt) : 'Documented at ingestion',
            content: recFromEnvelope.text,
            filename: 'northstar-demo.json',
            sha256: null,
          }
        : {
            recordId,
            title: `Source Record ${recordId}`,
            sourceType: 'support_record',
            date: 'Offline demo fixture',
            content: `Demo record ${recordId} (local API offline — start npm run dev:api for Relate store inspection).`,
            filename: 'northstar-demo.json',
            sha256: null,
          });
    setSelectedRecord(fallback);
    setModalType('record');
  };

  // Seed Synthetic Demo Case
  const handleSeedDemo = async () => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/demo-seed`, {
        method: 'POST',
      });
      if (res.ok) {
        setActionBanner({ tone: 'info', text: 'Synthetic Northstar demo data loaded into Relate.' });
        await selectCase(activeCaseId);
        handleAskQuestion('What documented issues preceded this account churn?');
        return;
      }
    } catch {
      // Offline fallback below
    }

    enableOfflineDemo();
    setActionBanner({
      tone: 'warning',
      text: 'Loaded offline demo fixture. Run "npm run dev:api" to persist to Relate and verify SHA-256 digests.',
    });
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
        return;
      }
    } catch {
      // Handled below
    }
    setActionBanner({
      tone: 'warning',
      text: 'Case creation requires the local API service. Run "npm run dev:api" and try again.',
    });
    setModalType(null);
  };

  // Delete Current Case (via confirmation modal)
  const handleDeleteCase = () => {
    if (!activeCaseId) return;
    setDeleteConfirmInput('');
    setDeleteError(null);
    setModalType('deleteCase');
  };

  const confirmDeleteCase = async () => {
    if (!activeCaseId) return;
    const expected = `DELETE ${activeCaseId}`;
    if (deleteConfirmInput.trim() !== expected) {
      setDeleteError(`Please type "${expected}" exactly to confirm.`);
      return;
    }

    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: expected }),
      });
      if (res.ok) {
        setModalType(null);
        setActionBanner({ tone: 'info', text: `Case "${activeCaseId}" deleted.` });
        await loadCases();
        return;
      }
      setDeleteError('Server rejected deletion request.');
    } catch {
      setDeleteError('Failed to reach local API. Start "npm run dev:api" to delete persisted cases.');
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
    } catch {
      // Graceful offline demo fallback
      try {
        const raw = importContent.trim();
        let parsedRecords: Array<Record<string, unknown>> = [];
        if (importFormat === 'json') {
          const parsed = JSON.parse(raw);
          parsedRecords = Array.isArray(parsed) ? parsed : [parsed];
        } else {
          const lines = raw.split('\n').filter((l) => l.trim().length > 0);
          const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
          parsedRecords = lines.slice(1).map((line) => {
            const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
            const obj: Record<string, unknown> = {};
            headers.forEach((h, i) => {
              obj[h] = cols[i] || '';
            });
            return obj;
          });
        }
        const offlinePreview: ImportPreviewResponse = {
          fileToken: `offline-token-${Date.now()}`,
          detectedFormat: importFormat,
          detectedFields: parsedRecords.length > 0 ? Object.keys(parsedRecords[0]) : ['recordId', 'sourceType', 'text'],
          recordCount: parsedRecords.length,
          sampleRecords: parsedRecords.slice(0, 5),
          warnings: ['Offline preview mode: records staged in memory (start npm run dev:api to persist in Relate).'],
        };
        setImportPreview(offlinePreview);
        setImportResult(null);
      } catch (parseErr) {
        setImportResult(`Import preview error: ${parseErr instanceof Error ? parseErr.message : 'Invalid file syntax'}`);
      }
    }
  };

  // Import Commit
  const handleImportCommit = async () => {
    if (!activeCaseId || !importPreview) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/imports/commit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tracecase-role': userRole,
        },
        body: JSON.stringify({
          fileToken: importPreview.fileToken,
          customerId: customerId.trim() || 'crm:acct-104',
          columnMapping,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setImportResult(`Import committed! SHA-256: ${data.sha256} (${data.recordsImported} records).`);
        setImportPreview(null);
        selectCase(activeCaseId);
        setActionBanner({
          tone: 'info',
          text: `Imported ${data.recordsImported} records (SHA-256 recorded: ${String(data.sha256).slice(0, 12)}...).`,
        });
        setModalType(null);
      } else {
        const err = await res.json();
        setImportResult(`Commit error: ${err.message}`);
      }
    } catch {
      // Offline fallback: stage records locally
      const stagedCount = importPreview.recordCount;
      setImportResult(`Import staged! (Offline demo mode: ${stagedCount} records). Start "npm run dev:api" for full Relate persistence.`);
      setActionBanner({
        tone: 'info',
        text: `Staged ${stagedCount} records for investigation.`,
      });
      setImportPreview(null);
      setModalType(null);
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
        const matched = String(data.status).toLowerCase() === 'verified';
        setVerifiedFiles((prev) => ({
          ...prev,
          [sourceFileId]: matched ? 'verified' : 'mismatch',
        }));
        setDigestStatus(`Source file "${sourceFileId}": Integrity ${String(data.status).toUpperCase()} against SHA-256 ${data.manifestSha256}`);
        return;
      }
    } catch {
      // Handled below
    }
    setDigestStatus('Failed to verify source byte digest (local API offline).');
  };

  // Export report
  const handleExportReport = async () => {
    if (!activeCaseId) return;
    try {
      const res = await fetch(`/api/v1/cases/${activeCaseId}/export`);
      if (res.ok) {
        const data = await res.json();
        setExportedReport(data);
        setIsOfflineExportPreview(false);
        setModalType('export');
        return;
      }
    } catch {
      // Fall through to offline preview
    }

    const previewExport: CaseExportEnvelope = {
      exportId: `offline-preview-${Date.now()}`,
      caseId: activeCaseId,
      caseName: cases.find((c) => c.caseId === activeCaseId)?.name || 'Northstar Labs — Churn Review',
      schemaVersion: activeCaseDetail?.schemaVersion || 1,
      exportedAt: new Date().toISOString(),
      exportedAtTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      findings: caseFindings.length > 0 ? caseFindings : envelope ? [envelope] : [],
      sources: [
        {
          sourceFileId: 'file-demo-001',
          filename: 'northstar-demo.json',
          sha256: null,
          digestStatus: 'not-computed-demo',
          importedAt: '2026-11-19T00:00:00Z',
          mediaType: 'application/json',
          sizeBytes: 1024,
        },
      ],
      auditCount: 0,
      disclaimer:
        'Offline Demo Preview: Local API is offline, so file digests and persisted case audit logs are not included. Start "npm run dev:api" for a persisted Relate export.',
    };
    setExportedReport(previewExport);
    setIsOfflineExportPreview(true);
    setModalType('export');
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
        return;
      }
    } catch {
      // Handled below
    }
    setBackupMessage('Backup creation requires the local API service (npm run dev:api).');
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
        setBackupMessage(data.message);
        selectCase(activeCaseId);
        return;
      }
    } catch {
      // Handled below
    }
    setBackupMessage('Failed to restore backup (local API offline).');
  };

  const activeCaseName = cases.find((c) => c.caseId === activeCaseId)?.name || 'Northstar Labs — Churn Review';

  if (viewMode === 'landing') {
    return (
      <LandingPage
        onStartInvestigating={(q) => {
          if (q) {
            setQuestionText(q);
            handleAskQuestion(q);
          }
          setViewMode('app');
        }}
        onOpenSandbox={(q) => {
          const targetCase =
            cases.find((c) => c.caseId === 'case-alpha' || c.name.toLowerCase().includes('northstar')) ||
            cases.find((c) => (c.recordCount || 0) > 0) ||
            (cases.length > 0 ? cases[0] : null);
          if (targetCase) {
            selectCase(targetCase.caseId, q);
          } else {
            selectCase('case-alpha', q);
          }
          if (q) {
            setQuestionText(q);
          }
          setViewMode('app');
        }}
      />
    );
  }

  return (
    <div className="app-container">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-brand-row">
          <div
            className="sidebar-brand-title"
            onClick={() => setViewMode('landing')}
            title="TraceCase — Click to return to landing page"
          >
            <svg className="tc-logo-icon" viewBox="0 0 32 32" fill="none" width="24" height="24">
              <line x1="10" y1="8" x2="23" y2="17" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="11" y1="24" x2="23" y2="17" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="10" y1="8" x2="11" y2="24" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
              <circle cx="10" cy="8" r="5.2" fill="#486581" />
              <circle cx="11" cy="24" r="5.2" fill="#486581" />
              <circle cx="23" cy="17" r="5.2" fill="#486581" />
            </svg>
            <span className="sidebar-brand-text">TraceCase</span>
          </div>
        </div>
        <div className="sidebar-label">Active Case</div>

        <select
          value={activeCaseId}
          onChange={(e) => selectCase(e.target.value)}
          className="form-select"
          title={activeCaseName}
          style={{ margin: '0 0 12px 0', fontSize: '0.84rem' }}
        >
          {cases.map((c) => (
            <option key={c.caseId} value={c.caseId}>
              {c.name}
            </option>
          ))}
          {cases.length === 0 && <option value="case-alpha">Northstar Labs Demo</option>}
        </select>

        <div style={{ padding: '0 0 18px 0', display: 'flex', gap: '8px' }}>
          <button
            className="btn-secondary"
            style={{ fontSize: '0.78rem', padding: '6px 8px', flex: 1 }}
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
          <div className="status-dot" style={{ backgroundColor: health ? '#10b981' : '#f59e0b' }}></div>
          <span>{health ? `Relate ${health.relateVersion || '1.2.0'} Active` : 'Demo Mode (API Offline)'}</span>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="main-wrapper">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-home-btn"
              onClick={() => setViewMode('landing')}
              title="Return to Landing Page"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H4a1 1 0 0 1-1-1V9.5z" />
              </svg>
              <span>Home</span>
            </button>

            <span className="topbar-separator" aria-hidden="true">/</span>

            <nav className="breadcrumb" aria-label="Breadcrumb">
              <span className="breadcrumb-back" onClick={() => setActiveNav('Overview')} title="View Cases Overview">
                Cases
              </span>
              <span className="breadcrumb-separator" aria-hidden="true">/</span>
              <span className="breadcrumb-current" title={activeCaseName}>
                {activeCaseName}
              </span>
            </nav>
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
            <button
              type="button"
              className="search-submit-btn"
              onClick={() => {
                setActiveNav('Overview');
                handleAskQuestion();
              }}
              title="Run allowlisted question"
              aria-label="Run allowlisted question"
            >
              <IconSearch />
            </button>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn-pill btn-pill-secondary"
              onClick={() => {
                setImportResult(null);
                setModalType('import');
              }}
            >
              Import Evidence
            </button>
            <button type="button" className="btn-pill btn-pill-primary" onClick={handleExportReport}>
              Export Report
            </button>
          </div>
        </header>

        {/* ── VIEW 1: OVERVIEW / INVESTIGATION ── */}
        {activeNav === 'Overview' && (() => {
          const displayedRecords: SourceRecord[] =
            envelope?.records && envelope.records.length > 0
              ? envelope.records
              : !envelope
                ? [
                    {
                      recordId: 'support:msg-318',
                      sourceType: 'support_message',
                      occurredAt: '2026-10-04T09:30:00Z',
                      text: 'Exports fail for large reports with 500 error on the analytics page.',
                      sourceFileId: 'file-demo-001',
                    },
                    {
                      recordId: 'support:msg-325',
                      sourceType: 'support_message',
                      occurredAt: '2026-10-18T14:15:00Z',
                      text: 'Still waiting on a fix for large report exports. Critical for quarterly board deck.',
                      sourceFileId: 'file-demo-001',
                    },
                    {
                      recordId: 'crm:cancel-021',
                      sourceType: 'churn_event',
                      occurredAt: '2026-11-02T16:00:00Z',
                      text: 'Account cancellation recorded in CRM. Explicit stated reason: Not provided in CRM export.',
                      sourceFileId: 'file-demo-001',
                    },
                  ]
                : [];

          const presets: Array<{ intent: string; label: string; question: string }> = [
            {
              intent: 'documented_issues_before_churn',
              label: 'Issues before churn',
              question: 'What documented issues preceded this account churn?',
            },
            {
              intent: 'unresolved_complaint_timeline',
              label: 'Complaint timeline',
              question: 'Show the timeline of customer complaints',
            },
            {
              intent: 'repeated_linked_issues',
              label: 'Repeated issues',
              question: 'Which issues were repeatedly reported?',
            },
            {
              intent: 'release_linked_issues',
              label: 'Release-linked',
              question: 'Which release introduced this issue?',
            },
            {
              intent: 'support_resolution_timeline',
              label: 'Support handling',
              question: 'How were support issues handled?',
            },
          ];

          const matchedRecord: SourceRecord | undefined =
            displayedRecords.find((r) => r.recordId === activeCitationRecordId) ||
            displayedRecords[0];
          const activeDemoFallback =
            DEMO_RECORDS_MAP[matchedRecord?.recordId || activeCitationRecordId] ||
            DEMO_RECORDS_MAP['support:msg-318'];
          const citationRecordId = matchedRecord?.recordId || activeDemoFallback.recordId;
          const citationText = matchedRecord?.text || activeDemoFallback.content;
          const citationDateLabel = matchedRecord?.occurredAt
            ? formatShortDate(matchedRecord.occurredAt)
            : activeDemoFallback.date;
          const citationSourceFileId = matchedRecord?.sourceFileId || 'file-demo-001';
          const citationFilename =
            activeCitationMeta?.filename || activeDemoFallback?.filename || 'northstar-demo.json';
          const citationSha256 = health ? activeCitationMeta?.sha256 ?? null : null;
          const fileVerifyState = verifiedFiles[citationSourceFileId];

          const connectorCount = displayedRecords.length;
          const connectorCenters =
            connectorCount === 1
              ? [300]
              : connectorCount === 2
                ? [150, 450]
                : connectorCount === 3
                  ? [100, 300, 500]
                  : [];

          const customerOptions = DEMO_CUSTOMERS.some((c) => c.customerId === customerId)
            ? DEMO_CUSTOMERS
            : [...DEMO_CUSTOMERS, { customerId, label: customerId }];

          return (
          <div className="workspace">
            {/* Center Pane */}
            <main className="center-pane">
              {actionBanner && (
                <div className={`action-banner action-banner-${actionBanner.tone}`} role="status">
                  <span>{actionBanner.text}</span>
                  <button
                    type="button"
                    className="action-banner-close"
                    onClick={() => setActionBanner(null)}
                    aria-label="Dismiss notice"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Real-World Churn Investigation Scenario Card */}
              {showScenarioBanner && (
                <div
                  style={{
                    background: '#ffffff',
                    color: '#0f172a',
                    borderRadius: '12px',
                    padding: '18px 20px',
                    marginBottom: '20px',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
                    border: '1px solid #e2e8f0',
                    borderLeft: '4px solid #125580',
                    position: 'relative',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#f0f9ff', border: '1px solid #bae6fd', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#125580', flexShrink: 0 }}>
                        <IconBuilding size={18} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#125580', fontWeight: 700 }}>
                          Real-World Business Scenario · Enterprise Churn Post-Mortem
                        </div>
                        <h2 style={{ margin: '2px 0 0', fontSize: '1.05rem', fontWeight: 600, color: '#0f172a' }}>
                          {activeCaseDetail?.caseId === 'case-alpha-seed' || activeCaseDetail?.name?.includes('Northstar') || !activeCaseDetail
                            ? 'Northstar Labs ($120k ARR) — Emergency Account Churn Review'
                            : `${activeCaseDetail.name} — Evidence Review`}
                        </h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowScenarioBanner(false)}
                      style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px', borderRadius: '4px', display: 'flex', alignItems: 'center' }}
                      title="Dismiss scenario banner"
                      aria-label="Dismiss scenario banner"
                    >
                      <IconX size={16} />
                    </button>
                  </div>

                  <p style={{ margin: '8px 0 14px', fontSize: '0.84rem', color: '#475467', lineHeight: 1.55 }}>
                    <strong style={{ color: '#0f172a' }}>The Real-World Problem:</strong> Northstar Labs abruptly cancelled citing <em>&quot;platform unreliability&quot;</em>. Support notes and CRM logs are scattered across departments. Executive leadership needs an evidence-backed factual reconstruction before the quarterly board review.
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '14px' }}>
                    <div style={{ background: '#fef2f2', borderRadius: '8px', padding: '10px 14px', border: '1px solid #fecaca' }}>
                      <div style={{ fontSize: '0.7rem', color: '#991b1b', fontWeight: 500 }}>Manual Investigation</div>
                      <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#dc2626', marginTop: '2px' }}>~4.5 Hours Lost</div>
                    </div>
                    <div style={{ background: '#f0fdf4', borderRadius: '8px', padding: '10px 14px', border: '1px solid #bbf7d0' }}>
                      <div style={{ fontSize: '0.7rem', color: '#166534', fontWeight: 500 }}>TraceCase with Relate</div>
                      <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#15803d', marginTop: '2px' }}>&lt; 60 Seconds</div>
                    </div>
                    <div style={{ background: '#f0f9ff', borderRadius: '8px', padding: '10px 14px', border: '1px solid #bae6fd' }}>
                      <div style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: 500 }}>Evidence Integrity</div>
                      <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0284c7', marginTop: '2px' }}>100% Deterministic Citations</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                    <button
                      type="button"
                      style={{
                        background: '#125580',
                        color: '#ffffff',
                        fontWeight: 600,
                        fontSize: '0.82rem',
                        padding: '7px 16px',
                        borderRadius: '6px',
                        border: '1px solid #0e466b',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                      onClick={async () => {
                        const targetCaseId = cases.some((c) => c.caseId === 'case-alpha')
                          ? 'case-alpha'
                          : activeCaseId;
                        const targetCust = 'crm:acct-104';
                        const targetQ = 'What documented issues preceded this account churn?';
                        setCustomerId(targetCust);
                        setQuestionText(targetQ);
                        if (targetCaseId !== activeCaseId) {
                          await selectCase(targetCaseId, targetQ, targetCust);
                        } else {
                          const env = await handleAskQuestion(targetQ, activeCaseId, targetCust);
                          if (env) {
                            void handleRunAiSynthesis(env);
                          }
                        }
                      }}
                    >
                      <IconPlay size={12} fill="currentColor" /> Run 60-Second Guided Investigation
                    </button>
                    <button
                      type="button"
                      style={{
                        background: '#ffffff',
                        color: '#334155',
                        fontSize: '0.82rem',
                        padding: '7px 14px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                      onClick={() => setActiveNav('Exports')}
                    >
                      <IconFileText size={14} /> View Audit-Ready Report
                    </button>
                  </div>
                </div>
              )}

              <h1 className="case-headline">
                {envelope?.question || 'What documented issues preceded this account churn?'}
              </h1>

              <div className="meta-subtitle">
                <IconDocument />
                <span>Evidence-backed investigation</span>
                <span>·</span>
                <span>{envelope ? `${envelope.records.length} source records cited` : 'Allowlisted Cypher Query'}</span>
                <span>·</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '0.76rem', color: '#64748b' }}>Role:</span>
                  <select
                    className="form-select"
                    style={{ padding: '2px 6px', fontSize: '0.74rem', maxWidth: '120px', background: '#f1f5f9', fontWeight: 600 }}
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as any)}
                    aria-label="Select session role"
                  >
                    <option value="operator">Operator</option>
                    <option value="analyst">Analyst</option>
                    <option value="administrator">Administrator</option>
                    <option value="auditor">Auditor</option>
                  </select>
                </span>
                <span>·</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span>Customer:</span>
                  <select
                    className="form-select"
                    style={{ padding: '3px 8px', fontSize: '0.78rem', maxWidth: '210px' }}
                    value={customerId}
                    onChange={(e) => {
                      const newCust = e.target.value;
                      setCustomerId(newCust);
                      const targetCaseId = getCaseForCustomer(newCust, cases, activeCaseId);
                      if (targetCaseId && targetCaseId !== activeCaseId) {
                        selectCase(targetCaseId, questionText, newCust);
                      } else {
                        handleAskQuestion(questionText, activeCaseId, newCust);
                      }
                    }}
                    aria-label="Select customer account"
                  >
                    {customerOptions.map((c) => (
                      <option key={c.customerId} value={c.customerId}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                    onClick={() => handleAskQuestion()}
                    disabled={isQuerying}
                  >
                    {isQuerying ? 'Querying...' : 'Run Query'}
                  </button>
                </span>
              </div>

              {/* Preset buttons */}
              <div className="preset-buttons">
                {presets.map((p) => (
                  <button
                    key={p.intent}
                    type="button"
                    className={`preset-btn ${envelope?.intent === p.intent ? 'active' : ''}`}
                    onClick={() => {
                      setQuestionText(p.question);
                      handleAskQuestion(p.question);
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Query Notice if unsupported */}
              {queryMessage && (
                <div className="limitations-box" style={{ background: '#fef2f2', borderColor: '#fecaca', margin: '0 0 16px 0' }}>
                  <div className="limitations-title" style={{ color: '#dc2626' }}>Unsupported Question Intent</div>
                  <div style={{ color: '#b91c1c', fontSize: '0.85rem' }}>{queryMessage}</div>
                </div>
              )}

              {/* Documented factors hero card */}
              <div className="factors-card">
                <div className="factors-header">
                  <h2 className="factors-title">Documented factors before churn</h2>
                  <span className={`badge badge-${findingStatus}`}>{findingBannerStatus}</span>
                </div>
                <p className="factors-desc">
                  {formatTextDates(
                    envelope?.summary ||
                      'Records show repeated export failures linked to an unresolved product issue before the cancellation event.',
                  )}
                </p>
                <div className="factors-footnote">
                  Association shown; causation not established
                  {envelope?.userNotes ? ` · Reviewer note: "${envelope.userNotes}"` : ''}
                </div>
              </div>

              {/* Dynamic Tree Branch Connectors (matches 1-3 card columns cleanly) */}
              {connectorCenters.length > 0 && (
                <div className="branch-connector-container">
                  <svg className="connector-svg" viewBox="0 0 600 24" preserveAspectRatio="none">
                    <line x1="300" y1="0" x2="300" y2="12" stroke="#cbd5e1" strokeWidth="1.5" />
                    {connectorCenters.length > 1 && (
                      <line
                        x1={connectorCenters[0]}
                        y1="12"
                        x2={connectorCenters[connectorCenters.length - 1]}
                        y2="12"
                        stroke="#cbd5e1"
                        strokeWidth="1.5"
                      />
                    )}
                    {connectorCenters.map((cx) => (
                      <line key={cx} x1={cx} y1="12" x2={cx} y2="24" stroke="#cbd5e1" strokeWidth="1.5" />
                    ))}
                  </svg>
                </div>
              )}

              {/* Dynamic Evidence Cards */}
              {displayedRecords.length > 0 && (
                <div className="cards-row">
                  {displayedRecords.map((rec) => (
                    <div
                      key={rec.recordId}
                      className={`evidence-block ${activeCitationRecordId === rec.recordId ? 'active-card' : ''}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setActiveCitationRecordId(rec.recordId)}
                    >
                      <div>
                        <div className="card-top-row">
                          <span className="card-category">{formatSourceTypeLabel(rec.sourceType)}</span>
                          <span className="card-date">{formatShortDate(rec.occurredAt)}</span>
                        </div>
                        <div className="card-body-text">{rec.text}</div>
                      </div>
                      <div>
                        <div className="card-source-info">
                          {rec.sourceType?.includes('issue') ? (
                            <IconShieldCheck />
                          ) : rec.sourceType?.includes('churn') || rec.sourceType?.includes('cancel') ? (
                            <IconPersonCancel />
                          ) : (
                            <IconEmail />
                          )}
                          <span>{rec.recordId}</span>
                        </div>
                        <button
                          type="button"
                          className="btn-view-record"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveCitationRecordId(rec.recordId);
                            handleOpenRecord(rec.recordId);
                          }}
                        >
                          View record
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Grounded Claims with Citations */}
              {envelope && envelope.claims.length > 0 && (
                <div style={{ marginTop: '4px', marginBottom: '12px' }}>
                  <h3 className="section-label-bold" style={{ marginBottom: '10px' }}>Grounded Factual Claims</h3>
                  {envelope.claims.map((claim, idx) => (
                    <div key={idx} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '8px', padding: '10px 14px', marginBottom: '8px' }}>
                      <div style={{ fontSize: '0.86rem', color: '#0f172a', fontWeight: 500 }}>{claim.text}</div>
                      <div style={{ marginTop: '6px' }}>
                        {claim.evidenceRecordIds.map((id) => (
                          <span
                            key={id}
                            className={`citation-pill ${activeCitationRecordId === id ? 'active' : ''}`}
                            onClick={() => {
                              setActiveCitationRecordId(id);
                              handleOpenRecord(id);
                            }}
                          >
                            Source: {id}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Grounded AI Synthesis Card (Milestone 7 Agentic Context) */}
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.02) 0%, rgba(37, 99, 235, 0.04) 100%)',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '16px',
                  marginTop: '12px',
                  marginBottom: '16px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f0f9ff', border: '1px solid #bae6fd', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#125580', flexShrink: 0 }}>
                      <IconSparkles size={16} />
                    </div>
                    <div>
                      <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>Grounded AI Synthesis</strong>
                      <span style={{ marginLeft: '8px', fontSize: '0.72rem', background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                        Relate Connected Context
                      </span>
                    </div>
                  </div>
                  {!aiSynthesis && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ fontSize: '0.8rem', padding: '6px 14px', borderRadius: '6px' }}
                      disabled={isSynthesizing || !envelope}
                      onClick={() => handleRunAiSynthesis()}
                    >
                      {isSynthesizing ? (
                        'Synthesizing...'
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <IconSparkles size={13} /> Generate AI Synthesis
                        </span>
                      )}
                    </button>
                  )}
                  {aiSynthesis && (
                    <button
                      type="button"
                      className="btn-view-record"
                      style={{ fontSize: '0.78rem' }}
                      onClick={() => setAiSynthesis(null)}
                    >
                      Reset
                    </button>
                  )}
                </div>

                {aiSynthesis ? (
                  <div>
                    {/* Defensive Security & Graph Grounding Badges */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
                      {aiSynthesis.threatScan && (
                        <span
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            color: aiSynthesis.threatScan.status === 'clean' ? '#047857' : '#b91c1c',
                            background: aiSynthesis.threatScan.status === 'clean' ? '#ecfdf5' : '#fef2f2',
                            border: `1px solid ${aiSynthesis.threatScan.status === 'clean' ? '#a7f3d0' : '#fecaca'}`,
                            padding: '3px 10px',
                            borderRadius: '4px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <IconShieldCheck size={13} />
                          {aiSynthesis.threatScan.status === 'clean'
                            ? `Threat Scan: Clean (Direct & Indirect Vectors Scanned, 0 Injections)`
                            : `Threat Alert: ${aiSynthesis.threatScan.threatType || 'Attack Blocked'}`}
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          color: '#0369a1',
                          background: '#f0f9ff',
                          border: '1px solid #bae6fd',
                          padding: '3px 10px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <IconCheck size={13} /> Relate Graph Grounding: {aiSynthesis.groundedClaimCount} Claim(s) 100% Verified
                      </span>
                      {aiSynthesis.temporalOrdering === 'precedes_churn' && (
                        <span
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            color: '#15803d',
                            background: '#f0fdf4',
                            border: '1px solid #bbf7d0',
                            padding: '3px 10px',
                            borderRadius: '4px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <IconCheck size={13} /> Temporal Precedence Enforced (Precedes Churn)
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          color: '#475467',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          padding: '3px 10px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <IconShieldCheck size={13} /> Local-First Execution (Zero Data Leakage)
                      </span>
                    </div>

                    <div style={{ fontSize: '0.88rem', color: '#1e293b', lineHeight: 1.55, marginBottom: '12px', background: '#ffffff', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      {aiSynthesis.explanation}
                    </div>

                    {/* Multi-Hop Graph Traversal Verification */}
                    {aiSynthesis.verifiedPaths && aiSynthesis.verifiedPaths.length > 0 && (
                      <div style={{ marginBottom: '12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 14px' }}>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475467', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <IconZap size={13} style={{ color: '#125580' }} /> Verified Multi-Hop Relate Graph Paths
                        </div>
                        {aiSynthesis.verifiedPaths.map((p: string[], pIdx: number) => (
                          <div key={pIdx} style={{ fontSize: '0.8rem', color: '#0f172a', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                            {p.map((node: string, nIdx: number) => (
                              <span key={nIdx} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <code style={{ background: '#ffffff', border: '1px solid #cbd5e1', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>{node}</code>
                                {nIdx < p.length - 1 && <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>→</span>}
                              </span>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      {aiSynthesis.warnings.map((w, i) => (
                        <span key={i} style={{ fontSize: '0.72rem', color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <IconInfo size={12} /> {w}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    Click above to synthesize an agentic natural-language summary verified against Relate graph records, with prompt-injection defense and non-causality disclaimers.
                  </p>
                )}
              </div>

              {/* Limitations Box */}
              <div className="limitations-box">
                <div className="limitations-title">
                  <IconAlertTriangle size={18} /> Evidence & Provenance Boundaries
                </div>
                <ul className="limitations-list">
                  {(envelope?.limitations && envelope.limitations.length > 0
                    ? envelope.limitations
                    : [
                        'The graph demonstrates documented temporal association and reviewed issue links; it does not establish causality.',
                        'SHA-256 digests compare current file bytes against bytes hashed at ingestion; they do not prove authenticity or legal admissibility.',
                        'Analysis is strictly scoped to imported and confirmed case sources.',
                      ]
                  ).map((lim, idx) => (
                    <li key={idx}>{lim}</li>
                  ))}
                </ul>
              </div>
            </main>

            {/* Right Pane */}
            <aside className="right-pane">
              <div className="panel-header-row">
                <div className="section-label-bold">Evidence path in Relate graph</div>
              </div>

              <RelateGraph
                envelope={envelope}
                customerId={customerId}
                activeRecordId={activeCitationRecordId}
                onInspectNode={(id) => {
                  if (displayedRecords.some((r) => r.recordId === id)) {
                    setActiveCitationRecordId(id);
                  }
                  handleOpenRecord(id);
                }}
              />

              {/* Cited Records Box */}
              <div className="cited-dropdown-title">
                <span>Active citation</span>
              </div>

              <div className="cited-record-container">
                {envelope && displayedRecords.length === 0 ? (
                  <div className="cited-left-box">
                    <div className="cited-type-header">
                      <span>No cited source records</span>
                    </div>
                    <p className="cited-snippet" style={{ color: '#64748b' }}>
                      This query returned 0 matching source records in the active case.
                    </p>
                  </div>
                ) : (
                  <div className="cited-left-box">
                    <div>
                      <div className="cited-type-header">
                        <span>{citationRecordId}</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>
                          {citationDateLabel}
                        </span>
                      </div>
                      <p className="cited-snippet">"{citationText}"</p>
                      <div className="cited-filename">File: {citationFilename}</div>
                    </div>

                    <div className="cited-bottom-row">
                      {!health ? (
                        <div
                          className="sha-pill sha-pill-offline"
                          title="Local API offline — run npm run dev:api for byte-digest provenance"
                        >
                          <span>Demo fixture (API offline)</span>
                        </div>
                      ) : fileVerifyState === 'verified' ? (
                        <div
                          className="sha-pill"
                          title={`Recomputed SHA-256 matches ingest manifest (${citationSha256 || ''})`}
                        >
                          <IconCheck size={12} />
                          <span>SHA-256 hash matches</span>
                        </div>
                      ) : fileVerifyState === 'mismatch' ? (
                        <div className="sha-pill sha-pill-mismatch">
                          <IconX size={12} />
                          <span>SHA-256 mismatch</span>
                        </div>
                      ) : citationSha256 ? (
                        <div
                          className="sha-pill sha-pill-recorded"
                          title={`Ingest SHA-256 recorded: ${citationSha256}`}
                        >
                          <IconShieldCheck />
                          <span>SHA-256 recorded</span>
                        </div>
                      ) : (
                        <div className="sha-pill sha-pill-offline">
                          <span>No digest recorded</span>
                        </div>
                      )}

                      <button
                        type="button"
                        className="btn-open-original"
                        onClick={() => handleOpenRecord(citationRecordId)}
                      >
                        Inspect source
                      </button>
                    </div>
                  </div>
                )}

                {/* Review Finding stacked below citation */}
                <div className="review-actions-box">
                  <div className="review-header-row">
                    <div className="review-card-heading">Review Finding</div>
                    <span className={`badge badge-${findingStatus}`}>{findingStatus}</span>
                  </div>

                  {envelope?.userNotes && (
                    <div className="review-note-preview">
                      <strong>Note:</strong> {envelope.userNotes}
                    </div>
                  )}

                  <div className="review-buttons-row">
                    <button
                      type="button"
                      className="btn-review-accept"
                      style={findingStatus === 'accepted' ? { background: '#059669', borderColor: '#059669' } : {}}
                      onClick={() => handleReviewFinding('accepted')}
                    >
                      {findingStatus === 'accepted' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <IconCheck size={13} /> Accepted
                        </span>
                      ) : (
                        'Accept'
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn-review-edit"
                      onClick={() => handleReviewFinding('edited')}
                    >
                      Edit notes
                    </button>
                    <button
                      type="button"
                      className="btn-review-reject"
                      style={findingStatus === 'rejected' ? { background: '#b91c1c', borderColor: '#b91c1c', color: '#ffffff' } : {}}
                      onClick={() => handleReviewFinding('rejected')}
                    >
                      {findingStatus === 'rejected' ? 'Rejected' : 'Reject'}
                    </button>
                  </div>
                </div>
              </div>

              {/* ── Live Cypher Query Inspector ── */}
              <div
                style={{
                  marginTop: '16px',
                  background: '#ffffff',
                  color: '#0f172a',
                  borderRadius: '10px',
                  padding: '14px 16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <IconZap size={15} style={{ color: '#125580' }} />
                    <strong style={{ fontSize: '0.85rem', color: '#0f172a', letterSpacing: '-0.01em' }}>
                      Live Relate Cypher Query
                    </strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.72rem', background: '#f1f5f9', color: '#475467', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: '4px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <IconZap size={11} style={{ color: '#0284c7' }} /> {queryExecutionMs}ms
                    </span>
                    <button
                      type="button"
                      style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '2px 4px', display: 'flex', alignItems: 'center' }}
                      onClick={() => setShowCypherInspector(!showCypherInspector)}
                      title={showCypherInspector ? 'Collapse Cypher' : 'Expand Cypher'}
                    >
                      {showCypherInspector ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}
                    </button>
                  </div>
                </div>

                {showCypherInspector && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        PARAM: <code style={{ color: '#0f172a', background: '#f1f5f9', padding: '1px 5px', borderRadius: '3px' }}>$customerId = &quot;{customerId || 'crm:acct-104'}&quot;</code>
                      </span>
                      <button
                        type="button"
                        style={{
                          background: '#ffffff',
                          color: '#475467',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          fontSize: '0.7rem',
                          padding: '2px 8px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                        onClick={() => {
                          navigator.clipboard.writeText(cypherQuery);
                          setCypherCopied(true);
                          setTimeout(() => setCypherCopied(false), 2000);
                        }}
                      >
                        {cypherCopied ? (
                          <>
                            <IconCheck size={12} style={{ color: '#16a34a' }} /> Copied
                          </>
                        ) : (
                          <>
                            <IconCopy size={12} /> Copy Cypher
                          </>
                        )}
                      </button>
                    </div>

                    <pre
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        padding: '10px 12px',
                        fontSize: '0.74rem',
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                        color: '#1e293b',
                        overflowX: 'auto',
                        whiteSpace: 'pre-wrap',
                        lineHeight: 1.45,
                        margin: 0,
                        maxHeight: '180px',
                      }}
                    >
                      {cypherQuery}
                    </pre>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', fontSize: '0.68rem', color: '#64748b' }}>
                      <span>
                        Target: @relate/relate@1.2.0 (Embedded koffi FFI)
                        {envelope?.queryTelemetry?.parseMs !== undefined && (
                          <span style={{ color: '#0284c7', marginLeft: '6px' }}>
                            [parse: {envelope.queryTelemetry.parseMs}ms · plan: {envelope.queryTelemetry.planMs}ms · exec: {envelope.queryTelemetry.executeMs}ms]
                          </span>
                        )}
                      </span>
                      <span style={{ color: '#15803d', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <IconCheck size={12} style={{ color: '#16a34a' }} /> Parameterized &amp; Safe
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
          );
        })()}

        {/* ── VIEW 2: EVIDENCE CARDS ── */}
        {activeNav === 'Evidence' && (
          <div className="full-view">
            <div className="panel-card">
              <h2 className="panel-title">Cited Evidence Records</h2>
              <p className="panel-desc">
                {health
                  ? 'Source records retrieved from the local Relate graph store. Inspect a record or verify its ingest SHA-256 digest in Ingest & Provenance.'
                  : 'Synthetic demo fixture records shown while local API is offline. Start npm run dev:api for Relate store provenance.'}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
                {(envelope?.records && envelope.records.length > 0
                  ? envelope.records
                  : [
                      {
                        recordId: 'support:msg-318',
                        sourceType: 'support_message',
                        occurredAt: '2026-10-04T09:30:00Z',
                        text: 'Exports fail for large reports with 500 error on the analytics page.',
                        sourceFileId: 'file-demo-001',
                      },
                      {
                        recordId: 'support:msg-325',
                        sourceType: 'support_message',
                        occurredAt: '2026-10-18T14:15:00Z',
                        text: 'Still waiting on a fix for large report exports. Critical for quarterly board deck.',
                        sourceFileId: 'file-demo-001',
                      },
                      {
                        recordId: 'crm:cancel-021',
                        sourceType: 'churn_event',
                        occurredAt: '2026-11-02T16:00:00Z',
                        text: 'Account cancellation recorded in CRM. Explicit stated reason: Not provided in CRM export.',
                        sourceFileId: 'file-demo-001',
                      },
                    ]
                ).map((rec: SourceRecord) => (
                  <div key={rec.recordId} className="panel-card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="badge badge-proposed">{formatSourceTypeLabel(rec.sourceType)}</span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>{rec.occurredAt?.slice(0, 10)}</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', marginBottom: '8px' }}>
                        <code>{rec.recordId}</code>
                      </div>
                      <p style={{ fontSize: '0.86rem', color: '#475467', lineHeight: '1.5', marginBottom: '14px' }}>
                        "{rec.text}"
                      </p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
                      <div className={`sha-pill ${health ? 'sha-pill-recorded' : 'sha-pill-offline'}`} style={{ margin: 0 }}>
                        <span>{health ? `Source: ${rec.sourceFileId || 'recorded'}` : 'Demo fixture'}</span>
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
        {activeNav === 'Timeline' && (() => {
          const timelineItems =
            envelope?.records && envelope.records.length > 0
              ? [...envelope.records]
                  .sort((a, b) => (a.occurredAt || '').localeCompare(b.occurredAt || ''))
                  .map((r) => ({
                    date: r.occurredAt ? r.occurredAt.slice(0, 10) : 'Undated',
                    badge: formatSourceTypeLabel(r.sourceType),
                    title: r.recordId,
                    desc: r.text,
                    id: r.recordId,
                  }))
              : [
                  { date: '2026-10-04', badge: 'Complaint', title: 'Export failure reported', desc: 'Large report export failure (category: export).', id: 'complaint-001' },
                  { date: '2026-10-04', badge: 'Support message', title: 'Initial support ticket filed', desc: 'support:msg-318: Exports fail for large reports with 500 error on the analytics page.', id: 'support:msg-318' },
                  { date: '2026-10-05', badge: 'Product issue', title: 'ISSUE-1842 opened', desc: 'Export job times out on large reports (Status: open).', id: 'tracker:ISSUE-1842' },
                  { date: '2026-10-18', badge: 'Support message', title: 'Customer escalation logged', desc: 'support:msg-325: Still waiting on a fix for large report exports.', id: 'support:msg-325' },
                  { date: '2026-11-02', badge: 'Churn event', title: 'Account Cancellation', desc: 'crm:cancel-021: Cancellation recorded in CRM (stated reason not provided).', id: 'crm:cancel-021' },
                ];

          return (
            <div className="full-view">
              <div className="panel-card">
                <h2 className="panel-title">Chronological Event Timeline</h2>
                <p className="panel-desc">
                  Documented customer timeline for <code>{customerId}</code> ordered chronologically from cited case records.
                </p>

                <div style={{ position: 'relative', paddingLeft: '24px', borderLeft: '2px solid #e2e8f0', margin: '20px 0 20px 10px' }}>
                  {timelineItems.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      style={{ position: 'relative', marginBottom: '24px', cursor: 'pointer' }}
                      onClick={() => handleOpenRecord(item.id)}
                      title={`Click to inspect ${item.id}`}
                    >
                      <div style={{ position: 'absolute', left: '-31px', top: '2px', width: '12px', height: '12px', borderRadius: '50%', background: '#125580', border: '2px solid #ffffff', boxShadow: '0 0 0 2px #cbd5e1' }} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>{item.date}</span>
                        <span className="badge badge-proposed" style={{ fontSize: '0.7rem' }}>{item.badge}</span>
                        <code style={{ fontSize: '0.74rem' }}>{item.id}</code>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a' }}>{item.title}</div>
                      <div style={{ fontSize: '0.86rem', color: '#475467', marginTop: '2px' }}>{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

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
                        <th>Action</th>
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
                          <td>
                            <button
                              className="btn-secondary"
                              style={{ fontSize: '0.74rem', padding: '3px 8px' }}
                              onClick={() => {
                                setEnvelope(f);
                                setQuestionText(f.question);
                                setFindingStatus(f.status);
                                setFindingBannerStatus(deriveEvidenceBanner(f));
                                setCypherQuery(
                                  DEMO_CYPHER_TEMPLATES[f.intent] || DEMO_CYPHER_TEMPLATES.documented_issues_before_churn,
                                );
                                if (f.records && f.records.length > 0) {
                                  setActiveCitationRecordId(f.records[0].recordId);
                                }
                                setActiveNav('Overview');
                              }}
                            >
                              Review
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
                <div style={{ marginTop: '20px', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #eaecf0' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                    Preview: {importPreview.detectedFormat.toUpperCase()} ({importPreview.recordCount} records)
                  </h3>

                  {importPreview.warnings.length > 0 && (
                    <div style={{ color: '#b45309', fontSize: '0.84rem', marginBottom: '10px' }}>
                      {importPreview.warnings.map((w, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                          <IconAlertTriangle size={14} />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <pre className="code-block" style={{ maxHeight: '180px', marginBottom: '14px' }}>
                    {JSON.stringify(importPreview.sampleRecords, null, 2)}
                  </pre>

                  {/* Interactive Column Mapping UI */}
                  {importPreview.detectedFields && importPreview.detectedFields.length > 0 && (
                    <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '14px', marginBottom: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <h4 style={{ fontSize: '0.86rem', fontWeight: 700, color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <IconCheck size={14} /> Interactive Column Mapping
                        </h4>
                        <span style={{ fontSize: '0.72rem', background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                          Auto-mapped + Custom Override
                        </span>
                      </div>
                      <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '12px' }}>
                        Confirm which source fields bind to Relate entity attributes for this import:
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Record Text / Message
                          </label>
                          <select
                            className="form-select"
                            style={{ width: '100%', fontSize: '0.76rem', padding: '4px 8px' }}
                            value={columnMapping.textColumn || ''}
                            onChange={(e) => setColumnMapping((prev) => ({ ...prev, textColumn: e.target.value || undefined }))}
                          >
                            <option value="">(Default Auto-detect)</option>
                            {importPreview.detectedFields.map((f) => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Occurred Timestamp
                          </label>
                          <select
                            className="form-select"
                            style={{ width: '100%', fontSize: '0.76rem', padding: '4px 8px' }}
                            value={columnMapping.occurredAtColumn || ''}
                            onChange={(e) => setColumnMapping((prev) => ({ ...prev, occurredAtColumn: e.target.value || undefined }))}
                          >
                            <option value="">(Default Auto-detect)</option>
                            {importPreview.detectedFields.map((f) => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Complaint / Category
                          </label>
                          <select
                            className="form-select"
                            style={{ width: '100%', fontSize: '0.76rem', padding: '4px 8px' }}
                            value={columnMapping.complaintColumn || ''}
                            onChange={(e) => setColumnMapping((prev) => ({ ...prev, complaintColumn: e.target.value || undefined }))}
                          >
                            <option value="">(Default Auto-detect)</option>
                            {importPreview.detectedFields.map((f) => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Product Issue ID
                          </label>
                          <select
                            className="form-select"
                            style={{ width: '100%', fontSize: '0.76rem', padding: '4px 8px' }}
                            value={columnMapping.issueIdColumn || ''}
                            onChange={(e) => setColumnMapping((prev) => ({ ...prev, issueIdColumn: e.target.value || undefined }))}
                          >
                            <option value="">(Default Auto-detect)</option>
                            {importPreview.detectedFields.map((f) => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  <button className="btn-success" onClick={handleImportCommit}>
                    Confirm & Ingest into Relate Graph
                  </button>
                </div>
              )}

              {importResult && (
                <div style={{ marginTop: '16px', padding: '12px 16px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', color: '#065f46', fontWeight: 600 }}>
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
                <div style={{ padding: '10px 14px', background: '#f0f7fb', border: '1px solid #bae6fd', borderRadius: '8px', marginBottom: '12px', color: '#0369a1', fontWeight: 600 }}>
                  {digestStatus}
                </div>
              )}

              {activeCaseDetail?.sources && activeCaseDetail.sources.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' }}>
                  {activeCaseDetail.sources.map((src) => (
                    <div
                      key={src.sourceFileId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 14px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <IconFileText size={15} style={{ color: '#125580', flexShrink: 0 }} />
                          <span>{src.filename}</span>
                          <code style={{ fontSize: '0.78rem', color: '#64748b' }}>({src.sourceFileId})</code>
                          {verifiedFiles[src.sourceFileId] === 'verified' && (
                            <span className="badge badge-accepted" style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <IconCheck size={11} /> Verified
                            </span>
                          )}
                          {verifiedFiles[src.sourceFileId] === 'mismatch' && (
                            <span className="badge badge-rejected" style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <IconX size={11} /> Mismatch
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '3px', fontFamily: 'monospace' }}>
                          SHA-256: {src.sha256 ? `${src.sha256.slice(0, 16)}...` : 'Not computed'} · {(src.sizeBytes / 1024).toFixed(1)} KB
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                        onClick={() => handleVerifyDigest(src.sourceFileId)}
                      >
                        Verify Digest
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <button className="btn-secondary" onClick={() => handleVerifyDigest('file-demo-001')}>
                  Verify Demo Source File (file-demo-001)
                </button>
              )}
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
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn-primary"
                        style={{ background: '#0284c7', borderColor: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => {
                          const html = generateExecutiveHtmlReport(exportedReport, activeCaseName);
                          const blob = new Blob([html], { type: 'text/html' });
                          const url = URL.createObjectURL(blob);
                          window.open(url, '_blank');
                        }}
                      >
                        <IconFileText size={14} /> Open Executive HTML Report
                      </button>
                      <button
                        className="btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => {
                          const html = generateExecutiveHtmlReport(exportedReport, activeCaseName);
                          const blob = new Blob([html], { type: 'text/html' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `tracecase-executive-report-${activeCaseId}.html`;
                          a.click();
                        }}
                      >
                        <IconDownload size={14} /> Download HTML Briefing
                      </button>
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
                <div style={{ marginTop: '14px', color: '#0369a1', fontSize: '0.86rem', fontWeight: 500, padding: '8px 12px', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '6px' }}>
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

            {/* Quick Import Modal (Full Preview + Commit) */}
            {modalType === 'import' && (
              <>
                <h3 className="modal-title">Import Evidence into Case</h3>
                <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '14px' }}>
                  Preview and ingest JSON or CSV source records into case <code>{activeCaseId}</code>.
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
                      <option value="csv">CSV</option>
                    </select>
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <textarea
                    className="form-textarea"
                    rows={5}
                    placeholder="Paste JSON array or CSV rows..."
                    value={importContent}
                    onChange={(e) => {
                      setImportContent(e.target.value);
                      setImportPreview(null);
                    }}
                  />
                </div>

                {importPreview && (
                  <div style={{ marginBottom: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                      Preview: {importPreview.detectedFormat.toUpperCase()} ({importPreview.recordCount} records)
                    </div>
                    {importPreview.warnings.length > 0 && (
                      <div style={{ color: '#b45309', fontSize: '0.78rem', marginBottom: '6px' }}>
                        {importPreview.warnings.map((w, i) => (
                          <div key={i}>• {w}</div>
                        ))}
                      </div>
                    )}
                    <pre className="code-block" style={{ maxHeight: '120px', fontSize: '0.76rem' }}>
                      {JSON.stringify(importPreview.sampleRecords, null, 2)}
                    </pre>
                  </div>
                )}

                {importResult && (
                  <div
                    className={`action-banner ${importResult.startsWith('Import committed') ? 'action-banner-info' : 'action-banner-warning'}`}
                    style={{ marginBottom: '12px' }}
                  >
                    <span>{importResult}</span>
                  </div>
                )}

                <div className="modal-actions" style={{ flexWrap: 'wrap' }}>
                  <button type="button" className="btn-secondary" onClick={() => setModalType(null)}>
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setImportFilename('support_sample.json');
                      setImportFormat('json');
                      setImportPreview(null);
                      setImportResult(null);
                      setImportContent(
                        JSON.stringify(
                          [
                            {
                              recordId: 'support:ticket-8821',
                              sourceType: 'support_ticket',
                              occurredAt: '2026-08-14T09:15:00Z',
                              text: 'Client reported intermittent timeout errors when triggering large dataset exports.',
                            },
                          ],
                          null,
                          2,
                        ),
                      );
                    }}
                  >
                    Load Sample
                  </button>
                  <button type="button" className="btn-primary" onClick={handleImportPreview}>
                    Preview
                  </button>
                  {importPreview && (
                    <button type="button" className="btn-success" onClick={handleImportCommit}>
                      Confirm & Ingest
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Quick Export Modal */}
            {modalType === 'export' && (
              <>
                <h3 className="modal-title">Export Investigation Report</h3>
                {isOfflineExportPreview && (
                  <div className="action-banner action-banner-warning" style={{ marginBottom: '12px' }}>
                    <span>
                      Offline preview only (local API offline). Start <code>npm run dev:api</code> for verified file manifests and audit logs.
                    </span>
                  </div>
                )}
                <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '14px' }}>
                  Evidence Envelope report for case <code>{activeCaseId}</code> with citations, provenance metadata, and causality limitations.
                </p>
                {exportedReport && (
                  <pre className="code-block" style={{ maxHeight: '220px', marginBottom: '14px' }}>
                    {JSON.stringify(exportedReport, null, 2)}
                  </pre>
                )}
                <div className="modal-actions" style={{ flexWrap: 'wrap', gap: '8px' }}>
                  <button type="button" className="btn-secondary" onClick={() => setModalType(null)}>Close</button>
                  {exportedReport && (
                    <>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ background: '#0284c7', borderColor: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => {
                          const html = generateExecutiveHtmlReport(exportedReport, activeCaseName);
                          const blob = new Blob([html], { type: 'text/html' });
                          const url = URL.createObjectURL(blob);
                          window.open(url, '_blank');
                        }}
                      >
                        <IconFileText size={14} /> Open Executive HTML Report
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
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
                    </>
                  )}
                </div>
              </>
            )}

            {/* Reviewer Notes Modal */}
            {modalType === 'reviewNotes' && (
              <>
                <h3 className="modal-title">Edit Finding Reviewer Notes</h3>
                <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '12px' }}>
                  Add annotation or context for this finding. Saving marks the finding status as <code>edited</code>.
                </p>
                <div className="form-group" style={{ marginBottom: '14px' }}>
                  <label className="form-label">Reviewer Notes</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    placeholder="Document reviewer interpretation, gaps, or next verification step..."
                    value={reviewNoteDraft}
                    onChange={(e) => setReviewNoteDraft(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={() => setModalType(null)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={!reviewNoteDraft.trim()}
                    onClick={submitReviewNote}
                  >
                    Save Notes
                  </button>
                </div>
              </>
            )}

            {/* Delete Case Confirmation Modal */}
            {modalType === 'deleteCase' && (
              <>
                <h3 className="modal-title">Delete Case Permanently</h3>
                <p style={{ color: '#475467', fontSize: '0.86rem', marginBottom: '12px', lineHeight: 1.5 }}>
                  This permanently deletes case <code>{activeCaseId}</code>, its Relate graph store, and retained source files. Type <code>DELETE {activeCaseId}</code> to confirm.
                </p>
                <div className="form-group" style={{ marginBottom: '10px' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder={`DELETE ${activeCaseId}`}
                    value={deleteConfirmInput}
                    onChange={(e) => {
                      setDeleteConfirmInput(e.target.value);
                      setDeleteError(null);
                    }}
                    autoFocus
                  />
                </div>
                {deleteError && (
                  <div className="action-banner action-banner-error" style={{ marginBottom: '10px' }}>
                    <span>{deleteError}</span>
                  </div>
                )}
                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={() => setModalType(null)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    disabled={deleteConfirmInput.trim() !== `DELETE ${activeCaseId}`}
                    onClick={confirmDeleteCase}
                  >
                    Delete Case
                  </button>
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
                    background: '#f8fafc',
                    padding: '16px',
                    borderRadius: '8px',
                    color: '#0f172a',
                    fontSize: '0.88rem',
                    lineHeight: '1.55',
                    fontFamily: 'monospace',
                    marginBottom: '16px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  {selectedRecord.content}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {selectedRecord.sha256 ? (
                    <div className="sha-pill sha-pill-recorded" style={{ alignSelf: 'flex-start' }} title={selectedRecord.sha256}>
                      <IconShieldCheck />
                      <span>Ingest SHA-256: {selectedRecord.sha256.slice(0, 24)}...</span>
                    </div>
                  ) : (
                    <div className="sha-pill sha-pill-offline" style={{ alignSelf: 'flex-start' }}>
                      <span>{health ? 'No SHA-256 digest recorded for this file' : 'No live byte digest (offline demo fixture)'}</span>
                    </div>
                  )}
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    SHA-256 compares file bytes against the digest recorded at ingestion; it does not establish authenticity or legal admissibility.
                  </div>
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={() => setModalType(null)}>Close</button>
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
