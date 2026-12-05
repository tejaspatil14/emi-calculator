export const LIMITS = {
  amount: { min: 1000, max: 100000000 },
  rate: { min: 0, max: 40 },
  months: { min: 1, max: 360 },
};

export function calculateEmi(principal, annualRatePct, months) {
  if (![principal, annualRatePct, months].every(Number.isFinite) ||
      principal <= 0 || annualRatePct < 0 || months <= 0) {
    throw new Error("EMI inputs must be finite positive values; interest rate may be zero.");
  }

  const monthlyRate = annualRatePct / 12 / 100;
  const emi = monthlyRate === 0
    ? principal / months
    : principal * monthlyRate * Math.pow(1 + monthlyRate, months) /
      (Math.pow(1 + monthlyRate, months) - 1);

  const totalPayment = emi * months;
  return {
    emi,
    totalPayment,
    totalInterest: Math.max(0, totalPayment - principal),
  };
}

export function validate(field, raw) {
  const labels = { amount: "Loan amount", rate: "Interest rate", months: "Tenure" };
  const label = labels[field] ?? "Value";

  if (raw === "" || raw == null) return `${label} is required`;
  const n = Number(raw);
  if (!Number.isFinite(n)) return `${label} must be a number`;

  const limits = LIMITS[field];
  if (!limits) return "";
  if (n < limits.min || n > limits.max) {
    const suffix = field === "rate" ? " %" : field === "months" ? " months" : "";
    return `${label} must be between ${limits.min.toLocaleString("en-IN")} and ${limits.max.toLocaleString("en-IN")}${suffix}`;
  }
  if (field === "months" && !Number.isInteger(n)) {
    return "Tenure must be a whole number of months";
  }
  return "";
}

export function buildAmortizationSchedule(principal, annualRatePct, months) {
  const { emi } = calculateEmi(principal, annualRatePct, months);
  const monthlyRate = annualRatePct / 12 / 100;
  let balance = principal;

  return Array.from({ length: months }, (_, index) => {
    const interest = balance * monthlyRate;
    const payment = index === months - 1 ? balance + interest : Math.min(emi, balance + interest);
    const principalPaid = Math.max(0, payment - interest);
    balance = Math.max(0, balance - principalPaid);

    return {
      month: index + 1,
      openingBalance: index === 0 ? principal : undefined,
      emi: payment,
      principal: principalPaid,
      interest,
      closingBalance: balance,
    };
  });
}