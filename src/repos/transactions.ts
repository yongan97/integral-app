import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/db';
import type { Transaction } from '@/types/schemas';
import { TransactionSchema } from '@/types/schemas';

// Repository class
export class TransactionsRepository {
  // Create
  async create(transaction: Omit<Transaction, 'id'>): Promise<Transaction> {
    const validatedTransaction = TransactionSchema.omit({ id: true }).parse(transaction);
    const id = await db.transactions.add({ ...validatedTransaction, id: crypto.randomUUID() });
    return await this.findById(id as string);
  }

  // Read
  async findAll(): Promise<Transaction[]> {
    return await db.transactions.orderBy('tradeDate').reverse().toArray();
  }

  async findById(id: string): Promise<Transaction> {
    const transaction = await db.transactions.get(id);
    if (!transaction) throw new Error(`Transaction with id ${id} not found`);
    return transaction;
  }

  async findByTicker(ticker: string): Promise<Transaction[]> {
    return await db.transactions.where('ticker').equals(ticker).toArray();
  }

  async findByInstitution(institutionId: string): Promise<Transaction[]> {
    return await db.transactions.where('institutionId').equals(institutionId).toArray();
  }

  async findByType(type: string): Promise<Transaction[]> {
    return await db.transactions.where('type').equals(type).toArray();
  }

  async findByDateRange(from: Date, to: Date): Promise<Transaction[]> {
    return await db.transactions
      .where('tradeDate')
      .between(from, to, true, true)
      .toArray();
  }

  // Update
  async update(id: string, updates: Partial<Omit<Transaction, 'id'>>): Promise<Transaction> {
    const existing = await this.findById(id);
    const updated = { ...existing, ...updates };
    TransactionSchema.parse(updated);
    await db.transactions.update(id, updates);
    return await this.findById(id);
  }

  // Delete
  async delete(id: string): Promise<void> {
    await db.transactions.delete(id);
  }

  async deleteAll(): Promise<void> {
    await db.transactions.clear();
  }

  // Bulk operations
  async bulkCreate(transactions: Omit<Transaction, 'id'>[]): Promise<string[]> {
    const validatedTransactions = transactions.map(t => ({
      ...TransactionSchema.omit({ id: true }).parse(t),
      id: crypto.randomUUID()
    }));
    return await db.transactions.bulkAdd(validatedTransactions, { allKeys: true }) as string[];
  }

  // Analytics
  async getTotalVolume(): Promise<number> {
    const transactions = await this.findAll();
    return transactions.reduce((total, transaction) => total + Math.abs(transaction.amount), 0);
  }

  async getVolumeByTicker(): Promise<Record<string, number>> {
    const transactions = await this.findAll();
    return transactions.reduce((acc, transaction) => {
      if (transaction.ticker) {
        acc[transaction.ticker] = (acc[transaction.ticker] || 0) + Math.abs(transaction.amount);
      }
      return acc;
    }, {} as Record<string, number>);
  }

  async getTransactionTypes(): Promise<Record<string, number>> {
    const transactions = await this.findAll();
    return transactions.reduce((acc, transaction) => {
      acc[transaction.type] = (acc[transaction.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }
}

// Singleton instance
export const transactionsRepository = new TransactionsRepository();

// React Query Keys
export const transactionsKeys = {
  all: ['transactions'] as const,
  lists: () => [...transactionsKeys.all, 'list'] as const,
  list: (filters: string) => [...transactionsKeys.lists(), { filters }] as const,
  details: () => [...transactionsKeys.all, 'detail'] as const,
  detail: (id: string) => [...transactionsKeys.details(), id] as const,
  ticker: (ticker: string) => [...transactionsKeys.all, 'ticker', ticker] as const,
  institution: (institutionId: string) => [...transactionsKeys.all, 'institution', institutionId] as const,
  type: (type: string) => [...transactionsKeys.all, 'type', type] as const,
  dateRange: (from: Date, to: Date) => [...transactionsKeys.all, 'dateRange', { from, to }] as const,
  analytics: () => [...transactionsKeys.all, 'analytics'] as const,
};

// React Query Hooks
export function useTransactions() {
  return useQuery({
    queryKey: transactionsKeys.lists(),
    queryFn: () => transactionsRepository.findAll(),
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: transactionsKeys.detail(id),
    queryFn: () => transactionsRepository.findById(id),
    enabled: !!id,
  });
}

export function useTransactionsByTicker(ticker: string) {
  return useQuery({
    queryKey: transactionsKeys.ticker(ticker),
    queryFn: () => transactionsRepository.findByTicker(ticker),
    enabled: !!ticker,
  });
}

export function useTransactionsByInstitution(institutionId: string) {
  return useQuery({
    queryKey: transactionsKeys.institution(institutionId),
    queryFn: () => transactionsRepository.findByInstitution(institutionId),
    enabled: !!institutionId,
  });
}

export function useTransactionsByType(type: string) {
  return useQuery({
    queryKey: transactionsKeys.type(type),
    queryFn: () => transactionsRepository.findByType(type),
    enabled: !!type,
  });
}

export function useTransactionsByDateRange(from: Date, to: Date) {
  return useQuery({
    queryKey: transactionsKeys.dateRange(from, to),
    queryFn: () => transactionsRepository.findByDateRange(from, to),
    enabled: !!from && !!to,
  });
}

export function useTransactionsAnalytics() {
  return useQuery({
    queryKey: transactionsKeys.analytics(),
    queryFn: async () => {
      const [totalVolume, volumeByTicker, transactionTypes] = await Promise.all([
        transactionsRepository.getTotalVolume(),
        transactionsRepository.getVolumeByTicker(),
        transactionsRepository.getTransactionTypes(),
      ]);
      return { totalVolume, volumeByTicker, transactionTypes };
    },
  });
}

// Mutations
export function useCreateTransaction() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (transaction: Omit<Transaction, 'id'>) => transactionsRepository.create(transaction),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionsKeys.all });
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<Transaction, 'id'>> }) => 
      transactionsRepository.update(id, updates),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: transactionsKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: transactionsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: transactionsKeys.analytics() });
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => transactionsRepository.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionsKeys.all });
    },
  });
}

export function useBulkCreateTransactions() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (transactions: Omit<Transaction, 'id'>[]) => transactionsRepository.bulkCreate(transactions),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionsKeys.all });
    },
  });
}