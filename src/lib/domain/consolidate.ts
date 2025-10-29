import type { Holding, Account, Position, Consolidation } from "@/lib/types";

/**
 * Consolida holdings de múltiples cuentas en posiciones agregadas
 */
export function consolidateHoldings(
  holdings: Holding[],
  accounts: Account[]
): Consolidation {
  const accountMap = new Map(accounts.map((acc) => [acc.id, acc]));

  // Agrupar por ticker
  const byTicker = new Map<
    string,
    {
      totalQuantity: number;
      totalCost: number;
      currentPrice: number;
      holdings: (Holding & { accountName: string })[];
    }
  >();

  holdings.forEach((holding) => {
    const account = accountMap.get(holding.accountId);
    if (!account) return;

    const existing = byTicker.get(holding.ticker);
    const quantity = parseFloat(holding.quantity);
    const avgPrice = parseFloat(holding.averagePrice);
    const currentPrice = holding.currentPrice ? parseFloat(holding.currentPrice) : avgPrice;
    const cost = quantity * avgPrice;

    if (existing) {
      existing.totalQuantity += quantity;
      existing.totalCost += cost;
      existing.currentPrice = currentPrice; // Usar el precio más reciente
      existing.holdings.push({ ...holding, accountName: account.name });
    } else {
      byTicker.set(holding.ticker, {
        totalQuantity: quantity,
        totalCost: cost,
        currentPrice,
        holdings: [{ ...holding, accountName: account.name }],
      });
    }
  });

  // Crear posiciones
  const positions: Position[] = [];
  let totalValue = 0;
  let totalCost = 0;

  byTicker.forEach((data, ticker) => {
    const averagePrice = data.totalCost / data.totalQuantity;
    const currentValue = data.totalQuantity * data.currentPrice;
    const gainLoss = currentValue - data.totalCost;
    const gainLossPercent = (gainLoss / data.totalCost) * 100;

    totalValue += currentValue;
    totalCost += data.totalCost;

    // Crear una posición por cada holding individual
    data.holdings.forEach((holding) => {
      const qty = parseFloat(holding.quantity);
      const cost = qty * parseFloat(holding.averagePrice);
      const value = qty * data.currentPrice;
      const gl = value - cost;
      const glp = (gl / cost) * 100;

      positions.push({
        ticker,
        quantity: qty,
        averagePrice: parseFloat(holding.averagePrice),
        currentPrice: data.currentPrice,
        totalCost: cost,
        currentValue: value,
        gainLoss: gl,
        gainLossPercent: glp,
        accountId: holding.accountId,
        accountName: holding.accountName,
      });
    });
  });

  // Agrupar por cuenta
  const byAccount: Record<
    string,
    { positions: Position[]; totalValue: number; totalCost: number }
  > = {};

  positions.forEach((pos) => {
    if (!byAccount[pos.accountId]) {
      byAccount[pos.accountId] = {
        positions: [],
        totalValue: 0,
        totalCost: 0,
      };
    }
    byAccount[pos.accountId].positions.push(pos);
    byAccount[pos.accountId].totalValue += pos.currentValue;
    byAccount[pos.accountId].totalCost += pos.totalCost;
  });

  // Consolidar por ticker
  const tickerMap: Record<
    string,
    { totalQuantity: number; averagePrice: number; accounts: string[] }
  > = {};

  byTicker.forEach((data, ticker) => {
    const accounts = Array.from(new Set(data.holdings.map((h) => h.accountName)));
    tickerMap[ticker] = {
      totalQuantity: data.totalQuantity,
      averagePrice: data.totalCost / data.totalQuantity,
      accounts,
    };
  });

  const totalGainLoss = totalValue - totalCost;
  const totalGainLossPercent = (totalGainLoss / totalCost) * 100;

  return {
    positions,
    totalValue,
    totalCost,
    totalGainLoss,
    totalGainLossPercent,
    byAccount,
    byTicker: tickerMap,
    currency: "ARS", // TODO: Hacer configurable
    lastUpdated: new Date(),
  };
}
