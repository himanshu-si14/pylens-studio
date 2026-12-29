import type {
  ErrorFamily,
  KcMasteryState,
  KnowledgeComponent,
  UnscaffoldingStage,
} from '../types/schema';

/**
 * Performance Factors Analysis (PFA) logistic model (PRD §6.2, Eq. 1).
 * m(i, K) = sum_{j in K} (beta_j + gamma_j * s_{i,j} + rho_j * f_{i,j})
 * P(mastery) = 1 / (1 + e^{-m(i, K)})
 */
export function sigmoid(logit: number): number {
  return 1 / (1 + Math.exp(-logit));
}

export function computePfaMastery(
  kcs: KnowledgeComponent[],
  states: Record<string, KcMasteryState>
): { logit: number; probability: number } {
  if (kcs.length === 0) {
    return { logit: 0, probability: 0.5 };
  }
  let logit = 0;
  for (const kc of kcs) {
    const st = states[kc.kcId];
    const s = st?.successCount ?? 0;
    const f = st?.failureCount ?? 0;
    logit += kc.beta + kc.gamma * s + kc.rho * f;
  }
  const normalized = logit / Math.sqrt(kcs.length);
  return {
    logit: Number(normalized.toFixed(3)),
    probability: Number(sigmoid(normalized).toFixed(3)),
  };
}

export function updateSingleKcMastery(
  kc: KnowledgeComponent,
  prev: KcMasteryState | undefined,
  passed: boolean
): KcMasteryState {
  const successCount = (prev?.successCount ?? 0) + (passed ? 1 : 0);
  const failureCount = (prev?.failureCount ?? 0) + (passed ? 0 : 1);
  const pfaLogit = Number((kc.beta + kc.gamma * successCount + kc.rho * failureCount).toFixed(3));
  const pfaProb = Number(sigmoid(pfaLogit).toFixed(3));
  return {
    kcId: kc.kcId,
    successCount,
    failureCount,
    pfaLogit,
    pfaProb,
  };
}

/**
 * Adaptive Rung Recommendation (PRD §6.2):
 * < 0.65 -> Rung 1 (Adaptive Parsons)
 * 0.65..0.80 -> Rung 2 (Faded Example)
 * > 0.80 -> Rung 3 (Guided Write-Code) or Rung 4 (Transfer)
 */
export function recommendRung(probability: number): 1 | 2 | 3 | 4 {
  if (probability < 0.65) return 1;
  if (probability <= 0.8) return 2;
  if (probability <= 0.9) return 3;
  return 4;
}

/**
 * Progressive Error Unscaffolding Stage (PRD §2.5):
 * < 0.40 mastery -> Stage 1 (Novice Support: raw + 2-sentence explanation)
 * 0.40..0.75 -> Stage 2 (Fading Prompt: raw + collapsed "Translate Traceback")
 * > 0.75 -> Stage 3 (Fluent Debugging: raw only + Whyline jump)
 */
export function getUnscaffoldingStage(mastery: number): UnscaffoldingStage {
  if (mastery < 0.4) return 1;
  if (mastery <= 0.75) return 2;
  return 3;
}

export const ALL_ERROR_FAMILIES: ErrorFamily[] = [
  'SyntaxError',
  'IndentationError',
  'NameError',
  'TypeError',
  'ValueError',
  'IndexError',
  'KeyError',
  'ZeroDivisionError',
  'FileNotFoundError',
];

export function initialErrorFamilyMastery(): Record<ErrorFamily, number> {
  return {
    SyntaxError: 0.32,
    IndentationError: 0.35,
    NameError: 0.28,
    TypeError: 0.25,
    ValueError: 0.26,
    IndexError: 0.22,
    KeyError: 0.24,
    ZeroDivisionError: 0.3,
    FileNotFoundError: 0.2,
  };
}
