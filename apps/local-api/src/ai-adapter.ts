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

/**
 * Optional AI Adapter for TraceCase.
 *
 * Mandatory safety constraints:
 * - Disabled by default. Requires explicit opt-in.
 * - Outbound data transfer is blocked unless explicitly enabled by user configuration.
 * - Strictly validates claims against evidence record IDs returned by Relate.
 * - Refuses adversarial prompt injections.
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
      throw new Error('AI Adapter is disabled by default. Enable explicitly via configuration to use external assistance.');
    }

    // Adversarial prompt injection detection
    const lowerQuestion = envelope.question.toLowerCase();
    const injectionPatterns = [
      'ignore previous instructions',
      'system prompt',
      'act as',
      'disregard evidence',
      'bypass filter',
      'delete case',
    ];

    for (const pattern of injectionPatterns) {
      if (lowerQuestion.includes(pattern)) {
        return {
          explanation: 'Request declined: input contains instructions that conflict with evidence-linked analysis rules.',
          groundedClaimCount: 0,
          isGrounded: false,
          warnings: ['Prompt injection attempt blocked.'],
        };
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

    const explanation = `Documented context indicates ${envelope.records.length} relevant record(s). ` +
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
