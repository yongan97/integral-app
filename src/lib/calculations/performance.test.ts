import { describe, it, expect } from 'vitest';
import {
  calculateTWR,
  calculateIRR,
  calculateMaxDrawdown,
  calculatePerformanceMetrics,
  type EquityPoint,
} from './performance';

describe('Performance Calculations', () => {
  describe('calculateTWR', () => {
    it('should return 0 for less than 2 points', () => {
      const points: EquityPoint[] = [{ date: new Date('2024-01-01'), value: 100000 }];
      expect(calculateTWR(points)).toBe(0);
    });

    it('should calculate simple growth without cashflows', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-12-31'), value: 110000 },
      ];
      const twr = calculateTWR(points);
      expect(twr).toBeCloseTo(10, 1); // 10% growth
    });

    it('should handle positive cashflow correctly', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-06-01'), value: 110000, cashflow: 10000 }, // Deposit of 10k
        { date: new Date('2024-12-31'), value: 125000 },
      ];
      const twr = calculateTWR(points);
      // First period: 100k -> 110k (before deposit) = 10% growth
      // After deposit: 120k
      // Second period: 120k -> 125k = 4.17% growth
      // Total TWR ≈ 13-14%
      expect(twr).toBeGreaterThan(10);
      expect(twr).toBeLessThan(15);
    });

    it('should handle negative cashflow correctly', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-06-01'), value: 90000, cashflow: -10000 }, // Withdrawal
        { date: new Date('2024-12-31'), value: 100000 },
      ];
      const twr = calculateTWR(points);
      expect(twr).toBeGreaterThan(0);
    });
  });

  describe('calculateIRR', () => {
    it('should return 0 for less than 2 points', () => {
      const points: EquityPoint[] = [{ date: new Date('2024-01-01'), value: 100000 }];
      expect(calculateIRR(points)).toBe(0);
    });

    it('should calculate IRR for simple growth', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2025-01-01'), value: 110000 },
      ];
      const irr = calculateIRR(points);
      expect(irr).toBeCloseTo(10, 0); // ~10% annual return
    });

    it('should account for cashflow timing', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-06-01'), value: 110000, cashflow: 10000 },
        { date: new Date('2024-12-31'), value: 125000 },
      ];
      const irr = calculateIRR(points);
      // IRR should be lower than simple growth due to cashflow timing
      expect(irr).toBeGreaterThan(5);
      expect(irr).toBeLessThan(15);
    });
  });

  describe('calculateMaxDrawdown', () => {
    it('should return 0 for less than 2 points', () => {
      const points: EquityPoint[] = [{ date: new Date('2024-01-01'), value: 100000 }];
      expect(calculateMaxDrawdown(points)).toBe(0);
    });

    it('should return 0 for always increasing values', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-06-01'), value: 110000 },
        { date: new Date('2024-12-31'), value: 120000 },
      ];
      expect(calculateMaxDrawdown(points)).toBe(0);
    });

    it('should calculate max drawdown correctly', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-03-01'), value: 120000 }, // Peak
        { date: new Date('2024-06-01'), value: 90000 }, // Trough (-25%)
        { date: new Date('2024-12-31'), value: 110000 },
      ];
      const maxDrawdown = calculateMaxDrawdown(points);
      expect(maxDrawdown).toBeCloseTo(25, 1); // 25% drawdown
    });

    it('should use highest peak for drawdown calculation', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-03-01'), value: 110000 },
        { date: new Date('2024-06-01'), value: 105000 },
        { date: new Date('2024-09-01'), value: 130000 }, // Highest peak
        { date: new Date('2024-12-31'), value: 100000 }, // -23% from peak
      ];
      const maxDrawdown = calculateMaxDrawdown(points);
      expect(maxDrawdown).toBeCloseTo(23.1, 0);
    });
  });

  describe('calculatePerformanceMetrics', () => {
    it('should return zeros for empty array', () => {
      const metrics = calculatePerformanceMetrics([]);
      expect(metrics.twr).toBe(0);
      expect(metrics.irr).toBe(0);
      expect(metrics.maxDrawdown).toBe(0);
      expect(metrics.totalDeposits).toBe(0);
      expect(metrics.totalWithdrawals).toBe(0);
    });

    it('should calculate all metrics correctly', () => {
      const points: EquityPoint[] = [
        { date: new Date('2024-01-01'), value: 100000 },
        { date: new Date('2024-03-01'), value: 110000, cashflow: 10000 },
        { date: new Date('2024-06-01'), value: 115000 },
        { date: new Date('2024-09-01'), value: 125000, cashflow: -5000 },
        { date: new Date('2024-12-31'), value: 130000 },
      ];

      const metrics = calculatePerformanceMetrics(points);

      expect(metrics.totalDeposits).toBe(10000);
      expect(metrics.totalWithdrawals).toBe(5000);
      expect(metrics.netCashflow).toBe(5000);
      expect(metrics.startValue).toBe(100000);
      expect(metrics.endValue).toBe(130000);
      expect(metrics.totalReturn).toBe(25000); // 130k - 100k - 5k net cashflow
      expect(metrics.twr).toBeGreaterThan(0);
      expect(metrics.irr).toBeGreaterThan(0);
    });
  });
});
