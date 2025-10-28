"use client";

import React, { useState, useMemo } from 'react';

export const dynamic = 'force-dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EquityCurveChart } from '@/components/charts/equity-curve-chart';
import { useHistoricalData } from '@/hooks/use-historical-data';
import { formatCurrency, formatPercentage } from '@/lib/utils';
import { TrendingUp, TrendingDown, Calendar, DollarSign, Activity, ArrowUpDown, Download } from 'lucide-react';
import type { TransactionType } from '@/types/schemas';
import { VirtualizedList } from '@/components/ui/virtualized-list';

const VIRTUALIZATION_THRESHOLD = 5000;

export default function HistoricoPage() {
  const [baseCurrency, setBaseCurrency] = useState<string>('ARS');
  const [granularity, setGranularity] = useState<'day' | 'month'>('day');
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  // Transaction filters
  const [transactionTypeFilter, setTransactionTypeFilter] = useState<TransactionType | 'all'>('all');
  const [cashflowTypeFilter, setCashflowTypeFilter] = useState<'all' | 'inflow' | 'outflow'>('all');

  const { equityCurve, performanceMetrics, transactions, cashflows, isLoading } = useHistoricalData({
    startDate,
    endDate,
    baseCurrency,
  });

  // Filter transactions by type
  const filteredTransactions = useMemo(() => {
    if (transactionTypeFilter === 'all') return transactions;
    return transactions.filter(t => t.type === transactionTypeFilter);
  }, [transactions, transactionTypeFilter]);

  // Filter cashflows by type
  const filteredCashflows = useMemo(() => {
    if (cashflowTypeFilter === 'all') return cashflows;
    if (cashflowTypeFilter === 'inflow') return cashflows.filter(c => c.amount > 0);
    return cashflows.filter(c => c.amount < 0);
  }, [cashflows, cashflowTypeFilter]);

  // Export functions
  const exportTransactionsCSV = () => {
    const headers = ['Fecha', 'Tipo', 'Ticker', 'Cantidad', 'Precio', 'Monto', 'Comisiones', 'Moneda', 'Institución'];
    const rows = filteredTransactions.map(t => [
      t.tradeDate.toISOString().split('T')[0],
      t.type,
      t.ticker || '',
      t.quantity || '',
      t.price || '',
      t.amount,
      t.fees || '',
      t.currency,
      t.institutionName || '',
    ]);

    const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transacciones_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportCashflowsCSV = () => {
    const headers = ['Fecha', 'Monto', 'Moneda', 'Etiqueta', 'Institución'];
    const rows = filteredCashflows.map(c => [
      c.date.toISOString().split('T')[0],
      c.amount,
      c.currency,
      c.label,
      c.institutionName || '',
    ]);

    const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cashflows_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Transaction type icon
  const getTransactionIcon = (type: TransactionType) => {
    switch (type) {
      case 'BUY':
        return <ArrowUpDown className="h-4 w-4 text-blue-500" />;
      case 'SELL':
        return <ArrowUpDown className="h-4 w-4 text-green-500" />;
      case 'DIV':
      case 'COUPON':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'DEPOSIT':
        return <TrendingUp className="h-4 w-4 text-blue-500" />;
      case 'WITHDRAWAL':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      case 'FEE':
        return <TrendingDown className="h-4 w-4 text-orange-500" />;
      case 'FX':
        return <Activity className="h-4 w-4 text-purple-500" />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center h-96">
          <div className="text-center space-y-4">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
            <p className="text-muted-foreground">Cargando datos históricos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Histórico de Rendimientos</h1>
            <p className="text-muted-foreground">
              Análisis de rendimiento y evolución del patrimonio
            </p>
          </div>

          {/* Currency selector */}
          <div className="flex gap-2">
            <Button
              variant={baseCurrency === 'ARS' ? 'default' : 'outline'}
              onClick={() => setBaseCurrency('ARS')}
              size="sm"
            >
              ARS
            </Button>
            <Button
              variant={baseCurrency === 'USD' ? 'default' : 'outline'}
              onClick={() => setBaseCurrency('USD')}
              size="sm"
            >
              USD
            </Button>
          </div>
        </div>

        {/* Performance KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <div className="text-sm text-muted-foreground">TWR</div>
              </div>
              <div className="text-2xl font-bold mt-2">
                {formatPercentage(performanceMetrics.twr)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Time-Weighted Return</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-600" />
                <div className="text-sm text-muted-foreground">IRR</div>
              </div>
              <div className="text-2xl font-bold mt-2">
                {formatPercentage(performanceMetrics.irr)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Internal Rate of Return</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-red-600" />
                <div className="text-sm text-muted-foreground">Max DD</div>
              </div>
              <div className="text-2xl font-bold mt-2 text-red-600">
                {formatPercentage(-performanceMetrics.maxDrawdown)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Máximo Drawdown</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <div className="text-sm text-muted-foreground">Aportes</div>
              </div>
              <div className="text-2xl font-bold mt-2">
                {formatCurrency(performanceMetrics.totalDeposits, baseCurrency, { compact: true })}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Total depositado</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-orange-600" />
                <div className="text-sm text-muted-foreground">Retiros</div>
              </div>
              <div className="text-2xl font-bold mt-2">
                {formatCurrency(performanceMetrics.totalWithdrawals, baseCurrency, { compact: true })}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Total retirado</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-purple-600" />
                <div className="text-sm text-muted-foreground">Neto</div>
              </div>
              <div className="text-2xl font-bold mt-2">
                {formatCurrency(performanceMetrics.netCashflow, baseCurrency, { compact: true })}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Flujo neto</p>
            </CardContent>
          </Card>
        </div>

        {/* Equity Curve */}
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Curva de Patrimonio
                </CardTitle>
                <CardDescription>
                  Evolución del valor del portfolio en el tiempo
                </CardDescription>
              </div>

              {/* Granularity selector */}
              <div className="flex gap-2">
                <Button
                  variant={granularity === 'day' ? 'default' : 'outline'}
                  onClick={() => setGranularity('day')}
                  size="sm"
                >
                  Diario
                </Button>
                <Button
                  variant={granularity === 'month' ? 'default' : 'outline'}
                  onClick={() => setGranularity('month')}
                  size="sm"
                >
                  Mensual
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {equityCurve.length > 0 ? (
              <>
                <EquityCurveChart data={equityCurve} currency={baseCurrency} granularity={granularity} />
                <div className="mt-4 text-sm text-muted-foreground">
                  <p>
                    • <span className="text-blue-500">Línea azul</span>: Valor del patrimonio
                  </p>
                  <p>
                    • <span className="text-green-500">Puntos verdes</span>: Aportes de capital
                  </p>
                  <p>
                    • <span className="text-red-500">Puntos rojos</span>: Retiros de capital
                  </p>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                No hay datos disponibles. Importa documentos desde la página de Ingesta.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Transactions and Cashflows */}
        <Tabs defaultValue="transactions" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="transactions" className="gap-2">
              <ArrowUpDown className="h-4 w-4" />
              Transacciones ({filteredTransactions.length})
            </TabsTrigger>
            <TabsTrigger value="cashflows" className="gap-2">
              <Activity className="h-4 w-4" />
              Cashflows ({filteredCashflows.length})
            </TabsTrigger>
          </TabsList>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <CardTitle>Historial de Transacciones</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={exportTransactionsCSV}>
                      <Download className="h-4 w-4 mr-2" />
                      Exportar CSV
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  <Button
                    variant={transactionTypeFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTransactionTypeFilter('all')}
                  >
                    Todas
                  </Button>
                  {['BUY', 'SELL', 'DIV', 'COUPON', 'FEE', 'DEPOSIT', 'WITHDRAWAL', 'FX'].map(type => (
                    <Button
                      key={type}
                      variant={transactionTypeFilter === type ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setTransactionTypeFilter(type as TransactionType)}
                    >
                      {type}
                    </Button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.length > VIRTUALIZATION_THRESHOLD ? (
                    <VirtualizedList
                      items={filteredTransactions}
                      estimateSize={100}
                      renderItem={(transaction) => (
                        <div
                          className="flex flex-col md:flex-row md:items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                        <div className="flex items-center gap-3">
                          {getTransactionIcon(transaction.type)}
                          <div>
                            <div className="font-medium flex items-center gap-2">
                              {transaction.ticker && (
                                <span className="text-primary">{transaction.ticker}</span>
                              )}
                              <Badge variant="secondary">{transaction.type}</Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {transaction.tradeDate.toLocaleDateString('es-AR')}
                              {transaction.institutionName && ` • ${transaction.institutionName}`}
                            </div>
                            {transaction.description && (
                              <div className="text-xs text-muted-foreground mt-1">
                                {transaction.description}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right mt-2 md:mt-0">
                          <div className="font-bold">
                            {formatCurrency(transaction.amount, transaction.currency)}
                          </div>
                          {transaction.quantity && transaction.price && (
                            <div className="text-sm text-muted-foreground">
                              {transaction.quantity} × {formatCurrency(transaction.price, transaction.currency)}
                            </div>
                          )}
                          {transaction.fees && transaction.fees > 0 && (
                            <div className="text-xs text-orange-600">
                              Comisión: {formatCurrency(transaction.fees, transaction.currency)}
                            </div>
                          )}
                        </div>
                      </div>
                      )}
                    />
                  ) : (
                    <div className="space-y-2">
                      {filteredTransactions.map((transaction) => (
                        <div
                          key={transaction.id}
                          className="flex flex-col md:flex-row md:items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            {getTransactionIcon(transaction.type)}
                            <div>
                              <div className="font-medium flex items-center gap-2">
                                {transaction.ticker && (
                                  <span className="text-primary">{transaction.ticker}</span>
                                )}
                                <Badge variant="secondary">{transaction.type}</Badge>
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {transaction.tradeDate.toLocaleDateString('es-AR')}
                                {transaction.institutionName && ` • ${transaction.institutionName}`}
                              </div>
                              {transaction.description && (
                                <div className="text-xs text-muted-foreground mt-1">
                                  {transaction.description}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-right mt-2 md:mt-0">
                            <div className="font-bold">
                              {formatCurrency(transaction.amount, transaction.currency)}
                            </div>
                            {transaction.quantity && transaction.price && (
                              <div className="text-sm text-muted-foreground">
                                {transaction.quantity} × {formatCurrency(transaction.price, transaction.currency)}
                              </div>
                            )}
                            {transaction.fees && transaction.fees > 0 && (
                              <div className="text-xs text-orange-600">
                                Comisión: {formatCurrency(transaction.fees, transaction.currency)}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    No hay transacciones para mostrar
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cashflows Tab */}
          <TabsContent value="cashflows" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <CardTitle>Flujos de Caja</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={exportCashflowsCSV}>
                      <Download className="h-4 w-4 mr-2" />
                      Exportar CSV
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  <Button
                    variant={cashflowTypeFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCashflowTypeFilter('all')}
                  >
                    Todos
                  </Button>
                  <Button
                    variant={cashflowTypeFilter === 'inflow' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCashflowTypeFilter('inflow')}
                  >
                    Ingresos
                  </Button>
                  <Button
                    variant={cashflowTypeFilter === 'outflow' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCashflowTypeFilter('outflow')}
                  >
                    Egresos
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {filteredCashflows.length > 0 ? (
                  <div className="space-y-2">
                    {filteredCashflows.map((cashflow) => (
                      <div
                        key={cashflow.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {cashflow.amount > 0 ? (
                            <TrendingUp className="h-4 w-4 text-green-600" />
                          ) : (
                            <TrendingDown className="h-4 w-4 text-red-600" />
                          )}
                          <div>
                            <div className="font-medium">{cashflow.label}</div>
                            <div className="text-sm text-muted-foreground">
                              {cashflow.date.toLocaleDateString('es-AR')}
                              {cashflow.institutionName && ` • ${cashflow.institutionName}`}
                            </div>
                          </div>
                        </div>
                        <div className={`font-bold ${cashflow.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {cashflow.amount > 0 ? '+' : ''}
                          {formatCurrency(cashflow.amount, cashflow.currency)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    No hay cashflows para mostrar
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
