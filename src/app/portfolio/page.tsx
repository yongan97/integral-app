"use client";

import React, { useState, useMemo } from 'react';

export const dynamic = 'force-dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu';
import {
  TrendingUp,
  Briefcase,
  Building2,
  DollarSign,
  Download,
  Filter,
  Edit2,
  Loader2,
  FileText,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { usePortfolioData } from '@/hooks/use-portfolio-data';
import type { InstrumentCategory } from '@/types/schemas';
import { db } from '@/lib/db';
import { useToast } from '@/hooks/use-toast';

const CATEGORY_COLORS: Record<InstrumentCategory, string> = {
  ACCION: '#3b82f6',  // blue
  CEDEAR: '#8b5cf6',  // purple
  BONO: '#10b981',    // green
  ON: '#f59e0b',      // amber
  FONDO: '#ec4899',   // pink
  CASH: '#6b7280',    // gray
  OTRO: '#64748b',    // slate
};

const CATEGORY_LABELS: Record<InstrumentCategory, string> = {
  ACCION: 'Acciones',
  CEDEAR: 'CEDEARs',
  BONO: 'Bonos',
  ON: 'ONs',
  FONDO: 'Fondos',
  CASH: 'Efectivo',
  OTRO: 'Otros',
};

export default function PortfolioPage() {
  const { consolidatedHoldings, stats, institutions, isLoading } = usePortfolioData();
  const { toast } = useToast();

  // Filters
  const [selectedInstitutions, setSelectedInstitutions] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<InstrumentCategory[]>([]);
  const [selectedCurrency, setSelectedCurrency] = useState<string>('all');

  // Reclassify dialog
  const [reclassifyDialog, setReclassifyDialog] = useState<{
    open: boolean;
    ticker?: string;
    currentCategory?: InstrumentCategory;
  }>({ open: false });
  const [newCategory, setNewCategory] = useState<InstrumentCategory | ''>('');

  // Filtered holdings
  const filteredHoldings = useMemo(() => {
    return consolidatedHoldings.filter(holding => {
      // Filter by institution
      if (selectedInstitutions.length > 0) {
        const hasMatchingInstitution = holding.institutions.some(inst =>
          selectedInstitutions.includes(inst)
        );
        if (!hasMatchingInstitution) return false;
      }

      // Filter by category
      if (selectedCategories.length > 0) {
        if (!selectedCategories.includes(holding.category)) return false;
      }

      // Filter by currency
      if (selectedCurrency !== 'all') {
        if (holding.currency !== selectedCurrency) return false;
      }

      return true;
    });
  }, [consolidatedHoldings, selectedInstitutions, selectedCategories, selectedCurrency]);

  // Recalculate stats for filtered data
  const filteredStats = useMemo(() => {
    const totalMV = filteredHoldings.reduce((sum, h) => sum + h.totalMarketValue, 0);
    const categoryBreakdown = filteredHoldings.reduce((acc, h) => {
      acc[h.category] = (acc[h.category] || 0) + h.totalMarketValue;
      return acc;
    }, {} as Record<InstrumentCategory, number>);

    const categoryPercentages = Object.entries(categoryBreakdown).reduce((acc, [cat, value]) => {
      acc[cat as InstrumentCategory] = totalMV > 0 ? (value / totalMV) * 100 : 0;
      return acc;
    }, {} as Record<InstrumentCategory, number>);

    const uniqueInstitutions = new Set(
      filteredHoldings.flatMap(h => h.institutions)
    );

    return {
      totalMarketValue: totalMV,
      categoryBreakdown,
      categoryPercentages,
      instrumentCount: filteredHoldings.length,
      institutionCount: uniqueInstitutions.size,
    };
  }, [filteredHoldings]);

  // Pie chart data
  const pieChartData = useMemo(() => {
    return Object.entries(filteredStats.categoryBreakdown)
      .map(([category, value]) => ({
        name: CATEGORY_LABELS[category as InstrumentCategory],
        value,
        category: category as InstrumentCategory,
        percentage: filteredStats.categoryPercentages[category as InstrumentCategory],
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [filteredStats]);

  // Reclassify category
  const handleReclassify = async () => {
    if (!reclassifyDialog.ticker || !newCategory) return;

    try {
      // Update all holdings with this ticker
      const holdingsToUpdate = await db.holdings
        .where('ticker')
        .equals(reclassifyDialog.ticker)
        .toArray();

      await db.transaction('rw', db.holdings, db.settings, async () => {
        // Update holdings
        for (const holding of holdingsToUpdate) {
          await db.holdings.update(holding.id, { category: newCategory });
        }

        // Save as an instrument rule
        const rulesSettings = await db.settings.where('key').equals('instrumentRules').first();
        const existingRules = rulesSettings ? JSON.parse(rulesSettings.value) : [];

        // Check if rule already exists for this ticker
        const ruleIndex = existingRules.findIndex(
          (r: any) => r.pattern === reclassifyDialog.ticker
        );

        const newRule = {
          pattern: reclassifyDialog.ticker,
          category: newCategory,
          source: 'user',
          createdAt: new Date().toISOString(),
        };

        if (ruleIndex >= 0) {
          existingRules[ruleIndex] = newRule;
        } else {
          existingRules.push(newRule);
        }

        if (rulesSettings) {
          await db.settings.update(rulesSettings.id, {
            value: JSON.stringify(existingRules),
          });
        } else {
          await db.settings.add({
            id: crypto.randomUUID(),
            key: 'instrumentRules',
            value: JSON.stringify(existingRules),
          });
        }
      });

      toast({
        title: 'Categoría actualizada',
        description: `${reclassifyDialog.ticker} ahora está clasificado como ${CATEGORY_LABELS[newCategory]}`,
      });

      setReclassifyDialog({ open: false });
      setNewCategory('');
    } catch (error) {
      console.error('Failed to reclassify:', error);
      toast({
        title: 'Error',
        description: 'No se pudo actualizar la categoría',
        variant: 'destructive',
      });
    }
  };

  // Export functions
  const exportToCSV = () => {
    const headers = ['Ticker', 'Nombre', 'Categoría', 'Cantidad', 'Precio Prom', 'Valor Mercado', 'Moneda', 'Instituciones'];
    const rows = filteredHoldings.map(h => [
      h.ticker,
      h.name,
      CATEGORY_LABELS[h.category],
      h.totalQuantity.toString(),
      h.avgPrice.toFixed(2),
      h.totalMarketValue.toFixed(2),
      h.currency,
      h.institutions.join('; '),
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'Exportado',
      description: 'Portfolio exportado a CSV',
    });
  };

  const exportToJSON = () => {
    const data = {
      exportDate: new Date().toISOString(),
      stats: filteredStats,
      holdings: filteredHoldings.map(h => ({
        ticker: h.ticker,
        name: h.name,
        category: h.category,
        quantity: h.totalQuantity,
        avgPrice: h.avgPrice,
        marketValue: h.totalMarketValue,
        currency: h.currency,
        institutions: h.institutions,
      })),
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'Exportado',
      description: 'Portfolio exportado a JSON',
    });
  };

  // Format currency
  const formatCurrency = (value: number, currency: string = 'ARS') => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency === 'USD' ? 'USD' : 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-4">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
            <p className="text-muted-foreground">Cargando portfolio...</p>
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (consolidatedHoldings.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
          <FileText className="h-16 w-16 text-muted-foreground/50" />
          <h2 className="text-2xl font-bold">No hay holdings en tu portfolio</h2>
          <p className="text-muted-foreground text-center max-w-md">
            Importa tus primeros documentos desde la página de Ingesta para comenzar a visualizar tu portfolio.
          </p>
          <Button asChild className="mt-4">
            <a href="/ingesta">Ir a Ingesta</a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Portfolio</h1>
          <p className="text-muted-foreground">
            Vista consolidada de tus inversiones
          </p>
        </div>

        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Formato</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup>
                <DropdownMenuRadioItem value="csv" onClick={exportToCSV}>
                  CSV
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="json" onClick={exportToJSON}>
                  JSON
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Valor Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold">
                {formatCurrency(filteredStats.totalMarketValue)}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Instrumentos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold">
                {filteredStats.instrumentCount}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Instituciones
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-purple-600" />
              <div className="text-2xl font-bold">
                {filteredStats.institutionCount}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Categorías
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-amber-600" />
              <div className="text-2xl font-bold">
                {Object.keys(filteredStats.categoryBreakdown).length}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          {/* Institution filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Building2 className="h-4 w-4" />
                Institución
                {selectedInstitutions.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {selectedInstitutions.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuLabel>Instituciones</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {institutions.map(inst => (
                <DropdownMenuCheckboxItem
                  key={inst.id}
                  checked={selectedInstitutions.includes(inst.name)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedInstitutions([...selectedInstitutions, inst.name]);
                    } else {
                      setSelectedInstitutions(
                        selectedInstitutions.filter(i => i !== inst.name)
                      );
                    }
                  }}
                >
                  {inst.name}
                </DropdownMenuCheckboxItem>
              ))}
              {selectedInstitutions.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => setSelectedInstitutions([])}
                  >
                    Limpiar
                  </Button>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Category filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Briefcase className="h-4 w-4" />
                Categoría
                {selectedCategories.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {selectedCategories.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuLabel>Categorías</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {Object.entries(CATEGORY_LABELS).map(([cat, label]) => (
                <DropdownMenuCheckboxItem
                  key={cat}
                  checked={selectedCategories.includes(cat as InstrumentCategory)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedCategories([...selectedCategories, cat as InstrumentCategory]);
                    } else {
                      setSelectedCategories(
                        selectedCategories.filter(c => c !== cat)
                      );
                    }
                  }}
                >
                  {label}
                </DropdownMenuCheckboxItem>
              ))}
              {selectedCategories.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => setSelectedCategories([])}
                  >
                    Limpiar
                  </Button>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Currency filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <DollarSign className="h-4 w-4" />
                Moneda: {selectedCurrency === 'all' ? 'Todas' : selectedCurrency}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Moneda</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={selectedCurrency} onValueChange={setSelectedCurrency}>
                <DropdownMenuRadioItem value="all">
                  Todas
                </DropdownMenuRadioItem>
                {stats.currencies.map(currency => (
                  <DropdownMenuRadioItem key={currency} value={currency}>
                    {currency}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {(selectedInstitutions.length > 0 || selectedCategories.length > 0 || selectedCurrency !== 'all') && (
            <Button
              variant="ghost"
              onClick={() => {
                setSelectedInstitutions([]);
                setSelectedCategories([]);
                setSelectedCurrency('all');
              }}
            >
              Limpiar todos
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Charts and breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Distribución por Categoría</CardTitle>
            <CardDescription>
              Porcentaje del portfolio por tipo de instrumento
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ percentage }: any) => `${percentage.toFixed(1)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.category]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No hay datos para mostrar
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Detalle por Categoría</CardTitle>
            <CardDescription>
              Valor de mercado por tipo de instrumento
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pieChartData.map(item => (
                <div key={item.category} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                    />
                    <span className="font-medium">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{formatCurrency(item.value)}</div>
                    <div className="text-sm text-muted-foreground">
                      {item.percentage.toFixed(2)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Holdings Table */}
      <Card>
        <CardHeader>
          <CardTitle>Holdings Consolidados</CardTitle>
          <CardDescription>
            {filteredHoldings.length} instrumentos • Total: {formatCurrency(filteredStats.totalMarketValue)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticker</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead className="text-right">Precio Prom</TableHead>
                  <TableHead className="text-right">Valor Mercado</TableHead>
                  <TableHead>Moneda</TableHead>
                  <TableHead>Instituciones</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHoldings.map((holding) => (
                  <TableRow key={holding.ticker}>
                    <TableCell className="font-mono font-bold">
                      {holding.ticker}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {holding.name}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        style={{
                          backgroundColor: `${CATEGORY_COLORS[holding.category]}20`,
                          color: CATEGORY_COLORS[holding.category],
                          borderColor: CATEGORY_COLORS[holding.category],
                        }}
                      >
                        {CATEGORY_LABELS[holding.category]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {holding.totalQuantity.toLocaleString('es-AR', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCurrency(holding.avgPrice, holding.currency)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {formatCurrency(holding.totalMarketValue, holding.currency)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{holding.currency}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {holding.institutions.map(inst => (
                          <Badge key={inst} variant="outline" className="text-xs">
                            {inst}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setReclassifyDialog({
                            open: true,
                            ticker: holding.ticker,
                            currentCategory: holding.category,
                          });
                          setNewCategory(holding.category);
                        }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Reclassify Dialog */}
      <Dialog open={reclassifyDialog.open} onOpenChange={(open) => setReclassifyDialog({ open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reclasificar {reclassifyDialog.ticker}</DialogTitle>
            <DialogDescription>
              Cambiar la categoría de este instrumento. Este cambio se aplicará a todos los holdings
              de {reclassifyDialog.ticker} y se guardará como una regla para futuras importaciones.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Categoría actual</label>
              <div>
                <Badge variant="secondary">
                  {reclassifyDialog.currentCategory && CATEGORY_LABELS[reclassifyDialog.currentCategory]}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Nueva categoría</label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    {newCategory ? CATEGORY_LABELS[newCategory] : 'Seleccionar categoría'}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-full">
                  <DropdownMenuRadioGroup
                    value={newCategory}
                    onValueChange={(val) => setNewCategory(val as InstrumentCategory)}
                  >
                    {Object.entries(CATEGORY_LABELS).map(([cat, label]) => (
                      <DropdownMenuRadioItem key={cat} value={cat}>
                        {label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setReclassifyDialog({ open: false })}>
              Cancelar
            </Button>
            <Button
              onClick={handleReclassify}
              disabled={!newCategory || newCategory === reclassifyDialog.currentCategory}
            >
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
