/**
 * Financial performance calculations
 * TWR, IRR, Max Drawdown, etc.
 */

export interface EquityPoint {
  date: Date;
  value: number;
  cashflow?: number;
}

export interface PerformanceMetrics {
  twr: number; // Time-Weighted Return (%)
  irr: number; // Internal Rate of Return (%)
  maxDrawdown: number; // Maximum Drawdown (%)
  totalDeposits: number;
  totalWithdrawals: number;
  netCashflow: number;
  startValue: number;
  endValue: number;
  totalReturn: number;
}

/**
 * Calculate Time-Weighted Return (TWR)
 * Eliminates the effect of cash flows
 */
export function calculateTWR(equityPoints: EquityPoint[]): number {
  if (equityPoints.length < 2) return 0;

  let cumulativeReturn = 1;

  for (let i = 1; i < equityPoints.length; i++) {
    const prevPoint = equityPoints[i - 1];
    const currentPoint = equityPoints[i];

    // Adjust for cashflow
    const adjustedPrevValue = prevPoint.value + (currentPoint.cashflow || 0);

    if (adjustedPrevValue > 0) {
      const periodReturn = (currentPoint.value - adjustedPrevValue) / adjustedPrevValue;
      cumulativeReturn *= (1 + periodReturn);
    }
  }

  return (cumulativeReturn - 1) * 100;
}

/**
 * Calculate Internal Rate of Return (IRR) using Newton-Raphson method
 * Money-weighted return that accounts for timing and size of cash flows
 */
export function calculateIRR(equityPoints: EquityPoint[]): number {
  if (equityPoints.length < 2) return 0;

  // Build cashflow array: initial investment (negative), intermediate flows, final value (positive)
  const cashflows: { date: Date; amount: number }[] = [];

  // Initial investment (negative of first value)
  cashflows.push({
    date: equityPoints[0].date,
    amount: -equityPoints[0].value,
  });

  // Intermediate cashflows
  for (let i = 1; i < equityPoints.length; i++) {
    if (equityPoints[i].cashflow && equityPoints[i].cashflow !== 0) {
      cashflows.push({
        date: equityPoints[i].date,
        amount: -equityPoints[i].cashflow!,
      });
    }
  }

  // Final value (positive)
  const lastPoint = equityPoints[equityPoints.length - 1];
  cashflows.push({
    date: lastPoint.date,
    amount: lastPoint.value,
  });

  // Newton-Raphson method to find IRR
  const startDate = equityPoints[0].date.getTime();
  let rate = 0.1; // Initial guess: 10%
  const maxIterations = 100;
  const tolerance = 0.000001;

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    let npv = 0;
    let dnpv = 0;

    for (const cf of cashflows) {
      const years = (cf.date.getTime() - startDate) / (365.25 * 24 * 60 * 60 * 1000);
      const discount = Math.pow(1 + rate, years);

      npv += cf.amount / discount;
      dnpv -= (years * cf.amount) / (discount * (1 + rate));
    }

    if (Math.abs(npv) < tolerance) {
      return rate * 100;
    }

    if (dnpv === 0) {
      break; // Avoid division by zero
    }

    rate = rate - npv / dnpv;

    // Boundary check
    if (rate < -0.99) rate = -0.99;
    if (rate > 10) rate = 10;
  }

  return rate * 100;
}

/**
 * Calculate Maximum Drawdown
 * Largest peak-to-trough decline in portfolio value
 */
export function calculateMaxDrawdown(equityPoints: EquityPoint[]): number {
  if (equityPoints.length < 2) return 0;

  let maxDrawdown = 0;
  let peak = equityPoints[0].value;

  for (const point of equityPoints) {
    if (point.value > peak) {
      peak = point.value;
    }

    const drawdown = ((peak - point.value) / peak) * 100;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }

  return maxDrawdown;
}

/**
 * Calculate all performance metrics
 */
export function calculatePerformanceMetrics(equityPoints: EquityPoint[]): PerformanceMetrics {
  if (equityPoints.length === 0) {
    return {
      twr: 0,
      irr: 0,
      maxDrawdown: 0,
      totalDeposits: 0,
      totalWithdrawals: 0,
      netCashflow: 0,
      startValue: 0,
      endValue: 0,
      totalReturn: 0,
    };
  }

  const twr = calculateTWR(equityPoints);
  const irr = calculateIRR(equityPoints);
  const maxDrawdown = calculateMaxDrawdown(equityPoints);

  let totalDeposits = 0;
  let totalWithdrawals = 0;

  for (const point of equityPoints) {
    if (point.cashflow) {
      if (point.cashflow > 0) {
        totalDeposits += point.cashflow;
      } else {
        totalWithdrawals += Math.abs(point.cashflow);
      }
    }
  }

  const startValue = equityPoints[0].value;
  const endValue = equityPoints[equityPoints.length - 1].value;
  const netCashflow = totalDeposits - totalWithdrawals;
  const totalReturn = endValue - startValue - netCashflow;

  return {
    twr,
    irr,
    maxDrawdown,
    totalDeposits,
    totalWithdrawals,
    netCashflow,
    startValue,
    endValue,
    totalReturn,
  };
}

/**
 * Build equity curve from holdings snapshots and cashflows
 * MVP version using "marks" (as-of dates) from holdings + cashflows
 */
export function buildEquityCurve(
  holdings: Array<{ asOfDate: Date; marketValue: number; currency: string }>,
  cashflows: Array<{ date: Date; amount: number; currency: string }>,
  baseCurrency: string
): EquityPoint[] {
  // Group holdings by date
  const holdingsByDate = new Map<string, number>();

  for (const holding of holdings) {
    if (holding.currency !== baseCurrency) continue; // Skip non-base currency for MVP

    const dateKey = holding.asOfDate.toISOString().split('T')[0];
    holdingsByDate.set(
      dateKey,
      (holdingsByDate.get(dateKey) || 0) + holding.marketValue
    );
  }

  // Group cashflows by date
  const cashflowsByDate = new Map<string, number>();

  for (const cashflow of cashflows) {
    if (cashflow.currency !== baseCurrency) continue; // Skip non-base currency for MVP

    const dateKey = cashflow.date.toISOString().split('T')[0];
    cashflowsByDate.set(
      dateKey,
      (cashflowsByDate.get(dateKey) || 0) + cashflow.amount
    );
  }

  // Merge dates and create equity points
  const allDates = new Set([
    ...Array.from(holdingsByDate.keys()),
    ...Array.from(cashflowsByDate.keys()),
  ]);

  const equityPoints: EquityPoint[] = [];
  let cumulativeCashflow = 0;

  for (const dateKey of Array.from(allDates).sort()) {
    const date = new Date(dateKey + 'T00:00:00');
    const holdingValue = holdingsByDate.get(dateKey) || 0;
    const cashflow = cashflowsByDate.get(dateKey) || 0;

    cumulativeCashflow += cashflow;

    // If we have holdings value, use it; otherwise carry forward previous value + cashflow
    let value = holdingValue;
    if (holdingValue === 0 && equityPoints.length > 0) {
      value = equityPoints[equityPoints.length - 1].value;
    }

    equityPoints.push({
      date,
      value: value + cumulativeCashflow,
      cashflow: cashflow !== 0 ? cashflow : undefined,
    });
  }

  return equityPoints.sort((a, b) => a.date.getTime() - b.date.getTime());
}
