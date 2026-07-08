import { addMonths, differenceInCalendarMonths } from "date-fns";

export type MortgageTerms = {
  originalPrincipal: number;
  annualInterestRate: number;
  termMonths: number;
  startDate: Date;
};

export type LoggedPayment = {
  date: Date;
  amount: number;
};

/**
 * A lender-recalculated standard payment, typically logged after an overpayment
 * when the borrower chooses to reduce the monthly payment and keep the original
 * term (rather than keep the payment the same and finish early). Everything
 * from effectiveDate onward uses newMonthlyPayment in place of whatever
 * standard payment was previously in effect.
 */
export type PaymentChange = {
  effectiveDate: Date;
  newMonthlyPayment: number;
};

export type AmortizationState = {
  standardMonthlyPayment: number;
  currentStandardMonthlyPayment: number;
  currentBalance: number;
  projectedPayoffDate: Date;
  totalInterestPaidToDate: number;
  totalPrincipalPaidToDate: number;
  monthsElapsed: number;
  isPaidOff: boolean;
};

const MAX_PROJECTION_MONTHS = 1200; // 100 years, safety cap against runaway loops

/** Standard fixed-rate monthly payment for a fully amortizing loan. */
export function calculateStandardMonthlyPayment(
  principal: number,
  annualInterestRate: number,
  termMonths: number
): number {
  const r = annualInterestRate / 12;
  if (r === 0) return principal / termMonths;
  const factor = Math.pow(1 + r, termMonths);
  return (principal * r * factor) / (factor - 1);
}

/** Sorts payment changes into (periodIndex, amount) pairs, ascending by period. */
function buildPaymentChangeSchedule(startDate: Date, paymentChanges: PaymentChange[]) {
  return paymentChanges
    .map((c) => ({
      periodIndex: Math.max(0, differenceInCalendarMonths(c.effectiveDate, startDate)),
      amount: c.newMonthlyPayment,
    }))
    .sort((a, b) => a.periodIndex - b.periodIndex);
}

/** The standard payment in effect for a given period: the most recent logged change
 *  whose effective period is <= periodIndex, or the original baseline if none apply yet. */
function effectivePaymentAt(
  periodIndex: number,
  baseline: number,
  schedule: { periodIndex: number; amount: number }[]
): number {
  let amount = baseline;
  for (const change of schedule) {
    if (change.periodIndex <= periodIndex) {
      amount = change.amount;
    } else {
      break;
    }
  }
  return amount;
}

/**
 * Walks the loan month-by-month from startDate to now, using logged payments where
 * present and assuming the standard payment (adjusted by any logged payment changes)
 * was made in any month with no logged payment. Then projects forward from the
 * current balance using the latest standard payment to estimate a payoff date.
 */
export function computeAmortizationState(
  mortgage: MortgageTerms,
  payments: LoggedPayment[],
  paymentChanges: PaymentChange[] = [],
  asOf: Date = new Date()
): AmortizationState {
  const { originalPrincipal, annualInterestRate, termMonths, startDate } = mortgage;
  const r = annualInterestRate / 12;
  const standardMonthlyPayment = calculateStandardMonthlyPayment(
    originalPrincipal,
    annualInterestRate,
    termMonths
  );
  const changeSchedule = buildPaymentChangeSchedule(startDate, paymentChanges);

  const paymentsByPeriod = new Map<number, number>();
  for (const p of payments) {
    const idx = differenceInCalendarMonths(p.date, startDate);
    if (idx < 0) continue;
    paymentsByPeriod.set(idx, (paymentsByPeriod.get(idx) ?? 0) + p.amount);
  }

  const monthsElapsed = Math.max(0, differenceInCalendarMonths(asOf, startDate));

  let balance = originalPrincipal;
  let totalInterestPaidToDate = 0;
  let totalPrincipalPaidToDate = 0;
  let payoffPeriodIndex: number | null = null;

  for (let i = 0; i < monthsElapsed; i++) {
    if (balance <= 0) {
      payoffPeriodIndex = payoffPeriodIndex ?? i;
      break;
    }
    const prevBalance = balance;
    const interest = balance * r;
    const payment = paymentsByPeriod.get(i) ?? effectivePaymentAt(i, standardMonthlyPayment, changeSchedule);
    balance = Math.max(balance - (payment - interest), 0);

    totalInterestPaidToDate += interest;
    totalPrincipalPaidToDate += prevBalance - balance;

    if (balance <= 0) payoffPeriodIndex = i;
  }

  const isPaidOff = balance <= 0;
  const currentStandardMonthlyPayment = effectivePaymentAt(monthsElapsed, standardMonthlyPayment, changeSchedule);

  let projectedPayoffDate: Date;
  if (isPaidOff && payoffPeriodIndex !== null) {
    projectedPayoffDate = addMonths(startDate, payoffPeriodIndex + 1);
  } else {
    let futureBalance = balance;
    let k = 0;
    while (futureBalance > 0 && k < MAX_PROJECTION_MONTHS) {
      const interest = futureBalance * r;
      const payment = effectivePaymentAt(monthsElapsed + k, standardMonthlyPayment, changeSchedule);
      futureBalance = Math.max(futureBalance - (payment - interest), 0);
      k++;
    }
    projectedPayoffDate = addMonths(startDate, monthsElapsed + k);
  }

  return {
    standardMonthlyPayment,
    currentStandardMonthlyPayment,
    currentBalance: balance,
    projectedPayoffDate,
    totalInterestPaidToDate,
    totalPrincipalPaidToDate,
    monthsElapsed,
    isPaidOff,
  };
}

/** Builds a balance-over-time series (one point per elapsed month, plus the projected future path) for charting. */
export function buildBalanceSeries(
  mortgage: MortgageTerms,
  payments: LoggedPayment[],
  paymentChanges: PaymentChange[] = [],
  asOf: Date = new Date()
): { date: Date; balance: number; projected: boolean }[] {
  const { originalPrincipal, annualInterestRate, termMonths, startDate } = mortgage;
  const r = annualInterestRate / 12;
  const standardMonthlyPayment = calculateStandardMonthlyPayment(
    originalPrincipal,
    annualInterestRate,
    termMonths
  );
  const changeSchedule = buildPaymentChangeSchedule(startDate, paymentChanges);

  const paymentsByPeriod = new Map<number, number>();
  for (const p of payments) {
    const idx = differenceInCalendarMonths(p.date, startDate);
    if (idx < 0) continue;
    paymentsByPeriod.set(idx, (paymentsByPeriod.get(idx) ?? 0) + p.amount);
  }

  const monthsElapsed = Math.max(0, differenceInCalendarMonths(asOf, startDate));

  const series: { date: Date; balance: number; projected: boolean }[] = [
    { date: startDate, balance: originalPrincipal, projected: false },
  ];

  let balance = originalPrincipal;
  let i = 0;
  for (; i < monthsElapsed && balance > 0; i++) {
    const interest = balance * r;
    const payment = paymentsByPeriod.get(i) ?? effectivePaymentAt(i, standardMonthlyPayment, changeSchedule);
    balance = Math.max(balance - (payment - interest), 0);
    series.push({ date: addMonths(startDate, i + 1), balance, projected: false });
  }

  let k = i;
  for (; balance > 0 && k < i + MAX_PROJECTION_MONTHS; k++) {
    const interest = balance * r;
    const payment = effectivePaymentAt(k, standardMonthlyPayment, changeSchedule);
    balance = Math.max(balance - (payment - interest), 0);
    series.push({ date: addMonths(startDate, k + 1), balance, projected: true });
  }

  return series;
}
