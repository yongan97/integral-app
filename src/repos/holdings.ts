import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/db';
import type { Holding } from '@/types/schemas';
import { HoldingSchema } from '@/types/schemas';

// Repository class
export class HoldingsRepository {
  // Create
  async create(holding: Omit<Holding, 'id'>): Promise<Holding> {
    const validatedHolding = HoldingSchema.omit({ id: true }).parse(holding);
    const id = await db.holdings.add({ ...validatedHolding, id: crypto.randomUUID() });
    return await this.findById(id as string);
  }

  // Read
  async findAll(): Promise<Holding[]> {
    return await db.holdings.toArray();
  }

  async findById(id: string): Promise<Holding> {
    const holding = await db.holdings.get(id);
    if (!holding) throw new Error(`Holding with id ${id} not found`);
    return holding;
  }

  async findByTicker(ticker: string): Promise<Holding[]> {
    return await db.holdings.where('ticker').equals(ticker).toArray();
  }

  async findByInstitution(institutionId: string): Promise<Holding[]> {
    return await db.holdings.where('institutionId').equals(institutionId).toArray();
  }

  async findByCategory(category: string): Promise<Holding[]> {
    return await db.holdings.where('category').equals(category).toArray();
  }

  async findLatestByDate(): Promise<Holding[]> {
    return await db.holdings.orderBy('asOfDate').reverse().toArray();
  }

  // Update
  async update(id: string, updates: Partial<Omit<Holding, 'id'>>): Promise<Holding> {
    const existing = await this.findById(id);
    const updated = { ...existing, ...updates };
    HoldingSchema.parse(updated);
    await db.holdings.update(id, updates);
    return await this.findById(id);
  }

  // Delete
  async delete(id: string): Promise<void> {
    await db.holdings.delete(id);
  }

  async deleteAll(): Promise<void> {
    await db.holdings.clear();
  }

  // Bulk operations
  async bulkCreate(holdings: Omit<Holding, 'id'>[]): Promise<string[]> {
    const validatedHoldings = holdings.map(h => ({
      ...HoldingSchema.omit({ id: true }).parse(h),
      id: crypto.randomUUID()
    }));
    return await db.holdings.bulkAdd(validatedHoldings, { allKeys: true }) as string[];
  }

  async bulkUpdate(updates: { id: string; data: Partial<Omit<Holding, 'id'>> }[]): Promise<void> {
    await db.transaction('rw', db.holdings, async () => {
      for (const { id, data } of updates) {
        await db.holdings.update(id, data);
      }
    });
  }

  // Analytics
  async getTotalMarketValue(): Promise<number> {
    const holdings = await this.findAll();
    return holdings.reduce((total, holding) => total + holding.marketValue, 0);
  }

  async getMarketValueByCategory(): Promise<Record<string, number>> {
    const holdings = await this.findAll();
    return holdings.reduce((acc, holding) => {
      acc[holding.category] = (acc[holding.category] || 0) + holding.marketValue;
      return acc;
    }, {} as Record<string, number>);
  }
}

// Singleton instance
export const holdingsRepository = new HoldingsRepository();

// React Query Keys
export const holdingsKeys = {
  all: ['holdings'] as const,
  lists: () => [...holdingsKeys.all, 'list'] as const,
  list: (filters: string) => [...holdingsKeys.lists(), { filters }] as const,
  details: () => [...holdingsKeys.all, 'detail'] as const,
  detail: (id: string) => [...holdingsKeys.details(), id] as const,
  ticker: (ticker: string) => [...holdingsKeys.all, 'ticker', ticker] as const,
  institution: (institutionId: string) => [...holdingsKeys.all, 'institution', institutionId] as const,
  category: (category: string) => [...holdingsKeys.all, 'category', category] as const,
  analytics: () => [...holdingsKeys.all, 'analytics'] as const,
};

// React Query Hooks
export function useHoldings() {
  return useQuery({
    queryKey: holdingsKeys.lists(),
    queryFn: () => holdingsRepository.findAll(),
  });
}

export function useHolding(id: string) {
  return useQuery({
    queryKey: holdingsKeys.detail(id),
    queryFn: () => holdingsRepository.findById(id),
    enabled: !!id,
  });
}

export function useHoldingsByTicker(ticker: string) {
  return useQuery({
    queryKey: holdingsKeys.ticker(ticker),
    queryFn: () => holdingsRepository.findByTicker(ticker),
    enabled: !!ticker,
  });
}

export function useHoldingsByInstitution(institutionId: string) {
  return useQuery({
    queryKey: holdingsKeys.institution(institutionId),
    queryFn: () => holdingsRepository.findByInstitution(institutionId),
    enabled: !!institutionId,
  });
}

export function useHoldingsByCategory(category: string) {
  return useQuery({
    queryKey: holdingsKeys.category(category),
    queryFn: () => holdingsRepository.findByCategory(category),
    enabled: !!category,
  });
}

export function useHoldingsAnalytics() {
  return useQuery({
    queryKey: holdingsKeys.analytics(),
    queryFn: async () => {
      const [totalMarketValue, marketValueByCategory] = await Promise.all([
        holdingsRepository.getTotalMarketValue(),
        holdingsRepository.getMarketValueByCategory(),
      ]);
      return { totalMarketValue, marketValueByCategory };
    },
  });
}

// Mutations
export function useCreateHolding() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (holding: Omit<Holding, 'id'>) => holdingsRepository.create(holding),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: holdingsKeys.all });
    },
  });
}

export function useUpdateHolding() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<Holding, 'id'>> }) => 
      holdingsRepository.update(id, updates),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: holdingsKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: holdingsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: holdingsKeys.analytics() });
    },
  });
}

export function useDeleteHolding() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => holdingsRepository.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: holdingsKeys.all });
    },
  });
}

export function useBulkCreateHoldings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (holdings: Omit<Holding, 'id'>[]) => holdingsRepository.bulkCreate(holdings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: holdingsKeys.all });
    },
  });
}