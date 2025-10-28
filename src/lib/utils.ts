import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format currency values
 */
export function formatCurrency(
  value: number,
  currency: string = 'ARS',
  options?: { compact?: boolean; minimumFractionDigits?: number; maximumFractionDigits?: number }
) {
  const { compact = false, minimumFractionDigits = 0, maximumFractionDigits = 0 } = options || {};

  if (compact && Math.abs(value) >= 1000000) {
    // Format as millions
    const millions = value / 1000000;
    return `${new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency === 'USD' ? 'USD' : 'ARS',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(millions)}M`;
  }

  if (compact && Math.abs(value) >= 1000) {
    // Format as thousands
    const thousands = value / 1000;
    return `${new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency === 'USD' ? 'USD' : 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(thousands)}K`;
  }

  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency === 'USD' ? 'USD' : 'ARS',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(value);
}

/**
 * Format percentage values
 */
export function formatPercentage(value: number, decimals: number = 2) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`;
}
