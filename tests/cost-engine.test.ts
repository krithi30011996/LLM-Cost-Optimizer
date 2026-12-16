import { describe, expect, it } from "vitest";
import { getModelById } from "@/lib/pricing/index";
import type { WorkloadLine } from "@/lib/validations/workload";
import {
  CalculationValidationError,
  MissingPricingError,
  calculateBatchSavings,
  calculateCachingSavings,
  calculateCommittedCapacityDiscount,
  calculateMonthlyCost,
  calculateRoutingSavings,
  evaluateModelDowngrades,
  runOptimizationEngine,
} from "@/lib/calculations/index";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "test-line-1",
    label: "Support Chatbot",
    provider: "openai",
    model: "gpt-4o",
    monthlyRequests: 100_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 50,
    batchablePct: 40,
    ...overrides,
  };
}

describe("LLM Cost Optimization Engine", () => {
  it("calculates exact current monthly cost from verified pricing", () => {
    // 100k * 3,000 = 300M input tokens @ $2.50/1M = $750
    // 100k * 500   = 50M output tokens @ $10.00/1M = $500
    // Total = $1,250.00
    const cost = calculateMonthlyCost(makeLine());
    expect(cost.monthlyInputTokens).toBe(300_000_000);
    expect(cost.monthlyOutputTokens).toBe(50_000_000);
    expect(cost.inputCostUsd).toBeCloseTo(750, 6);
    expect(cost.outputCostUsd).toBeCloseTo(500, 6);
    expect(cost.totalMonthlyCostUsd).toBeCloseTo(1250, 6);
  });

  it("recommends up to 3 eligible cheaper models respecting quality guardrails", () => {
    const frontierLine = makeLine({ qualityRequirement: "frontier" });
    const frontierBaseline = calculateMonthlyCost(frontierLine);
    const frontierResult = evaluateModelDowngrades(
      frontierLine,
      frontierBaseline
    );

    expect(frontierResult.topRecommendations.length).toBeLessThanOrEqual(3);
    expect(frontierResult.topRecommendations.length).toBeGreaterThan(0);
    for (const rec of frontierResult.topRecommendations) {
      expect(rec.qualityTier).toBe("flagship");
      expect(rec.estimatedMonthlyCostUsd).toBeLessThan(
        frontierBaseline.totalMonthlyCostUsd
      );
    }

    const cheapestLine = makeLine({ qualityRequirement: "cheapest" });
    const cheapestBaseline = calculateMonthlyCost(cheapestLine);
    const cheapestResult = evaluateModelDowngrades(
      cheapestLine,
      cheapestBaseline
    );
    expect(cheapestResult.topRecommendations).toHaveLength(3);
    expect(cheapestResult.selectedModel.quality.tier).toBe("economy");
  });

  it("calculates prompt caching savings with provider minimums and write fees", () => {
    const line = makeLine({ avgInputTokens: 4_000, repeatedPrefixPct: 50 });
    const model = getModelById("gpt-4o")!;
    const cost = calculateMonthlyCost(line, model);

    // 400M input tokens * 50% = 200M cached tokens
    // Savings = 200 * ($2.50 - $1.25) = $250.00 (OpenAI has $0 write fee)
    const caching = calculateCachingSavings(line, model, cost);
    expect(caching.step.applied).toBe(true);
    expect(caching.step.savingsUsd).toBeCloseTo(250, 6);

    // Below 1,024-token minimum prefix -> caching does not trigger
    const shortPrefixLine = makeLine({
      avgInputTokens: 1_000,
      repeatedPrefixPct: 50,
    });
    const shortCost = calculateMonthlyCost(shortPrefixLine, model);
    const shortCaching = calculateCachingSavings(
      shortPrefixLine,
      model,
      shortCost
    );
    expect(shortCaching.step.applied).toBe(false);
    expect(shortCaching.step.savingsUsd).toBe(0);
  });

  it("applies batch pricing strictly to the batchable traffic share", () => {
    const line = makeLine({ batchablePct: 40 });
    const model = getModelById("gpt-4o")!; // 50% batch discount
    const batch = calculateBatchSavings(line, model, 1000);

    // 40% of $1,000 = $400 eligible; 50% off = $200 savings
    expect(batch.step.applied).toBe(true);
    expect(batch.step.savingsUsd).toBeCloseTo(200, 6);
    expect(batch.realtimeRemainingCostUsd).toBeCloseTo(600, 6);
    expect(batch.batchRemainingCostUsd).toBeCloseTo(200, 6);
    expect(batch.step.costAfterUsd).toBeCloseTo(800, 6);
  });

  it("calculates routing optimization on non-batchable traffic and skips frontier", () => {
    const line = makeLine({ qualityRequirement: "good_enough" });
    const model = getModelById("gpt-4o")!;
    const routing = calculateRoutingSavings(line, model, 800, 600, 0.4);

    expect(routing.step.applied).toBe(true);
    expect(routing.routingBreakdown).not.toBeNull();
    expect(routing.routingBreakdown?.simpleTrafficPct).toBe(40);
    expect(routing.routingBreakdown?.complexTrafficPct).toBe(60);
    expect(routing.step.savingsUsd).toBeGreaterThan(0);

    // Must skip routing when qualityRequirement === "frontier"
    const frontierLine = makeLine({ qualityRequirement: "frontier" });
    const frontierRouting = calculateRoutingSavings(
      frontierLine,
      model,
      800,
      600,
      0.4
    );
    expect(frontierRouting.step.applied).toBe(false);
    expect(frontierRouting.step.savingsUsd).toBe(0);
  });

  it("prevents double-counting across the 6-step sequential pipeline", () => {
    const line = makeLine({
      provider: "openai",
      model: "gpt-4o",
      monthlyRequests: 200_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 1_000,
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 50,
      batchablePct: 50,
    });

    const report = runOptimizationEngine([line]);
    const lineResult = report.perLineBreakdown[0]!;

    // Verify exact conservation of cost: sum(step.savingsUsd) === baseline - optimized
    const sumOfStepSavings = lineResult.steps.reduce(
      (sum, step) => sum + step.savingsUsd,
      0
    );
    const expectedTotalSavings =
      lineResult.baseline.totalMonthlyCostUsd -
      lineResult.optimizedMonthlyCostUsd;

    expect(sumOfStepSavings).toBeCloseTo(expectedTotalSavings, 6);

    // Verify each step's costBeforeUsd chains from the previous step's costAfterUsd
    for (let i = 1; i < lineResult.steps.length; i++) {
      expect(lineResult.steps[i]!.costBeforeUsd).toBeCloseTo(
        lineResult.steps[i - 1]!.costAfterUsd,
        6
      );
    }

    // Optimized cost must remain strictly positive and savings < 100%
    expect(lineResult.optimizedMonthlyCostUsd).toBeGreaterThan(0);
    expect(report.savingsPercentage).toBeLessThan(100);
    expect(report.highlightCommittedCapacity).toBe(true);
  });

  it("handles zero requests, unsupported caching/batch, and already-efficient workloads", () => {
    // Zero requests
    const zeroReport = runOptimizationEngine([
      makeLine({ monthlyRequests: 0 }),
    ]);
    expect(zeroReport.currentMonthlyCostUsd).toBe(0);
    expect(zeroReport.optimizedMonthlyCostUsd).toBe(0);
    expect(zeroReport.status).toBe("already_optimized");
    expect(zeroReport.suggestPriceDropAlerts).toBe(true);

    // Unsupported caching (Groq)
    const groqModel = getModelById("llama-3.3-70b-versatile")!;
    const groqLine = makeLine({
      provider: "groq",
      model: groqModel.id,
    });
    const groqCost = calculateMonthlyCost(groqLine, groqModel);
    expect(
      calculateCachingSavings(groqLine, groqModel, groqCost).step.applied
    ).toBe(false);

    // Unsupported batch (DeepSeek)
    const deepseekModel = getModelById("deepseek-v4-pro")!;
    const deepseekLine = makeLine({
      provider: "deepseek",
      model: deepseekModel.id,
      batchablePct: 80,
    });
    expect(
      calculateBatchSavings(deepseekLine, deepseekModel, 500).step.applied
    ).toBe(false);

    // Already-efficient small workload (<$50/mo savings)
    const tinyReport = runOptimizationEngine([
      makeLine({
        provider: "groq",
        model: "llama-3.1-8b-instant",
        monthlyRequests: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 100,
        qualityRequirement: "cheapest",
        repeatedPrefixPct: 0,
        batchablePct: 0,
      }),
    ]);
    expect(tinyReport.monthlySavingsUsd).toBeLessThan(50);
    expect(tinyReport.status).toBe("already_optimized");
    expect(tinyReport.suggestPriceDropAlerts).toBe(true);
  });

  it("throws typed errors for missing pricing and invalid inputs", () => {
    expect(() =>
      calculateMonthlyCost(makeLine({ model: "non-existent-model" }))
    ).toThrow(MissingPricingError);

    expect(() =>
      calculateMonthlyCost(makeLine({ avgInputTokens: -5 }))
    ).toThrow(CalculationValidationError);

    expect(() => runOptimizationEngine([])).toThrow(CalculationValidationError);

    const committed = calculateCommittedCapacityDiscount(1000);
    expect(committed.savingsUsd).toBeCloseTo(200, 6);
  });
});
