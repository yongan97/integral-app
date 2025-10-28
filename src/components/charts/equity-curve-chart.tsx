"use client";

import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceDot } from 'recharts';
import type { EquityPoint } from '@/lib/calculations/performance';
import { formatCurrency } from '@/lib/utils';

interface EquityCurveChartProps {
  data: EquityPoint[];
  currency: string;
  granularity?: 'day' | 'month';
}

export function EquityCurveChart({ data, currency, granularity = 'day' }: EquityCurveChartProps) {
  // Aggregate by granularity
  const aggregatedData = React.useMemo(() => {
    if (granularity === 'day') {
      return data.map(point => ({
        date: point.date.toISOString().split('T')[0],
        value: point.value,
        cashflow: point.cashflow,
        timestamp: point.date.getTime(),
      }));
    }

    // Aggregate by month - take last value of each month
    const monthlyMap = new Map<string, { date: string; value: number; cashflow?: number; timestamp: number }>();

    for (const point of data) {
      const monthKey = `${point.date.getFullYear()}-${String(point.date.getMonth() + 1).padStart(2, '0')}`;
      const existing = monthlyMap.get(monthKey);

      if (!existing || point.date.getTime() > existing.timestamp) {
        monthlyMap.set(monthKey, {
          date: monthKey,
          value: point.value,
          cashflow: point.cashflow,
          timestamp: point.date.getTime(),
        });
      }
    }

    return Array.from(monthlyMap.values()).sort((a, b) => a.timestamp - b.timestamp);
  }, [data, granularity]);

  if (aggregatedData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[400px] text-muted-foreground">
        No hay datos disponibles para el rango seleccionado
      </div>
    );
  }

  // Find cashflow points for markers
  const cashflowPoints = aggregatedData.filter(d => d.cashflow && Math.abs(d.cashflow) > 0);

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={aggregatedData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          dataKey="date"
          stroke="#6b7280"
          style={{ fontSize: '12px' }}
          tickFormatter={(value) => {
            if (granularity === 'month') {
              const [year, month] = value.split('-');
              return `${month}/${year.slice(2)}`;
            }
            const parts = value.split('-');
            return `${parts[2]}/${parts[1]}`;
          }}
        />
        <YAxis
          stroke="#6b7280"
          style={{ fontSize: '12px' }}
          tickFormatter={(value) => formatCurrency(value, currency, { compact: true })}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '6px',
            padding: '8px 12px',
          }}
          labelStyle={{ fontWeight: 'bold', marginBottom: '4px' }}
          formatter={(value: number, name: string) => {
            if (name === 'value') {
              return [formatCurrency(value, currency), 'Patrimonio'];
            }
            if (name === 'cashflow') {
              return [formatCurrency(value, currency), 'Flujo de Caja'];
            }
            return [value, name];
          }}
          labelFormatter={(label) => {
            if (granularity === 'month') {
              const [year, month] = label.split('-');
              const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
              return `${monthNames[parseInt(month) - 1]} ${year}`;
            }
            const parts = label.split('-');
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
          }}
        />
        <Legend
          wrapperStyle={{ paddingTop: '20px' }}
          iconType="line"
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#3b82f6"
          strokeWidth={2}
          dot={false}
          name="Patrimonio"
          activeDot={{ r: 6 }}
        />
        {/* Mark cashflow points */}
        {cashflowPoints.map((point, index) => (
          <ReferenceDot
            key={`cashflow-${index}`}
            x={point.date}
            y={point.value}
            r={4}
            fill={point.cashflow! > 0 ? '#10b981' : '#ef4444'}
            stroke="white"
            strokeWidth={1}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
