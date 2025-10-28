"use client";

import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '@/lib/db';
import type { Holding, Transaction, Cashflow, Institution } from '@/types/schemas';
import { buildEquityCurve, calculatePerformanceMetrics, type EquityPoint, type PerformanceMetrics } from '@/lib/calculations/performance';

export interface HistoricalDataFilters {
  startDate?: Date;
  endDate?: Date;
  baseCurrency: string;
  institutionIds?: string[];
}

export interface TransactionWithInstitution extends Transaction {
  institutionName?: string;
}

export interface CashflowWithInstitution extends Cashflow {
  institutionName?: string;
}

export function useHistoricalData(filters: HistoricalDataFilters) {
  const { startDate, endDate, baseCurrency, institutionIds } = filters;

  // Load all data with live queries
  const holdings = useLiveQuery(() => db.holdings.toArray(), []);
  const transactions = useLiveQuery(() => db.transactions.toArray(), []);
  const cashflows = useLiveQuery(() => db.cashflows.toArray(), []);
  const institutions = useLiveQuery(() => db.institutions.toArray(), []);

  // Filter and process data
  const filteredData = useMemo(() => {
    if (!holdings || !transactions || !cashflows || !institutions) {
      return null;
    }

    // Create institution lookup
    const institutionMap = new Map(institutions.map(i => [i.id, i.name]));

    // Filter holdings by date range and currency
    const filteredHoldings = holdings.filter(h => {
      if (h.currency !== baseCurrency) return false;
      if (startDate && h.asOfDate < startDate) return false;
      if (endDate && h.asOfDate > endDate) return false;
      if (institutionIds && institutionIds.length > 0 && !institutionIds.includes(h.institutionId)) return false;
      return true;
    });

    // Filter transactions by date range and currency
    const filteredTransactions: TransactionWithInstitution[] = transactions
      .filter(t => {
        if (t.currency !== baseCurrency) return false;
        if (startDate && t.tradeDate < startDate) return false;
        if (endDate && t.tradeDate > endDate) return false;
        if (institutionIds && institutionIds.length > 0 && !institutionIds.includes(t.institutionId)) return false;
        return true;
      })
      .map(t => ({
        ...t,
        institutionName: institutionMap.get(t.institutionId),
      }))
      .sort((a, b) => b.tradeDate.getTime() - a.tradeDate.getTime());

    // Filter cashflows by date range and currency
    const filteredCashflows: CashflowWithInstitution[] = cashflows
      .filter(c => {
        if (c.currency !== baseCurrency) return false;
        if (startDate && c.date < startDate) return false;
        if (endDate && c.date > endDate) return false;
        if (institutionIds && institutionIds.length > 0 && c.institutionId && !institutionIds.includes(c.institutionId)) return false;
        return true;
      })
      .map(c => ({
        ...c,
        institutionName: c.institutionId ? institutionMap.get(c.institutionId) : undefined,
      }))
      .sort((a, b) => b.date.getTime() - a.date.getTime());

    return {
      holdings: filteredHoldings,
      transactions: filteredTransactions,
      cashflows: filteredCashflows,
    };
  }, [holdings, transactions, cashflows, institutions, startDate, endDate, baseCurrency, institutionIds]);

  // Build equity curve
  const equityCurve = useMemo((): EquityPoint[] => {
    if (!filteredData) return [];

    const { holdings, cashflows } = filteredData;

    return buildEquityCurve(
      holdings.map(h => ({
        asOfDate: h.asOfDate,
        marketValue: h.marketValue,
        currency: h.currency,
      })),
      cashflows.map(c => ({
        date: c.date,
        amount: c.amount,
        currency: c.currency,
      })),
      baseCurrency
    );
  }, [filteredData, baseCurrency]);

  // Calculate performance metrics
  const performanceMetrics = useMemo((): PerformanceMetrics => {
    if (equityCurve.length === 0) {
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

    return calculatePerformanceMetrics(equityCurve);
  }, [equityCurve]);

  const isLoading = !holdings || !transactions || !cashflows || !institutions;

  return {
    holdings: filteredData?.holdings || [],
    transactions: filteredData?.transactions || [],
    cashflows: filteredData?.cashflows || [],
    equityCurve,
    performanceMetrics,
    isLoading,
  };
}
