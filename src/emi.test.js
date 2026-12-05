import { describe, it, expect } from "vitest";
import { calculateEmi, validate, buildAmortizationSchedule } from "./emi.js";

describe("calculateEmi", () => {
  it("matches a known value (10L @ 10% for 12 months)", () => {
    expect(calculateEmi(1000000, 10, 12).emi).toBeCloseTo(87915.89, 1);
  });

  it("handles 0% interest", () => {
    const result = calculateEmi(120000, 0, 12);
    expect(result.emi).toBe(10000);
    expect(result.totalInterest).toBe(0);
  });

  it("rejects invalid calculation inputs", () => {
    expect(() => calculateEmi(0, 10, 12)).toThrow();
  });
});

describe("validate", () => {
  it("flags empty, out-of-range and fractional months", () => {
    expect(validate("amount", "")).toMatch(/required/);
    expect(validate("rate", "99")).toMatch(/between/);
    expect(validate("months", "6.5")).toMatch(/whole/);
    expect(validate("amount", "500000")).toBe("");
  });
});

describe("buildAmortizationSchedule", () => {
  it("reduces the outstanding balance to zero", () => {
    const rows = buildAmortizationSchedule(120000, 12, 12);
    expect(rows).toHaveLength(12);
    expect(rows.at(-1).closingBalance).toBe(0);
    expect(rows[0].interest).toBeCloseTo(1200, 2);
  });
});