import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import type { Holding, Institution, InstrumentCategory } from '@/types/schemas';

export interface ConsolidatedHolding {
  ticker: string;
  name: string;
  category: InstrumentCategory;
  totalQuantity: number;
  avgPrice: number;
  totalMarketValue: number;
  currency: string;
  institutions: string[];
  holdings: Holding[];
}

export interface PortfolioStats {
  totalMarketValue: number;
  totalMarketValueUSD: number;
  categoryBreakdown: Record<InstrumentCategory, number>;
  categoryPercentages: Record<InstrumentCategory, number>;
  instrumentCount: number;
  institutionCount: number;
  currencies: string[];
}

export function usePortfolioData() {
  // Fetch all holdings
  const holdings = useLiveQuery(() => db.holdings.toArray(), []);

  // Fetch all institutions
  const institutions = useLiveQuery(() => db.institutions.toArray(), []);

  // Calculate consolidated holdings
  const consolidatedHoldings = useLiveQuery(async (): Promise<ConsolidatedHolding[]> => {
    const allHoldings = await db.holdings.toArray();
    const allInstitutions = await db.institutions.toArray();

    if (!allHoldings.length) return [];

    const institutionMap = new Map(allInstitutions.map(i => [i.id, i.name]));

    // Group by ticker
    const grouped = allHoldings.reduce((acc, holding) => {
      if (!acc[holding.ticker]) {
        acc[holding.ticker] = [];
      }
      acc[holding.ticker].push(holding);
      return acc;
    }, {} as Record<string, Holding[]>);

    // Consolidate each group
    return Object.entries(grouped).map(([ticker, holdings]) => {
      const totalQuantity = holdings.reduce((sum, h) => sum + h.quantity, 0);
      const totalMarketValue = holdings.reduce((sum, h) => sum + h.marketValue, 0);
      const avgPrice = totalQuantity > 0 ? totalMarketValue / totalQuantity : 0;

      const institutionIds = [...new Set(holdings.map(h => h.institutionId))];
      const institutionNames = institutionIds
        .map(id => institutionMap.get(id))
        .filter(Boolean) as string[];

      return {
        ticker,
        name: holdings[0].name,
        category: holdings[0].category,
        totalQuantity,
        avgPrice,
        totalMarketValue,
        currency: holdings[0].currency,
        institutions: institutionNames,
        holdings,
      };
    }).sort((a, b) => b.totalMarketValue - a.totalMarketValue);
  }, []);

  // Calculate portfolio stats
  const stats = useLiveQuery(async (): Promise<PortfolioStats> => {
    const allHoldings = await db.holdings.toArray();
    const allInstitutions = await db.institutions.toArray();

    if (!allHoldings.length) {
      return {
        totalMarketValue: 0,
        totalMarketValueUSD: 0,
        categoryBreakdown: {} as Record<InstrumentCategory, number>,
        categoryPercentages: {} as Record<InstrumentCategory, number>,
        instrumentCount: 0,
        institutionCount: 0,
        currencies: [],
      };
    }

    // Total market value (assuming all in same currency for now)
    const totalMarketValue = allHoldings.reduce((sum, h) => sum + h.marketValue, 0);

    // Category breakdown
    const categoryBreakdown = allHoldings.reduce((acc, h) => {
      acc[h.category] = (acc[h.category] || 0) + h.marketValue;
      return acc;
    }, {} as Record<InstrumentCategory, number>);

    // Category percentages
    const categoryPercentages = Object.entries(categoryBreakdown).reduce((acc, [cat, value]) => {
      acc[cat as InstrumentCategory] = (value / totalMarketValue) * 100;
      return acc;
    }, {} as Record<InstrumentCategory, number>);

    // Unique tickers
    const uniqueTickers = new Set(allHoldings.map(h => h.ticker));

    // Unique institutions
    const uniqueInstitutions = new Set(allHoldings.map(h => h.institutionId));

    // Unique currencies
    const currencies = [...new Set(allHoldings.map(h => h.currency))];

    return {
      totalMarketValue,
      totalMarketValueUSD: totalMarketValue, // TODO: implement currency conversion
      categoryBreakdown,
      categoryPercentages,
      instrumentCount: uniqueTickers.size,
      institutionCount: uniqueInstitutions.size,
      currencies,
    };
  }, []);

  return {
    holdings: holdings || [],
    institutions: institutions || [],
    consolidatedHoldings: consolidatedHoldings || [],
    stats: stats || {
      totalMarketValue: 0,
      totalMarketValueUSD: 0,
      categoryBreakdown: {} as Record<InstrumentCategory, number>,
      categoryPercentages: {} as Record<InstrumentCategory, number>,
      instrumentCount: 0,
      institutionCount: 0,
      currencies: [],
    },
    isLoading: holdings === undefined || institutions === undefined || consolidatedHoldings === undefined || stats === undefined,
  };
}
