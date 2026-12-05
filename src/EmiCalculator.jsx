import { useMemo, useState } from "react";
import { buildAmortizationSchedule, calculateEmi, LIMITS, validate } from "./emi.js";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const money = (value) => currency.format(Number.isFinite(value) ? value : 0);

function Field({ id, label, value, onChange, min, max, step, suffix, error, hint }) {
  return (
    <div className="field">
      <div className="field-heading">
        <label htmlFor={id}>{label}</label>
        <span className="field-value">{value === "" ? "—" : `${number.format(Number(value))}${suffix ?? ""}`}</span>
      </div>
      <input
        id={id}
        className="number-input"
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-hint ${id}-error`}
      />
      <input
        className="range-input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value === "" ? min : Math.min(max, Math.max(min, Number(value)))}
        onChange={(event) => onChange(event.target.value)}
        aria-label={`${label} slider`}
      />
      <div className="range-labels"><span>{hint}</span><span>{number.format(max)}{suffix ?? ""}</span></div>
      <p className="error" id={`${id}-error`} role="alert">{error || ""}</p>
      <span className="sr-only" id={`${id}-hint`}>{hint}</span>
    </div>
  );
}

function downloadCsv(rows) {
  const headings = ["Month", "EMI", "Principal", "Interest", "Closing balance"];
  const lines = rows.map((row) => [
    row.month, row.emi.toFixed(2), row.principal.toFixed(2),
    row.interest.toFixed(2), row.closingBalance.toFixed(2),
  ].join(","));
  const csv = [headings.join(","), ...lines].join("\\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "loan-amortization-schedule.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function EmiCalculator({ defaults = {} }) {
  const [amount, setAmount] = useState(String(defaults.amount ?? 2500000));
  const [rate, setRate] = useState(String(defaults.rate ?? 8.5));
  const [tenure, setTenure] = useState(String(defaults.tenure ?? 20));
  const [unit, setUnit] = useState("years");
  const [showSchedule, setShowSchedule] = useState(false);
  const [dark, setDark] = useState(false);
  const [attempted, setAttempted] = useState(false);

  const months = tenure === "" ? NaN : Number(tenure) * (unit === "years" ? 12 : 1);
  const errors = {
    amount: validate("amount", amount),
    rate: validate("rate", rate),
    months: validate("months", months),
  };
  const valid = !errors.amount && !errors.rate && !errors.months;
  const result = useMemo(
    () => valid ? calculateEmi(Number(amount), Number(rate), months) : null,
    [amount, rate, months, valid]
  );
  const schedule = useMemo(
    () => result ? buildAmortizationSchedule(Number(amount), Number(rate), months) : [],
    [amount, rate, months, result]
  );
  const principalShare = result ? Number(amount) / result.totalPayment * 100 : 0;
  const interestShare = result ? result.totalInterest / result.totalPayment * 100 : 0;

  const reset = () => {
    setAmount("2500000");
    setRate("8.5");
    setTenure("20");
    setUnit("years");
    setAttempted(false);
    setShowSchedule(false);
  };

  const fieldError = (key) => attempted ? errors[key] : "";

  return (
    <main className={`app-shell ${dark ? "dark" : ""}`}>
      <header className="topbar">
        <a className="brand" href="#" aria-label="EMI Planner home">
          <span className="brand-mark">₹</span><span>EMI<span className="brand-light">Planner</span></span>
        </a>
        <div className="top-actions">
          <span className="secure-note"><span className="status-dot" /> Calculations happen on your device</span>
          <button className="icon-button" onClick={() => setDark((value) => !value)} aria-label="Toggle color theme">
            {dark ? "☀" : "☾"}
          </button>
        </div>
      </header>

      <section className="intro">
        <p className="eyebrow">SMARTER BORROWING STARTS HERE</p>
        <h1>Plan your loan.<br /><span>Own your future.</span></h1>
        <p className="intro-copy">Adjust your loan details and understand exactly what your monthly commitment looks like.</p>
      </section>

      <section className="calculator-layout" aria-label="Loan EMI calculator">
        <div className="panel input-panel">
          <div className="panel-title">
            <div><p className="eyebrow">YOUR LOAN DETAILS</p><h2>Set your numbers</h2></div>
            <button className="text-button" onClick={reset}>↺ Reset</button>
          </div>

          <Field id="amount" label="Loan amount" value={amount} onChange={setAmount}
            min={LIMITS.amount.min} max={LIMITS.amount.max} step={10000} suffix=""
            hint="₹1,000" error={fieldError("amount")} />
          <Field id="rate" label="Interest rate" value={rate} onChange={setRate}
            min={LIMITS.rate.min} max={LIMITS.rate.max} step={0.1} suffix="%"
            hint="0%" error={fieldError("rate")} />
          <div className="field">
            <div className="field-heading">
              <label htmlFor="tenure">Loan tenure</label>
              <div className="unit-toggle" role="group" aria-label="Tenure unit">
                <button className={unit === "years" ? "selected" : ""} onClick={() => setUnit("years")}>Years</button>
                <button className={unit === "months" ? "selected" : ""} onClick={() => setUnit("months")}>Months</button>
              </div>
            </div>
            <input id="tenure" className="number-input" type="number" min="1"
              max={unit === "years" ? 30 : 360} step="1" value={tenure}
              onChange={(event) => setTenure(event.target.value)}
              aria-invalid={Boolean(fieldError("months"))} aria-describedby="tenure-error" />
            <input className="range-input" type="range" min="1" max={unit === "years" ? 30 : 360}
              step="1" value={tenure === "" ? 1 : Math.min(unit === "years" ? 30 : 360, Math.max(1, Number(tenure)))}
              onChange={(event) => setTenure(event.target.value)} aria-label="Loan tenure slider" />
            <div className="range-labels"><span>1 {unit === "years" ? "year" : "month"}</span><span>{unit === "years" ? "30 years" : "360 months"}</span></div>
            <p className="error" id="tenure-error" role="alert">{fieldError("months")}</p>
          </div>
          <div className="assumption-note"><span>ⓘ</span> Estimates use a monthly reducing-balance interest calculation. Actual lender terms may differ.</div>
          <button className="calculate-button" onClick={() => setAttempted(true)}>Calculate my EMI <span>→</span></button>
        </div>

        <div className="panel result-panel" aria-live="polite">
          {result ? (
            <>
              <div className="result-heading"><div><p className="eyebrow">YOUR MONTHLY COMMITMENT</p><h2>Estimated EMI</h2></div><span className="result-icon">↗</span></div>
              <p className="emi-value">{money(result.emi)}<span>/ month</span></p>
              <div className="result-divider" />
              <div className="summary-grid">
                <div><span className="summary-label">Principal amount</span><strong>{money(Number(amount))}</strong></div>
                <div><span className="summary-label">Total interest</span><strong>{money(result.totalInterest)}</strong></div>
                <div><span className="summary-label">Total payment</span><strong>{money(result.totalPayment)}</strong></div>
                <div><span className="summary-label">Loan duration</span><strong>{number.format(months)} months</strong></div>
              </div>
              <div className="breakdown">
                <div className="breakdown-heading"><strong>Payment breakdown</strong><span>{money(result.totalPayment)}</span></div>
                <div className="donut-wrap">
                  <div className="donut" style={{ background: `conic-gradient(#6558e8 0 ${principalShare}%, #f4a64f ${principalShare}% 100%)` }}>
                    <div className="donut-hole"><strong>{Math.round(principalShare)}%</strong><span>principal</span></div>
                  </div>
                  <div className="legend">
                    <div><i className="legend-dot principal-dot" /><span>Principal</span><strong>{money(Number(amount))}</strong></div>
                    <div><i className="legend-dot interest-dot" /><span>Interest</span><strong>{money(result.totalInterest)}</strong></div>
                  </div>
                </div>
                <p className="interest-caption">Interest makes up {interestShare.toFixed(1)}% of your total repayment.</p>
              </div>
              <button className="schedule-button" onClick={() => setShowSchedule((value) => !value)}>
                {showSchedule ? "Hide" : "View"} repayment schedule <span>{showSchedule ? "↑" : "↓"}</span>
              </button>
            </>
          ) : (
            <div className="empty-state"><span className="empty-icon">₹</span><h2>Your EMI breakdown</h2><p>Enter valid loan details to see your monthly EMI, total interest and repayment breakdown.</p></div>
          )}
        </div>
      </section>

      {showSchedule && result && (
        <section className="panel schedule-panel">
          <div className="schedule-header">
            <div><p className="eyebrow">MONTH-BY-MONTH VIEW</p><h2>Amortization schedule</h2><p className="schedule-subtitle">See how each payment reduces your outstanding loan.</p></div>
            <button className="download-button" onClick={() => downloadCsv(schedule)}>↓ Export CSV</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Month</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead>
              <tbody>{schedule.map((row) => (
                <tr key={row.month}><td>{row.month}</td><td>{money(row.emi)}</td><td>{money(row.principal)}</td><td>{money(row.interest)}</td><td>{money(row.closingBalance)}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <p className="table-footnote">Amounts are rounded for display. The CSV contains values to two decimal places.</p>
        </section>
      )}

      <footer className="footer"><span>EMI Planner</span><span>For educational planning only · Not a loan offer</span></footer>
    </main>
  );
}