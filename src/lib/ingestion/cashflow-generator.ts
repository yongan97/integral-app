import type { Transaction, Cashflow, TransactionType } from '@/types/schemas';

/**
 * Generate a unique hash for deduplication
 */
export function generateTransactionHash(transaction: Omit<Transaction, 'id' | 'hash'>): string {
  const components = [
    transaction.tradeDate.toISOString().split('T')[0],
    transaction.type,
    transaction.ticker || '',
    transaction.amount.toFixed(2),
    transaction.currency,
    transaction.institutionId,
  ];

  const hashString = components.join('|');

  // Simple hash function compatible with both browser and Node.js
  const encoder = new TextEncoder();
  const data = encoder.encode(hashString);
  return Array.from(data)
    .reduce((hash, byte) => {
      return ((hash << 5) - hash) + byte;
    }, 0)
    .toString(36);
}

/**
 * Generate cashflows from transactions
 * Groups by date and currency
 */
export function generateCashflowsFromTransactions(
  transactions: Transaction[],
  institutionId: string,
  documentId?: string
): Cashflow[] {
  const cashflows: Cashflow[] = [];

  // Group transactions by date and currency
  const groups = new Map<string, {
    date: Date;
    currency: string;
    transactions: Transaction[];
    netAmount: number;
  }>();

  for (const transaction of transactions) {
    const key = `${transaction.tradeDate.toISOString().split('T')[0]}-${transaction.currency}`;

    if (!groups.has(key)) {
      groups.set(key, {
        date: transaction.tradeDate,
        currency: transaction.currency,
        transactions: [],
        netAmount: 0,
      });
    }

    const group = groups.get(key)!;
    group.transactions.push(transaction);

    // Calculate net cash flow effect
    const cashEffect = calculateCashEffect(transaction);
    group.netAmount += cashEffect;
  }

  // Create cashflow entries for each group
  for (const [, group] of groups) {
    if (Math.abs(group.netAmount) < 0.01) continue; // Skip near-zero amounts

    // Create a summary label
    const typeCount = group.transactions.reduce((acc, t) => {
      acc[t.type] = (acc[t.type] || 0) + 1;
      return acc;
    }, {} as Record<TransactionType, number>);

    const labels = Object.entries(typeCount)
      .map(([type, count]) => `${count}x ${type}`)
      .join(', ');

    cashflows.push({
      id: crypto.randomUUID(),
      date: group.date,
      amount: group.netAmount,
      currency: group.currency,
      label: labels,
      institutionId,
      documentId,
    });
  }

  return cashflows;
}

/**
 * Calculate net cash effect of a transaction
 * Positive = cash inflow, Negative = cash outflow
 */
function calculateCashEffect(transaction: Transaction): number {
  switch (transaction.type) {
    case 'BUY':
      // Buying costs cash (negative)
      return -Math.abs(transaction.amount) - (transaction.fees || 0);

    case 'SELL':
      // Selling generates cash (positive)
      return Math.abs(transaction.amount) - (transaction.fees || 0);

    case 'DIV':
    case 'COUPON':
      // Income (positive)
      return Math.abs(transaction.amount);

    case 'FEE':
      // Costs cash (negative)
      return -Math.abs(transaction.amount);

    case 'DEPOSIT':
      // Cash in (positive)
      return Math.abs(transaction.amount);

    case 'WITHDRAWAL':
      // Cash out (negative)
      return -Math.abs(transaction.amount);

    case 'FX':
      // Net effect already in amount
      return transaction.amount;

    default:
      console.warn(`Unknown transaction type: ${transaction.type}`);
      return 0;
  }
}

/**
 * Validate if a transaction is a duplicate based on hash
 */
export async function isTransactionDuplicate(
  hash: string,
  existingTransactions: Transaction[]
): Promise<boolean> {
  return existingTransactions.some(t => t.hash === hash);
}

/**
 * Create a detailed transaction from partial data
 */
export function normalizeTransaction(
  partialTransaction: Omit<Transaction, 'id' | 'hash'>,
  institutionId: string,
  documentId?: string
): Transaction {
  const hash = generateTransactionHash(partialTransaction);

  return {
    ...partialTransaction,
    id: crypto.randomUUID(),
    hash,
    institutionId,
    documentId,
  };
}
