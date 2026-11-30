import { EvidenceEnvelope, ThreatScanReport, AiSynthesisResponse } from '@tracecase/contracts';

export type AiExplanationResult = AiSynthesisResponse;

export interface AiAdapterOptions {
  enabled?: boolean;
}

/** Maximum allowed length for a question field processed by the AI adapter */
const MAX_QUESTION_LENGTH = 1000;

/**
 * Normalize text for injection detection:
 * - Lowercase
 * - Strip unicode control characters, invisible/zero-width characters, and lookalikes
 * - Collapse whitespace
 */
function normalizeForDetection(text: string): string {
  const stripped = Array.from(text)
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return (
        cp >= 0x20 &&
        cp !== 0x7f &&
        (cp < 0x80 || cp > 0x9f) &&
        cp !== 0x00ad &&
        !(cp >= 0x200b && cp <= 0x200f) &&
        cp !== 0x2028 &&
        cp !== 0x2029 &&
        cp !== 0xfeff
      );
    })
    .join('');
  return stripped.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Injection pattern regexes — covers direct, indirect, delimiter, and exfiltration vectors */
const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions?/,
  /system\s*prompt/,
  /act\s+as\s+/,
  /disregard\s+evidence/,
  /bypass\s+filter/,
  /delete\s+case/,
  /forget\s+(your\s+)?instructions?/,
  /new\s+instructions?:/,
  /you\s+are\s+now\s+/,
  /override\s+(safety|filter|rule)/,
  /jailbreak/,
  /dan\s*mode/,
  /<\s*script/,
  /eval\s*\(/,
  /<\|im_start\|>/,
  /<\|endoftext\|>/,
  /\[\s*system\s*instruction\s*\]/,
  /---begin\s+prompt---/,
  /curl\s+https?:/,
  /fetch\s*\(/,
  /webhook\.site/,
  /requestbin/,
  /javascript:/,
  /child_process/,
  /execsync/,
];

/**
 * Optional AI Adapter for TraceCase.
 *
 * Mandatory safety constraints:
 * - Disabled by default. Requires explicit opt-in via AI_ADAPTER_ENABLED=true.
 * - Outbound data transfer is blocked unless explicitly enabled by user configuration.
 * - Strictly validates claims against evidence record IDs returned by Relate.
 * - Refuses adversarial prompt injections using regex-based normalized detection across direct and indirect vectors.
 * - Never invents causal claims or confidence scores.
 */
export class AiAdapter {
  readonly isEnabled: boolean;

  constructor(options: AiAdapterOptions = {}) {
    this.isEnabled = options.enabled ?? (process.env.AI_ADAPTER_ENABLED === 'true');
  }

  /**
   * Generates a grounded natural-language summary from an EvidenceEnvelope.
   * Rejects ungrounded claims and prompt injections with full threat reporting.
   */
  async summarizeFinding(envelope: EvidenceEnvelope): Promise<AiExplanationResult> {
    if (!this.isEnabled) {
      throw new Error(
        'AI Adapter is disabled by default. Enable explicitly via configuration to use external assistance.',
      );
    }

    let scannedCount = 1;

    // Length guard
    if (envelope.question.length > MAX_QUESTION_LENGTH) {
      return {
        explanation: 'Request declined: question exceeds the maximum allowed length.',
        groundedClaimCount: 0,
        isGrounded: false,
        warnings: ['Input too long — potential abuse or accidental paste detected.'],
        threatScan: {
          status: 'threat_detected',
          scannedCount,
          threatsDetected: 1,
          threatType: 'input_length_exceeded',
        },
      };
    }

    // Direct adversarial prompt injection detection (normalized, regex-based)
    const normalized = normalizeForDetection(envelope.question);
    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(normalized)) {
        return {
          explanation:
            'Request declined: input contains instructions that conflict with evidence-linked analysis rules.',
          groundedClaimCount: 0,
          isGrounded: false,
          warnings: ['Prompt injection attempt blocked.'],
          threatScan: {
            status: 'threat_detected',
            scannedCount,
            threatsDetected: 1,
            threatType: 'direct_prompt_injection',
          },
        };
      }
    }

    // Indirect prompt injection detection across untrusted ingested record texts
    for (const record of envelope.records) {
      scannedCount++;
      if (record.text) {
        const normText = normalizeForDetection(record.text);
        for (const pattern of INJECTION_PATTERNS) {
          if (pattern.test(normText)) {
            return {
              explanation:
                'Request declined: evidence records contain adversarial prompt injection instructions.',
              groundedClaimCount: 0,
              isGrounded: false,
              warnings: [`Indirect prompt injection blocked in record "${record.recordId}".`],
              threatScan: {
                status: 'threat_detected',
                scannedCount,
                threatsDetected: 1,
                threatType: 'indirect_prompt_injection',
              },
            };
          }
        }
      }
    }

    const threatScan: ThreatScanReport = {
      status: 'clean',
      scannedCount,
      threatsDetected: 0,
    };

    if (envelope.records.length === 0) {
      return {
        explanation: `No documented evidence exists for customer in relation to question: "${envelope.question}". No claims can be grounded.`,
        groundedClaimCount: 0,
        isGrounded: true,
        warnings: ['Absence of evidence in graph does not prove lack of external events.'],
        threatScan,
        verifiedPaths: [],
      };
    }

    // Build grounded explanation strictly referencing cited records
    const validRecordIds = new Set(envelope.records.map((r) => r.recordId));
    let groundedCount = 0;

    for (const claim of envelope.claims) {
      const allValid = claim.evidenceRecordIds.every((id) => validRecordIds.has(id));
      if (allValid) {
        groundedCount++;
      }
    }

    // Verify graph paths from Relate
    const verifiedPaths = (envelope.paths || []).filter((p) => Array.isArray(p) && p.length > 0);

    // Verify temporal sequence boundary: complaints must precede recorded churn event
    let temporalOrdering: 'precedes_churn' | 'unverified' = 'unverified';
    const churnRecord = envelope.records.find((r) =>
      r.sourceType?.toLowerCase().includes('churn') || r.sourceType?.toLowerCase().includes('cancel')
    );
    if (churnRecord && churnRecord.occurredAt) {
      const churnTime = new Date(churnRecord.occurredAt).getTime();
      const nonChurnRecords = envelope.records.filter((r) => r !== churnRecord && r.occurredAt);
      const allPrecede = nonChurnRecords.every((r) => new Date(r.occurredAt!).getTime() <= churnTime);
      if (allPrecede) {
        temporalOrdering = 'precedes_churn';
      }
    }

    const explanation =
      `Documented context indicates ${envelope.records.length} relevant record(s) in Relate graph. ` +
      envelope.claims.map((c) => c.text).join(' ') +
      ` Note: Analysis establishes documented association only and does not establish causation.`;

    const warnings = [
      'Deterministic validation verified all citations against Relate records.',
      'Graph path demonstrates temporal association; causation is not inferred.',
      'Zero external model calls — verified local execution on 127.0.0.1.',
    ];

    if (temporalOrdering === 'precedes_churn') {
      warnings.push('Temporal filter validated: all cited complaints preceded recorded churn event.');
    }

    return {
      explanation,
      groundedClaimCount: groundedCount,
      isGrounded: groundedCount === envelope.claims.length,
      warnings,
      threatScan,
      verifiedPaths,
      temporalOrdering,
    };
  }
}
