import { CaseExportEnvelope, EvidenceEnvelope } from '@tracecase/contracts';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function generateExecutiveHtmlReport(report: CaseExportEnvelope, caseName: string): string {
  const findingCount = report.findings.length;
  const sourceCount = report.sources.length;
  const acceptedCount = report.findings.filter((f) => f.status === 'accepted').length;

  const findingsHtml = report.findings
    .map((f: EvidenceEnvelope, idx: number) => {
      const claimsHtml = (f.claims || [])
        .map(
          (c) => `
          <div style="background: #f8fafc; border-left: 3px solid #2563eb; padding: 8px 12px; margin-bottom: 8px; border-radius: 0 6px 6px 0;">
            <div style="font-size: 13px; color: #1e293b; font-weight: 500;">${escapeHtml(c.text)}</div>
            <div style="font-size: 11px; color: #64748b; margin-top: 4px;">
              Citations: ${c.evidenceRecordIds.map((id) => `<span style="background: #e2e8f0; padding: 1px 6px; border-radius: 4px; font-family: monospace;">${escapeHtml(id)}</span>`).join(' ')}
            </div>
          </div>
        `,
        )
        .join('');

      const pathsHtml = (f.paths || [])
        .map(
          (p) => `
          <div style="display: inline-flex; align-items: center; gap: 6px; font-family: monospace; font-size: 12px; background: #f1f5f9; padding: 4px 8px; border-radius: 4px; margin-right: 6px; margin-bottom: 6px;">
            ${p.map((node) => `<span style="font-weight: 600; color: #0f172a;">${escapeHtml(node)}</span>`).join(' <span style="color: #94a3b8;">→</span> ')}
          </div>
        `,
        )
        .join('');

      return `
        <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 16px; background: #ffffff; page-break-inside: avoid;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
            <div>
              <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; color: #64748b;">Finding #${idx + 1} · ${escapeHtml(f.intent)}</span>
              <h4 style="margin: 2px 0 0; font-size: 15px; color: #0f172a;">${escapeHtml(f.question)}</h4>
            </div>
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 3px 10px; border-radius: 12px; background: ${f.status === 'accepted' ? '#dcfce7; color: #15803d' : f.status === 'rejected' ? '#fee2e2; color: #b91c1c' : '#fef9c3; color: #854d0e'};">
              ${escapeHtml(f.status)}
            </span>
          </div>

          <p style="font-size: 13px; color: #334155; line-height: 1.5; margin: 8px 0 12px;">
            ${escapeHtml(f.summary)}
          </p>

          ${f.userNotes ? `<div style="background: #fffbeb; border: 1px solid #fef3c7; border-radius: 6px; padding: 8px 12px; font-size: 12px; color: #92400e; margin-bottom: 12px;"><strong>Investigator Review Notes:</strong> "${escapeHtml(f.userNotes)}"</div>` : ''}

          <div style="margin-top: 10px;">
            <div style="font-size: 11px; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 6px;">Verified Relate Graph Traversal</div>
            <div>${pathsHtml || '<span style="font-size: 12px; color: #94a3b8;">Direct record lookup</span>'}</div>
          </div>

          <div style="margin-top: 12px;">
            <div style="font-size: 11px; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 6px;">Grounded Record Excerpts</div>
            ${claimsHtml || '<div style="font-size: 12px; color: #94a3b8;">No grounded claims recorded</div>'}
          </div>
        </div>
      `;
    })
    .join('');

  const sourcesHtml = report.sources
    .map(
      (s) => `
      <tr>
        <td style="padding: 10px 12px; font-size: 12px; font-family: monospace; border-bottom: 1px solid #e2e8f0;">${escapeHtml(s.sourceFileId)}</td>
        <td style="padding: 10px 12px; font-size: 12px; border-bottom: 1px solid #e2e8f0; font-weight: 500;">${escapeHtml(s.filename)}</td>
        <td style="padding: 10px 12px; font-size: 11px; font-family: monospace; border-bottom: 1px solid #e2e8f0; color: #64748b;">${s.sha256 ? escapeHtml(s.sha256.slice(0, 24) + '…') : 'Synthetic Demo Fixture'}</td>
        <td style="padding: 10px 12px; font-size: 12px; border-bottom: 1px solid #e2e8f0;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; background: ${s.sha256 ? '#dcfce7; color: #166534' : '#f1f5f9; color: #475569'};">
            ${s.sha256 ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="display:inline-block;vertical-align:middle;margin-right:4px;"><polyline points="20 6 9 17 4 12"/></svg>Verified Byte Digest' : 'Demo Fixture'}
          </span>
        </td>
      </tr>
    `,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>TraceCase Executive Churn Investigation — ${escapeHtml(caseName)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.5;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 32px 24px;
    }
    .report-container {
      max-width: 900px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 40px;
      box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.05);
    }
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .case-title {
      font-size: 18px;
      font-weight: 700;
      color: #1e293b;
      margin: 4px 0 0;
    }
    .meta-pills {
      display: flex;
      gap: 8px;
      margin-top: 8px;
      font-size: 12px;
      color: #64748b;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 28px;
    }
    .metric-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
      text-align: center;
    }
    .metric-value {
      font-size: 20px;
      font-weight: 700;
      color: #0f172a;
    }
    .metric-label {
      font-size: 11px;
      text-transform: uppercase;
      font-weight: 600;
      color: #64748b;
      margin-top: 2px;
    }
    .section-title {
      font-size: 14px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #475569;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
      margin: 28px 0 16px;
    }
    .table-container {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    .table-container th {
      background: #f8fafc;
      text-align: left;
      padding: 10px 12px;
      font-size: 11px;
      text-transform: uppercase;
      font-weight: 700;
      color: #64748b;
      border-bottom: 1px solid #cbd5e1;
    }
    .disclaimer-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 14px 16px;
      font-size: 11.5px;
      color: #64748b;
      line-height: 1.5;
      margin-top: 32px;
    }
    .sign-off-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      margin-top: 36px;
      padding-top: 24px;
      border-top: 1px dashed #cbd5e1;
    }
    .sign-line {
      border-bottom: 1px solid #94a3b8;
      height: 36px;
      margin-bottom: 6px;
    }
    .print-btn {
      background: #125580;
      color: #ffffff;
      border: 1px solid #0e466b;
      padding: 8px 18px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .report-container { border: none; box-shadow: none; padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="header-bar">
      <div>
        <div class="brand-title">
          <span>TraceCase</span>
          <span style="font-size: 12px; font-weight: 600; background: #e0f2fe; color: #0284c7; padding: 2px 8px; border-radius: 4px;">Relate Graph Engine</span>
        </div>
        <div class="case-title">${escapeHtml(caseName)}</div>
        <div class="meta-pills">
          <span>Case: <code>${escapeHtml(report.caseId)}</code></span>
          <span>·</span>
          <span>Export ID: <code>${escapeHtml(report.exportId)}</code></span>
          <span>·</span>
          <span>Date: ${escapeHtml(report.exportedAt.slice(0, 16))} (${escapeHtml(report.exportedAtTimezone || 'UTC')})</span>
        </div>
      </div>
      <div class="no-print">
        <button class="print-btn" onclick="window.print()"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;margin-right:6px;"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>Print / Save as PDF</button>
      </div>
    </div>

    <!-- Executive Metrics -->
    <div class="metrics-grid">
      <div class="metric-box">
        <div class="metric-value">${report.annualRecurringRevenue ? `$${report.annualRecurringRevenue.toLocaleString('en-US')}` : 'Not Recorded'}</div>
        <div class="metric-label">ARR Impact Scoped</div>
      </div>
      <div class="metric-box">
        <div class="metric-value">${findingCount}</div>
        <div class="metric-label">Evidence Envelopes</div>
      </div>
      <div class="metric-box">
        <div class="metric-value">${acceptedCount} / ${findingCount}</div>
        <div class="metric-label">Findings Accepted</div>
      </div>
      <div class="metric-box">
        <div class="metric-value">${sourceCount}</div>
        <div class="metric-label">Ingested Sources</div>
      </div>
    </div>

    <!-- Section 1: Executive Findings -->
    <div class="section-title">1. Documented Investigation Findings</div>
    ${findingsHtml || '<p style="color: #64748b; font-size: 13px;">No findings recorded in this case.</p>'}

    <!-- Section 2: Ingested Source Files & Byte Verification -->
    <div class="section-title">2. Ingested Sources & Cryptographic Provenance</div>
    <table class="table-container">
      <thead>
        <tr>
          <th>Source ID</th>
          <th>Filename</th>
          <th>SHA-256 Byte Digest</th>
          <th>Integrity Status</th>
        </tr>
      </thead>
      <tbody>
        ${sourcesHtml || '<tr><td colspan="4" style="padding: 10px; color: #64748b;">No sources recorded.</td></tr>'}
      </tbody>
    </table>

    <!-- Legal & Methodological Disclaimer -->
    <div class="disclaimer-box">
      <strong>Evidence & Methodological Boundaries:</strong>
      <br />
      ${escapeHtml(report.disclaimer || 'The graph demonstrates documented temporal association and reviewed issue links; it does not establish causation unless stated in source records. SHA-256 byte digests compare current file bytes against bytes hashed at ingestion; they do not prove authenticity or legal admissibility.')}
    </div>

    <!-- Formal Sign-Off -->
    <div class="sign-off-grid">
      <div>
        <div class="sign-line"></div>
        <div style="font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase;">Investigating Lead / CS Director Signature</div>
      </div>
      <div>
        <div class="sign-line"></div>
        <div style="font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase;">Executive Reviewer / VP Product Signature</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
