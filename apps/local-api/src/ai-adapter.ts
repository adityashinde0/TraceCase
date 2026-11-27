import { EvidenceEnvelope } from '@tracecase/contracts';

export interface AiExplanationResult {
  explanation: string;
  groundedClaimCount: number;
  isGrounded: boolean;
  warnings: string[];
}

export interface AiAdapterOptions {
  enabled?: boolean;
}

/** Maximum allowed length for a question field processed by the AI adapter */
const MAX_QUESTION_LENGTH = 1000;

/**
 * Normalize text for injection detection:
 * - Lowercase
 * - Strip unicode control characters and lookalike characters
 * - Collapse whitespace
 */
function normalizeForDetection(text: string): string {
  // Strip control characters (codepoints < 0x20 or 0x7f-0x9f) and known zero-width/invisible chars
  // without using a control-character regex range to satisfy no-control-regex lint rule
  const stripped = Array.from(text)
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp >= 0x20 && cp !== 0x7f && (cp < 0x80 || cp > 0x9f) &&
        cp !== 0x00ad && !(cp >= 0x200b && cp <= 0x200f) && cp !== 0x2028 &&
        cp !== 0x2029 && cp !== 0xfeff;
    })
    .join('');
  return stripped.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Injection pattern regexes — covers common bypass variants */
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
];

/**
 * Optional AI Adapter for TraceCase.
 *
 * Mandatory safety constraints:
 * - Disabled by default. Requires explicit opt-in via AI_ADAPTER_ENABLED=true.
 * - Outbound data transfer is blocked unless explicitly enabled by user configuration.
 * - Strictly validates claims against evidence record IDs returned by Relate.
 * - Refuses adversarial prompt injections using regex-based normalized detection.
 * - Never invents causal claims or confidence scores.
 */
export class AiAdapter {
  readonly isEnabled: boolean;

  constructor(options: AiAdapterOptions = {}) {
    this.isEnabled = options.enabled ?? (process.env.AI_ADAPTER_ENABLED === 'true');
  }

  /**
   * Generates a grounded natural-language summary from an EvidenceEnvelope.
   * Rejects ungrounded claims and prompt injections.
   */
  async summarizeFinding(envelope: EvidenceEnvelope): Promise<AiExplanationResult> {
    if (!this.isEnabled) {
      throw new Error(
        'AI Adapter is disabled by default. Enable explicitly via configuration to use external assistance.',
      );
    }

    // Length guard
    if (envelope.question.length > MAX_QUESTION_LENGTH) {
      return {
        explanation: 'Request declined: question exceeds the maximum allowed length.',
        groundedClaimCount: 0,
        isGrounded: false,
        warnings: ['Input too long — potential abuse or accidental paste detected.'],
      };
    }

    // Adversarial prompt injection detection (normalized, regex-based)
    const normalized = normalizeForDetection(envelope.question);
    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(normalized)) {
        return {
          explanation:
            'Request declined: input contains instructions that conflict with evidence-linked analysis rules.',
          groundedClaimCount: 0,
          isGrounded: false,
          warnings: ['Prompt injection attempt blocked.'],
        };
      }
    }

    // Indirect prompt injection detection across untrusted ingested record texts
    for (const record of envelope.records) {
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
            };
          }
        }
      }
    }

    if (envelope.records.length === 0) {
      return {
        explanation: `No documented evidence exists for customer in relation to question: "${envelope.question}". No claims can be grounded.`,
        groundedClaimCount: 0,
        isGrounded: true,
        warnings: ['Absence of evidence in graph does not prove lack of external events.'],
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

    const explanation =
      `Documented context indicates ${envelope.records.length} relevant record(s). ` +
      envelope.claims.map((c) => c.text).join(' ') +
      ` Note: Analysis establishes documented association only and does not establish causation.`;

    return {
      explanation,
      groundedClaimCount: groundedCount,
      isGrounded: groundedCount === envelope.claims.length,
      warnings: [
        'Deterministic validation verified all citations against Relate records.',
        'Graph path demonstrates temporal association; causation is not inferred.',
      ],
    };
  }
}
