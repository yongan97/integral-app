import { db } from '@/lib/db';
import type { AppSettings, InstrumentRule, DataSnapshot } from './types';

/**
 * Settings Manager
 * Handles all application settings operations
 */
export class SettingsManager {
  private static readonly SETTINGS_KEYS = {
    APP_SETTINGS: 'appSettings',
    INSTRUMENT_RULES: 'instrumentRules',
  };

  /**
   * Get app settings
   */
  async getAppSettings(): Promise<AppSettings> {
    const settings = await db.settings
      .where('key')
      .equals(SettingsManager.SETTINGS_KEYS.APP_SETTINGS)
      .first();

    if (settings) {
      return JSON.parse(settings.value);
    }

    // Return defaults
    return {
      baseCurrency: 'ARS',
      numberFormat: 'es-AR',
      dateFormat: 'DD/MM/YYYY',
    };
  }

  /**
   * Update app settings
   */
  async updateAppSettings(settings: AppSettings): Promise<void> {
    const existing = await db.settings
      .where('key')
      .equals(SettingsManager.SETTINGS_KEYS.APP_SETTINGS)
      .first();

    if (existing) {
      await db.settings.update(existing.id, {
        value: JSON.stringify(settings),
      });
    } else {
      await db.settings.add({
        id: crypto.randomUUID(),
        key: SettingsManager.SETTINGS_KEYS.APP_SETTINGS,
        value: JSON.stringify(settings),
      });
    }
  }

  /**
   * Get instrument rules
   */
  async getInstrumentRules(): Promise<InstrumentRule[]> {
    const settings = await db.settings
      .where('key')
      .equals(SettingsManager.SETTINGS_KEYS.INSTRUMENT_RULES)
      .first();

    if (settings) {
      return JSON.parse(settings.value);
    }

    return [];
  }

  /**
   * Update instrument rules
   */
  async updateInstrumentRules(rules: InstrumentRule[]): Promise<void> {
    const existing = await db.settings
      .where('key')
      .equals(SettingsManager.SETTINGS_KEYS.INSTRUMENT_RULES)
      .first();

    if (existing) {
      await db.settings.update(existing.id, {
        value: JSON.stringify(rules),
      });
    } else {
      await db.settings.add({
        id: crypto.randomUUID(),
        key: SettingsManager.SETTINGS_KEYS.INSTRUMENT_RULES,
        value: JSON.stringify(rules),
      });
    }
  }

  /**
   * Add an instrument rule
   */
  async addInstrumentRule(rule: Omit<InstrumentRule, 'id' | 'createdAt'>): Promise<void> {
    const rules = await this.getInstrumentRules();

    const newRule: InstrumentRule = {
      ...rule,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    rules.push(newRule);
    await this.updateInstrumentRules(rules);
  }

  /**
   * Delete an instrument rule
   */
  async deleteInstrumentRule(ruleId: string): Promise<void> {
    const rules = await this.getInstrumentRules();
    const filtered = rules.filter(r => r.id !== ruleId);
    await this.updateInstrumentRules(filtered);
  }

  /**
   * Export complete data snapshot
   */
  async exportSnapshot(): Promise<DataSnapshot> {
    const [settings, institutions, holdings, transactions, cashflows, rules] = await Promise.all([
      this.getAppSettings(),
      db.institutions.toArray(),
      db.holdings.toArray(),
      db.transactions.toArray(),
      db.cashflows.toArray(),
      this.getInstrumentRules(),
    ]);

    const snapshot: DataSnapshot = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      baseCurrency: settings.baseCurrency,
      settings,
      institutions,
      holdings: holdings.map(h => ({
        ...h,
        asOfDate: h.asOfDate.toISOString(),
      })),
      transactions: transactions.map(t => ({
        ...t,
        tradeDate: t.tradeDate.toISOString(),
        settleDate: t.settleDate?.toISOString(),
      })),
      cashflows: cashflows.map(c => ({
        ...c,
        date: c.date.toISOString(),
      })),
      instrumentRules: rules,
      stats: {
        totalHoldings: holdings.length,
        totalTransactions: transactions.length,
        totalCashflows: cashflows.length,
        totalInstitutions: institutions.length,
      },
    };

    return snapshot;
  }

  /**
   * Import data snapshot
   */
  async importSnapshot(snapshot: DataSnapshot, options: { merge: boolean } = { merge: false }): Promise<void> {
    if (!options.merge) {
      // Clear all existing data
      await db.clearAll();
    }

    // Import settings
    await this.updateAppSettings(snapshot.settings);
    await this.updateInstrumentRules(snapshot.instrumentRules);

    // Import institutions
    for (const institution of snapshot.institutions) {
      if (options.merge) {
        const existing = await db.institutions.get(institution.id);
        if (!existing) {
          await db.institutions.add(institution);
        }
      } else {
        await db.institutions.add(institution);
      }
    }

    // Import holdings
    for (const holding of snapshot.holdings) {
      const holdingWithDate = {
        ...holding,
        asOfDate: new Date(holding.asOfDate),
      };

      if (options.merge) {
        const existing = await db.holdings.get(holdingWithDate.id);
        if (!existing) {
          await db.holdings.add(holdingWithDate);
        }
      } else {
        await db.holdings.add(holdingWithDate);
      }
    }

    // Import transactions
    for (const transaction of snapshot.transactions) {
      const transactionWithDate = {
        ...transaction,
        tradeDate: new Date(transaction.tradeDate),
        settleDate: transaction.settleDate ? new Date(transaction.settleDate) : undefined,
      };

      if (options.merge) {
        const existing = await db.transactions.get(transactionWithDate.id);
        if (!existing) {
          await db.transactions.add(transactionWithDate);
        }
      } else {
        await db.transactions.add(transactionWithDate);
      }
    }

    // Import cashflows
    for (const cashflow of snapshot.cashflows) {
      const cashflowWithDate = {
        ...cashflow,
        date: new Date(cashflow.date),
      };

      if (options.merge) {
        const existing = await db.cashflows.get(cashflowWithDate.id);
        if (!existing) {
          await db.cashflows.add(cashflowWithDate);
        }
      } else {
        await db.cashflows.add(cashflowWithDate);
      }
    }
  }

  /**
   * Download snapshot as JSON file
   */
  async downloadSnapshot(): Promise<void> {
    const snapshot = await this.exportSnapshot();
    const json = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `portfolio_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
}

// Singleton instance
export const settingsManager = new SettingsManager();
