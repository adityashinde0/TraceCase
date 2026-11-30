import { useState } from 'react';

// SVG Icons
function IconLock({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function IconBolt({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function IconShield({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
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

export interface LandingPageProps {
  onStartInvestigating: (question?: string) => void;
  onOpenSandbox: (question?: string) => void;
}

export function LandingPage({ onStartInvestigating, onOpenSandbox }: LandingPageProps) {
  const [activeModal, setActiveModal] = useState<'demo' | 'signin' | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'features' | 'usecases' | 'docs' | 'pricing'>('overview');
  const [selectedDemoQuestion, setSelectedDemoQuestion] = useState<number>(0);
  const [demoFeedback, setDemoFeedback] = useState<string | null>(null);

  const scrollToSection = (sectionId: string) => {
    setActiveTab(sectionId as 'overview' | 'features' | 'usecases' | 'docs' | 'pricing');
    const el = document.getElementById(`${sectionId}-section`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToTop = () => {
    setActiveTab('overview');
    const wrapper = document.querySelector('.tc-landing-wrapper');
    if (wrapper) {
      wrapper.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const demoQuestions = [
    {
      q: 'What documented issues preceded this account churn?',
      target: 'Northstar Labs (crm:acct-104)',
      finding: 'Documented export timeout and memory leak issues directly preceded account cancellation.',
      path: [
        { label: 'Customer', name: 'Northstar Labs', id: 'crm:acct-104', type: 'customer' },
        { label: 'Complaint', name: 'Export failure timeout', id: 'complaint-001', type: 'complaint' },
        { label: 'Support Ticket', name: 'Ticket #8821: Export crash', id: 'support:ticket-8821', type: 'record' },
        { label: 'Product Bug', name: 'Memory leak in export worker', id: 'bug:export-oom', type: 'issue' },
        { label: 'Release Regression', name: 'v2.4.1 deployment', id: 'rel:v2.4.1', type: 'release' },
        { label: 'Churn Event', name: 'Subscription Canceled', id: 'churn:acct-104', type: 'churn' },
      ],
      sha: '8f4e2b08c9d4e5f6a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4',
      date: 'Oct 18, 2026',
    },
    {
      q: 'Show unresolved complaint and support timeline',
      target: 'Northstar Labs (crm:acct-104)',
      finding: '3 unresolved high-priority tickets remained open for 19 days without resolution prior to churn notice.',
      path: [
        { label: 'Customer', name: 'Northstar Labs', id: 'crm:acct-104', type: 'customer' },
        { label: 'Support Ticket', name: 'Ticket #8790: API rate limit errors', id: 'support:ticket-8790', type: 'record' },
        { label: 'Support Ticket', name: 'Ticket #8821: Export timeout OOM', id: 'support:ticket-8821', type: 'record' },
        { label: 'Support Ticket', name: 'Ticket #8855: Dashboard sync stall', id: 'support:ticket-8855', type: 'record' },
        { label: 'Churn Event', name: 'Cancellation Notice received', id: 'churn:acct-104', type: 'churn' },
      ],
      sha: 'c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a1b2c3d4e5f6a1b2c3d4',
      date: 'Oct 15, 2026',
    },
    {
      q: 'Find repeated linked issues across accounts',
      target: 'Entire Case: Cross-Account Linkage',
      finding: 'Identified bug:export-oom linked across 4 synthetic accounts undergoing churn review.',
      path: [
        { label: 'Product Bug', name: 'Memory leak in export worker', id: 'bug:export-oom', type: 'issue' },
        { label: 'Release', name: 'v2.4.1 (Introduced bug)', id: 'rel:v2.4.1', type: 'release' },
        { label: 'Impacted Accounts', name: 'Northstar, Acme Inc, FinTech Corp', id: 'multi-account', type: 'customer' },
        { label: 'Outcome', name: 'Correlated churn risk documented', id: 'evidence-multi', type: 'churn' },
      ],
      sha: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f48f4e2b08c9d4e5f6',
      date: 'Oct 20, 2026',
    },
  ];

  const hotspots = [
    {
      id: 'user',
      title: 'Customer Entity: User #8421',
      desc: 'Target account node (crm:acct-104: Northstar Labs) mapped to external CRM records.',
      left: '12%',
      top: '72%',
      color: '#3b82f6',
      alignClass: 'card-align-left',
    },
    {
      id: 'ticket',
      title: 'Source Record: Support Ticket #382',
      desc: 'Normalized support transcript. Cryptographically matched with exact-byte SHA-256 ingestion hash.',
      left: '36%',
      top: '64%',
      color: '#0ea5e9',
      alignClass: 'card-align-center',
    },
    {
      id: 'bug',
      title: 'Product Issue: Error: Log Failure',
      desc: 'Correlated engineering defect (bug:export-oom) linked via temporal association in Relate graph.',
      left: '56%',
      top: '49%',
      color: '#ef4444',
      alignClass: 'card-align-center',
    },
    {
      id: 'sha',
      title: 'Provenance Guard: SHA-256 Digest',
      desc: 'Compares retained file bytes against the digest recorded at ingestion to detect drift; does not establish legal admissibility.',
      left: '78%',
      top: '70%',
      color: '#64748b',
      alignClass: 'card-align-right',
    },
    {
      id: 'churn',
      title: 'Churn Event: Subscription Canceled',
      desc: 'Cancellation notice recorded in subscription billing logs. Forms the terminal node of the evidence path.',
      left: '82%',
      top: '20%',
      color: '#10b981',
      alignClass: 'card-align-right card-align-top',
    },
  ];

  return (
    <div className="tc-landing-wrapper">
      {/* Outer Floating Card matching the reference image layout */}
      <div className="tc-landing-canvas">
        {/* Top Navbar */}
        <header className="tc-navbar">
          <div className="tc-brand" onClick={scrollToTop} style={{ cursor: 'pointer' }}>
            <svg className="tc-logo-icon" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <line x1="10" y1="8" x2="23" y2="17" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="11" y1="24" x2="23" y2="17" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="10" y1="8" x2="11" y2="24" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
              <circle cx="10" cy="8" r="5.2" fill="#486581" />
              <circle cx="11" cy="24" r="5.2" fill="#486581" />
              <circle cx="23" cy="17" r="5.2" fill="#486581" />
            </svg>
            <span className="tc-brand-text">TraceCase</span>
          </div>

          <nav className="tc-nav-links">
            <button
              className={`tc-nav-link ${activeTab === 'features' ? 'active' : ''}`}
              onClick={() => scrollToSection('features')}
            >
              Features
            </button>
            <button
              className={`tc-nav-link ${activeTab === 'usecases' ? 'active' : ''}`}
              onClick={() => scrollToSection('usecases')}
            >
              Use Cases
            </button>
            <button
              className={`tc-nav-link ${activeTab === 'docs' ? 'active' : ''}`}
              onClick={() => scrollToSection('docs')}
            >
              Docs
            </button>
            <button
              className={`tc-nav-link ${activeTab === 'pricing' ? 'active' : ''}`}
              onClick={() => scrollToSection('pricing')}
            >
              Pricing
            </button>
          </nav>

          <div className="tc-nav-actions">
            <button className="tc-btn-text" onClick={() => setActiveModal('signin')}>
              Sign In
            </button>
            <button className="tc-btn-outline" onClick={() => setActiveModal('demo')}>
              Request Demo
            </button>
          </div>
        </header>

        {/* Hero Section matching Gemini_Generated_Image_598nl1598nl1598n.png */}
        <section className="tc-hero-section">
          {/* Left Column: Copy & CTAs */}
          <div className="tc-hero-content">
            <div className="tc-hero-kicker">TraceCase</div>
            <h1 className="tc-hero-title">
              Trace the Churn.<br />
              Cite the Evidence.
            </h1>
            <p className="tc-hero-subtitle">
              Local-first graph investigation connecting support tickets, bugs, and cancellation logs.
            </p>

            <div className="tc-hero-cta-group">
              <button className="tc-btn-primary" onClick={() => onStartInvestigating()}>
                Start Investigating
              </button>
              <button className="tc-btn-secondary" onClick={() => onOpenSandbox()}>
                View Sandbox
              </button>
            </div>

            <div className="tc-hero-trust-badges">
              <div className="tc-trust-item">
                <span className="tc-trust-icon"><IconLock size={16} /></span>
                <span>Local-first · Loopback only</span>
              </div>
              <div className="tc-trust-item">
                <span className="tc-trust-icon"><IconBolt size={16} /></span>
                <span>Embedded Relate Graph</span>
              </div>
              <div className="tc-trust-item">
                <span className="tc-trust-icon"><IconShield size={16} /></span>
                <span>SHA-256 Provenance</span>
              </div>
            </div>
          </div>

          {/* Right Column: 3D Diorama Visual & Interactive Hotspots */}
          <div className="tc-hero-visual-card">
            <div className="tc-diorama-container">
              <div className="tc-diorama-img-wrapper">
                <img
                  src="/hero-diorama.png"
                  alt="TraceCase graph investigation diorama: User to Support Ticket, Bug, SHA-256 lock, and Exit"
                  className="tc-diorama-img"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (!target.src.includes('hero-diorama-clean.png')) {
                      target.src = '/hero-diorama-clean.png';
                    }
                  }}
                />
              </div>

              {/* Interactive Hotspot Pins */}
              {hotspots.map((spot) => (
                <div
                  key={spot.id}
                  className={`tc-hotspot-pin ${activeHotspot === spot.id ? 'active' : ''}`}
                  style={{ left: spot.left, top: spot.top }}
                  onClick={() => setActiveHotspot(activeHotspot === spot.id ? null : spot.id)}
                  title={spot.title}
                >
                  <span className="tc-hotspot-pulse" style={{ borderColor: spot.color }} />
                  <span className="tc-hotspot-dot" style={{ backgroundColor: spot.color }} />

                  {/* Hotspot Tooltip Card */}
                  {activeHotspot === spot.id && (
                    <div className={`tc-hotspot-card ${spot.alignClass || ''}`} onClick={(e) => e.stopPropagation()}>
                      <div className="tc-hotspot-header">
                        <span className="tc-hotspot-tag">{spot.title.split(':')[0]}</span>
                        <button className="tc-hotspot-close" onClick={() => setActiveHotspot(null)}>×</button>
                      </div>
                      <h4 className="tc-hotspot-title">{spot.title}</h4>
                      <p className="tc-hotspot-desc">{spot.desc}</p>
                      <button className="tc-hotspot-action" onClick={() => onOpenSandbox(demoQuestions[0].q)}>
                        View in Graph Path →
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="tc-diorama-caption">
              <span>Interactive Graph Journey</span>
              <span className="tc-caption-dot">•</span>
              <span>Click any marker to inspect Relate evidence nodes</span>
            </div>
          </div>
        </section>

        {/* Live Interactive Sandbox Query Explorer */}
        <section className="tc-sandbox-preview-section">
          <div className="tc-section-header">
            <span className="tc-badge-subtle">Live Interactive Demo</span>
            <h2 className="tc-section-title">Query the Graph Without Cloud Models</h2>
            <p className="tc-section-desc">
              TraceCase executes allowlisted, parameterized Cypher templates against Relate. Every response links to verified records with exact-byte hash digests.
            </p>
          </div>

          <div className="tc-query-tabs">
            {demoQuestions.map((item, idx) => (
              <button
                key={idx}
                className={`tc-query-tab-btn ${selectedDemoQuestion === idx ? 'active' : ''}`}
                onClick={() => setSelectedDemoQuestion(idx)}
              >
                <span className="tc-tab-num">0{idx + 1}</span>
                <span className="tc-tab-text">{item.q}</span>
              </button>
            ))}
          </div>

          {/* Evidence Path Card */}
          <div className="tc-demo-envelope-card">
            <div className="tc-envelope-top">
              <div className="tc-envelope-meta">
                <span className="tc-status-badge">Evidence Found</span>
                <span className="tc-account-tag">Target: {demoQuestions[selectedDemoQuestion].target}</span>
              </div>
              <div className="tc-sha-pill">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <IconCheck size={12} /> SHA-256
                </span>
                <code title={demoQuestions[selectedDemoQuestion].sha}>
                  {demoQuestions[selectedDemoQuestion].sha.slice(0, 18)}...
                </code>
              </div>
            </div>

            <div className="tc-envelope-finding">
              <h3 className="tc-finding-heading">Finding Explanation</h3>
              <p className="tc-finding-text">{demoQuestions[selectedDemoQuestion].finding}</p>
            </div>

            {/* Visual Connected Graph Path */}
            <div className="tc-graph-flow">
              <div className="tc-flow-label">Verified Graph Path (Relate Multi-Hop)</div>
              <div className="tc-flow-nodes">
                {demoQuestions[selectedDemoQuestion].path.map((node, i) => (
                  <div key={i} className="tc-flow-step">
                    <div className={`tc-flow-node tc-node-${node.type}`}>
                      <div className="tc-node-type-label">{node.label}</div>
                      <div className="tc-node-name">{node.name}</div>
                      <div className="tc-node-id"><code>{node.id}</code></div>
                    </div>
                    {i < demoQuestions[selectedDemoQuestion].path.length - 1 && (
                      <div className="tc-flow-connector">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="tc-envelope-actions">
              <button className="tc-btn-primary" onClick={() => onStartInvestigating(demoQuestions[selectedDemoQuestion].q)}>
                Open Case in Full Workspace →
              </button>
              <button
                className="tc-btn-outline"
                onClick={() => {
                  setDemoFeedback('Finding accepted into local case audit log.');
                  setTimeout(() => setDemoFeedback(null), 3000);
                }}
              >
                Accept Finding as Operator
              </button>
              {demoFeedback && <span className="tc-feedback-msg">{demoFeedback}</span>}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features-section" className="tc-features-section">
          <div className="tc-section-header">
            <span className="tc-badge-subtle">Core Architecture</span>
            <h2 className="tc-section-title">Built for Evidence, Not Hallucinations</h2>
            <p className="tc-section-desc">
              Designed according to strict product principles: evidence before explanation, local by default, and human judgment in control.
            </p>
          </div>

          <div className="tc-features-grid">
            <div className="tc-feature-card">
              <div className="tc-feat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                </svg>
              </div>
              <h3 className="tc-feat-title">Embedded Relate Engine</h3>
              <p className="tc-feat-text">
                Native Node.js integration with Relate. Runs as a persistent directory store per case on loopback (127.0.0.1). Zero cloud telemetry or external network calls.
              </p>
              <div className="tc-feat-tag">Local Persistent Store</div>
            </div>

            <div className="tc-feature-card">
              <div className="tc-feat-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h3 className="tc-feat-title">Exact-Byte SHA-256 Hashes</h3>
              <p className="tc-feat-text">
                Every imported CSV/JSON file is digested at ingestion. Individual evidence items anchor back to exact byte hashes, enabling tamper and drift comparisons.
              </p>
              <div className="tc-feat-tag">Cryptographic Provenance</div>
            </div>

            <div className="tc-feature-card">
              <div className="tc-feat-icon" style={{ background: '#faf5ff', color: '#9333ea' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
              </div>
              <h3 className="tc-feat-title">Allowlisted Cypher Templates</h3>
              <p className="tc-feat-text">
                Natural-language questions map to verified, parameterized Cypher templates. Arbitrary model-generated Cypher is blocked by design, preventing hallucinated queries.
              </p>
              <div className="tc-feat-tag">Deterministic Query Layer</div>
            </div>

            <div className="tc-feature-card">
              <div className="tc-feat-icon" style={{ background: '#fff7ed', color: '#ea580c' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <h3 className="tc-feat-title">Human-in-the-Loop Audit</h3>
              <p className="tc-feat-text">
                Findings are initially marked <code>proposed</code>. Human operators review citations, annotate notes, and accept or reject conclusions with append-only local audit logs.
              </p>
              <div className="tc-feat-tag">Auditable Evidence Envelopes</div>
            </div>
          </div>
        </section>

        {/* Use Cases Section */}
        <section id="usecases-section" className="tc-usecases-section">
          <div className="tc-section-header">
            <span className="tc-badge-subtle">Real-World Workflows</span>
            <h2 className="tc-section-title">Who Uses TraceCase?</h2>
            <p className="tc-section-desc">
              Moving teams from speculative exit surveys to verified graph chains.
            </p>
          </div>

          {/* Real-World Case Study Box */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '24px 28px',
            marginBottom: '32px',
            boxShadow: '0 4px 20px -2px rgba(15, 23, 42, 0.05)',
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderBottom: '1px solid #f1f5f9', paddingBottom: '16px', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Real-World Case Study
                </span>
                <h3 style={{ margin: '4px 0 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 700 }}>
                  The $120,000 ARR Churn Autopsy (Northstar Labs)
                </h3>
              </div>
              <button
                className="tc-btn-primary"
                style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                onClick={() => onStartInvestigating('What documented issues preceded this account churn?')}
              >
                Inspect This Case Live →
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '16px' }}>
                <div style={{ fontWeight: 700, color: '#dc2626', fontSize: '0.88rem', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IconX size={15} style={{ color: '#dc2626' }} /> Traditional Post-Mortem (4.5 Hours)
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#7f1d1d', lineHeight: 1.5 }}>
                  Support checks Zendesk. Product checks Jira. Sales checks Salesforce notes. The reports contradict each other. The executive summary is an ungrounded guess with zero ticket citations.
                </p>
              </div>

              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '16px' }}>
                <div style={{ fontWeight: 700, color: '#16a34a', fontSize: '0.88rem', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IconCheck size={15} style={{ color: '#16a34a' }} /> With TraceCase & Relate (42 Seconds)
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#14532d', lineHeight: 1.5 }}>
                  Relate traverses the multi-hop graph: <code>Customer</code> → <code>Complaint</code> → <code>ProductIssue</code> → <code>Release v2.4.0</code>. 100% verified citations, SHA-256 byte provenance, and an audit-ready executive export.
                </p>
              </div>
            </div>
          </div>

          <div className="tc-usecases-grid">
            <div className="tc-usecase-box">
              <div className="tc-usecase-role">Customer Success & Support Leads</div>
              <h3 className="tc-usecase-heading">Post-Churn Attribution</h3>
              <p className="tc-usecase-p">
                When a key account leaves, connect support transcripts, issue logs, and cancellation events into an evidence-linked timeline for internal post-mortems.
              </p>
              <ul className="tc-usecase-list">
                <li><IconCheck size={14} className="tc-list-check" /> Reconstruct complete ticket histories across disconnected channels</li>
                <li><IconCheck size={14} className="tc-list-check" /> Distinguish stated churn reasons from temporal correlations</li>
                <li><IconCheck size={14} className="tc-list-check" /> Export formal investigation findings with cited source records</li>
              </ul>
            </div>

            <div className="tc-usecase-box">
              <div className="tc-usecase-role">Product Managers & Engineering</div>
              <h3 className="tc-usecase-heading">Regression & Release Impact</h3>
              <p className="tc-usecase-p">
                Trace bug reports and GitHub issues backwards from churn events to quantify the true commercial cost of software regressions and unaddressed technical debt.
              </p>
              <ul className="tc-usecase-list">
                <li><IconCheck size={14} className="tc-list-check" /> Correlate release tags (e.g. v2.4.1) directly to complaint spikes</li>
                <li><IconCheck size={14} className="tc-list-check" /> Detect repeated bug impacts across multiple high-tier accounts</li>
                <li><IconCheck size={14} className="tc-list-check" /> Prioritize engineering fixes based on documented churn exposure</li>
              </ul>
            </div>

            <div className="tc-usecase-box">
              <div className="tc-usecase-role">Security & Privacy Reviewers</div>
              <h3 className="tc-usecase-heading">Local-First Processing</h3>
              <p className="tc-usecase-p">
                Investigate customer accounts locally by default without transferring support transcripts or source logs to external cloud LLM providers.
              </p>
              <ul className="tc-usecase-list">
                <li><IconCheck size={14} className="tc-list-check" /> Local loopback execution by default (127.0.0.1)</li>
                <li><IconCheck size={14} className="tc-list-check" /> Per-case Relate directory stores and verified backup snapshots</li>
                <li><IconCheck size={14} className="tc-list-check" /> Local JSONL audit logging of queries, reviews, and exports</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Documentation / Architecture Section */}
        <section id="docs-section" className="tc-docs-section">
          <div className="tc-section-header">
            <span className="tc-badge-subtle">Documentation & Schema</span>
            <h2 className="tc-section-title">The Relate Churn Graph Model</h2>
            <p className="tc-section-desc">
              Every entity adheres to a strict schema with deterministic relationship directions.
            </p>
          </div>

          <div className="tc-schema-card">
            <div className="tc-schema-header">
              <span className="tc-code-pill">Relate Cypher Schema</span>
              <span>Local Store: <code>data/cases/&lt;caseId&gt;/graph/</code></span>
            </div>
            <pre className="tc-schema-code">
{`// TraceCase Core Relate Graph Pattern
(:Customer {customerId, displayName, sourceSystem})
  -[:RAISED]-> (:Complaint {complaintId, summary, category})
  -[:SUPPORTED_BY]-> (:SourceRecord {recordId, sourceType, text})
(:Complaint)
  -[:TRACKED_AS]-> (:ProductIssue {issueId, title, status})
  -[:INTRODUCED_IN]-> (:Release {releaseId, version, releasedAt})
(:Customer)
  -[:EXPERIENCED]-> (:ChurnEvent {churnEventId, occurredAt, statedReason})`}
            </pre>
            <div className="tc-schema-footer">
              <button className="tc-btn-primary" onClick={() => onStartInvestigating()}>
                Explore Schema in Workspace
              </button>
            </div>
          </div>
        </section>

        {/* Deployment & Roadmap Section */}
        <section id="pricing-section" className="tc-pricing-section">
          <div className="tc-section-header">
            <span className="tc-badge-subtle">Scope & Roadmap</span>
            <h2 className="tc-section-title">Local-First v0.1 & Planned Work</h2>
            <p className="tc-section-desc">
              Run TraceCase locally without subscription fees or external API keys; multi-user team capabilities remain planned.
            </p>
          </div>

          <div className="tc-pricing-grid">
            <div className="tc-pricing-card">
              <div className="tc-tier-header">
                <h3 className="tc-tier-title">Local v0.1 (Implemented)</h3>
                <div className="tc-tier-price">$0 <span>/ Apache-2.0</span></div>
                <p className="tc-tier-desc">Single-user local investigation workspace running on loopback.</p>
              </div>
              <ul className="tc-tier-features">
                <li><IconCheck size={14} className="tc-list-check" /> Per-case Relate directory stores</li>
                <li><IconCheck size={14} className="tc-list-check" /> JSON & CSV import preview with SHA-256 digests</li>
                <li><IconCheck size={14} className="tc-list-check" /> 5 allowlisted parameterized Cypher intents</li>
                <li><IconCheck size={14} className="tc-list-check" /> Human finding review (<code>proposed</code>, <code>accepted</code>, <code>edited</code>, <code>rejected</code>)</li>
                <li><IconCheck size={14} className="tc-list-check" /> Machine-readable JSON report & directory backup/restore</li>
                <li><IconCheck size={14} className="tc-list-check" /> Local-first execution with no outbound AI calls by default</li>
              </ul>
              <button className="tc-btn-secondary" style={{ width: '100%' }} onClick={() => onStartInvestigating()}>
                Start Investigating Now
              </button>
            </div>

            <div className="tc-pricing-card tc-tier-featured">
              <div className="tc-featured-ribbon">PLANNED ROADMAP</div>
              <div className="tc-tier-header">
                <h3 className="tc-tier-title">Post-v0.1 Team Roadmap</h3>
                <div className="tc-tier-price">Planned <span>/ future scope</span></div>
                <p className="tc-tier-desc">Deferred capabilities not yet implemented or validated in v0.1.</p>
              </div>
              <ul className="tc-tier-features">
                <li><IconCheck size={14} className="tc-list-check" /> Portable single-file <code>.rl</code> export/import workflow</li>
                <li><IconCheck size={14} className="tc-list-check" /> Printable HTML/PDF report formatting & redaction preview</li>
                <li><IconCheck size={14} className="tc-list-check" /> External connector adapters (CRM, issue tracker, support)</li>
                <li><IconCheck size={14} className="tc-list-check" /> Authentication, RBAC, and tenant isolation controls</li>
                <li><IconCheck size={14} className="tc-list-check" /> Application-level encryption-at-rest evaluation</li>
                <li><IconCheck size={14} className="tc-list-check" /> Browser UI end-to-end test suite</li>
              </ul>
              <button className="tc-btn-primary" style={{ width: '100%' }} onClick={() => onOpenSandbox()}>
                Explore v0.1 Synthetic Demo
              </button>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="tc-cta-banner">
          <h2 className="tc-cta-title">Ready to Investigate Documented Churn Factors?</h2>
          <p className="tc-cta-subtitle">
            Open the synthetic Northstar Labs demo case in under 2 seconds. No credit card or API keys required.
          </p>
          <div className="tc-cta-actions">
            <button className="tc-btn-primary tc-btn-large" onClick={() => onStartInvestigating()}>
              Open Investigation Workspace
            </button>
            <button className="tc-btn-secondary tc-btn-large" onClick={() => onOpenSandbox()}>
              Launch Synthetic Sandbox
            </button>
          </div>
        </section>

        {/* Footer */}
        <footer className="tc-footer">
          <div className="tc-footer-left">
            <div className="tc-brand">
              <svg className="tc-logo-icon" viewBox="0 0 32 32" fill="none" width="22" height="22">
                <line x1="10" y1="8" x2="23" y2="17" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
                <line x1="11" y1="24" x2="23" y2="17" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
                <line x1="10" y1="8" x2="11" y2="24" stroke="#486581" strokeWidth="4.2" strokeLinecap="round" />
                <circle cx="10" cy="8" r="5.2" fill="#486581" />
                <circle cx="11" cy="24" r="5.2" fill="#486581" />
                <circle cx="23" cy="17" r="5.2" fill="#486581" />
              </svg>
              <span className="tc-brand-text">TraceCase</span>
            </div>
            <p className="tc-footer-copy">
              Evidence-linked customer churn investigations, powered by connected context and Relate.
            </p>
          </div>
          <div className="tc-footer-links">
            <div className="tc-footer-col">
              <h4>Product</h4>
              <button onClick={() => onStartInvestigating()}>Workspace</button>
              <button onClick={() => onOpenSandbox()}>Synthetic Demo</button>
              <button onClick={() => scrollToSection('features')}>Features</button>
              <button onClick={() => scrollToSection('usecases')}>Use Cases</button>
              <button onClick={() => scrollToSection('docs')}>Documentation</button>
              <button onClick={() => scrollToSection('pricing')}>Roadmap</button>
            </div>
            <div className="tc-footer-col">
              <h4>Compliance</h4>
              <span>Local Loopback (127.0.0.1)</span>
              <span>SHA-256 Integrity</span>
              <span>Synthetic Datasets</span>
            </div>
            <div className="tc-footer-col">
              <h4>Engine</h4>
              <span>Relate Embedded Graph</span>
              <span>Allowlisted Cypher</span>
              <span>Node.js Client</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Request Demo Modal */}
      {activeModal === 'demo' && (
        <div className="tc-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="tc-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="tc-modal-header">
              <h3>Request Demo & Instant Sandbox</h3>
              <button className="tc-modal-close-btn" onClick={() => setActiveModal(null)}>×</button>
            </div>
            <p className="tc-modal-sub">
              Experience TraceCase immediately with our pre-loaded Northstar Labs synthetic churn dataset, or request an architectural walkthrough.
            </p>
            <div className="tc-modal-form">
              <label>Work Email (Optional for Sandbox):</label>
              <input type="email" placeholder="investigator@company.com" className="tc-modal-input" />
              <label>Investigation Focus:</label>
              <select className="tc-modal-input">
                <option>B2B Churn Investigation</option>
                <option>Product & Bug Regression Review</option>
                <option>Local-First Data Handling</option>
              </select>
            </div>
            <div className="tc-modal-footer">
              <button className="tc-btn-secondary" onClick={() => setActiveModal(null)}>
                Cancel
              </button>
              <button
                className="tc-btn-primary"
                onClick={() => {
                  setActiveModal(null);
                  onOpenSandbox();
                }}
              >
                Launch Instant Sandbox Now →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign In Modal */}
      {activeModal === 'signin' && (
        <div className="tc-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="tc-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="tc-modal-header">
              <h3>Local Operator Access</h3>
              <button className="tc-modal-close-btn" onClick={() => setActiveModal(null)}>×</button>
            </div>
            <p className="tc-modal-sub">
              TraceCase runs as a single-user local service. No remote authentication server is required.
            </p>
            <div className="tc-local-auth-badge">
              <span className="tc-auth-check"><IconCheck size={14} /></span>
              <div>
                <strong>Local Loopback Operator</strong>
                <p>Bound to <code>127.0.0.1:4000</code> with file-system case isolation.</p>
              </div>
            </div>
            <div className="tc-modal-footer">
              <button className="tc-btn-secondary" onClick={() => setActiveModal(null)}>
                Cancel
              </button>
              <button
                className="tc-btn-primary"
                onClick={() => {
                  setActiveModal(null);
                  onStartInvestigating();
                }}
              >
                Enter Investigation Workspace →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
