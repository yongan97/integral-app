import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/db';
import type { InstrumentRule } from '@/lib/parsers/types';
import type { InstrumentCategory } from '@/types/schemas';

// React Query Keys
export const instrumentRulesKeys = {
  all: ['instrumentRules'] as const,
  list: () => [...instrumentRulesKeys.all, 'list'] as const,
};

/**
 * Hook to manage instrument learning rules
 */
export function useInstrumentRules() {
  const queryClient = useQueryClient();

  // Get all instrument rules
  const query = useQuery({
    queryKey: instrumentRulesKeys.list(),
    queryFn: async (): Promise<InstrumentRule[]> => {
      try {
        const rulesSettings = await db.settings.where('key').equals('instrumentRules').first();
        if (rulesSettings) {
          return JSON.parse(rulesSettings.value);
        }
        return [];
      } catch (error) {
        console.warn('Failed to load instrument rules:', error);
        return [];
      }
    },
  });

  // Save rules to database
  const saveRules = async (rules: InstrumentRule[]): Promise<void> => {
    const existingSettings = await db.settings.where('key').equals('instrumentRules').first();
    
    const settingsData = {
      key: 'instrumentRules',
      value: JSON.stringify(rules),
    };

    if (existingSettings) {
      await db.settings.update(existingSettings.id, settingsData);
    } else {
      await db.settings.add({
        id: crypto.randomUUID(),
        ...settingsData,
      });
    }
  };

  // Add a new rule
  const addRule = useMutation({
    mutationFn: async (newRule: Omit<InstrumentRule, 'createdAt'>) => {
      const currentRules = query.data || [];
      
      // Check if rule already exists
      const existingRule = currentRules.find(rule => 
        rule.pattern === newRule.pattern || 
        (rule.category === newRule.category && rule.name === newRule.name)
      );
      
      if (existingRule) {
        throw new Error('Rule already exists for this pattern or instrument');
      }

      const rule: InstrumentRule = {
        ...newRule,
        createdAt: new Date(),
      };

      const updatedRules = [...currentRules, rule];
      await saveRules(updatedRules);
      
      return rule;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: instrumentRulesKeys.all });
    },
  });

  // Update an existing rule
  const updateRule = useMutation({
    mutationFn: async ({ 
      pattern, 
      updates 
    }: { 
      pattern: string; 
      updates: Partial<Omit<InstrumentRule, 'pattern' | 'createdAt'>> 
    }) => {
      const currentRules = query.data || [];
      const ruleIndex = currentRules.findIndex(rule => rule.pattern === pattern);
      
      if (ruleIndex === -1) {
        throw new Error('Rule not found');
      }

      const updatedRules = [...currentRules];
      updatedRules[ruleIndex] = {
        ...updatedRules[ruleIndex],
        ...updates,
      };
      
      await saveRules(updatedRules);
      return updatedRules[ruleIndex];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: instrumentRulesKeys.all });
    },
  });

  // Remove a rule
  const removeRule = useMutation({
    mutationFn: async (pattern: string) => {
      const currentRules = query.data || [];
      const updatedRules = currentRules.filter(rule => rule.pattern !== pattern);
      
      await saveRules(updatedRules);
      return pattern;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: instrumentRulesKeys.all });
    },
  });

  // Learn from user reclassification
  const learnFromReclassification = useMutation({
    mutationFn: async ({
      ticker,
      name,
      oldCategory,
      newCategory,
    }: {
      ticker: string;
      name: string;
      oldCategory: InstrumentCategory;
      newCategory: InstrumentCategory;
    }) => {
      // Create a rule based on the reclassification
      // Priority: exact ticker match > name pattern
      
      const rule: Omit<InstrumentRule, 'createdAt'> = {
        pattern: ticker, // Use ticker as exact match pattern
        category: newCategory,
        name: name,
        source: 'user',
      };

      return addRule.mutateAsync(rule);
    },
    onSuccess: (rule, variables) => {
      console.log(`Learned new rule: ${variables.ticker} → ${variables.newCategory}`);
      queryClient.invalidateQueries({ queryKey: instrumentRulesKeys.all });
    },
    onError: (error, variables) => {
      console.warn(`Failed to learn rule for ${variables.ticker}:`, error);
    },
  });

  // Apply rules to a holding
  const applyRulesToHolding = (ticker: string, name: string): {
    suggestedCategory?: InstrumentCategory;
    suggestedName?: string;
    matchedRule?: InstrumentRule;
  } => {
    const rules = query.data || [];
    
    for (const rule of rules) {
      let matches = false;
      
      try {
        // Try as regex first
        const regex = new RegExp(rule.pattern, 'i');
        matches = regex.test(name) || regex.test(ticker);
      } catch {
        // Fallback to exact/contains match
        const pattern = rule.pattern.toLowerCase();
        matches = 
          ticker.toLowerCase() === pattern ||
          name.toLowerCase().includes(pattern) ||
          ticker.toLowerCase().includes(pattern);
      }
      
      if (matches) {
        return {
          suggestedCategory: rule.category,
          suggestedName: rule.name,
          matchedRule: rule,
        };
      }
    }
    
    return {};
  };

  // Get rules by source
  const getRulesBySource = (source: 'user' | 'system'): InstrumentRule[] => {
    return (query.data || []).filter(rule => rule.source === source);
  };

  // Get rules for a specific category
  const getRulesByCategory = (category: InstrumentCategory): InstrumentRule[] => {
    return (query.data || []).filter(rule => rule.category === category);
  };

  return {
    // Query data
    rules: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    
    // Mutations
    addRule: addRule.mutateAsync,
    updateRule: updateRule.mutateAsync,
    removeRule: removeRule.mutateAsync,
    learnFromReclassification: learnFromReclassification.mutateAsync,
    
    // Loading states
    isAddingRule: addRule.isPending,
    isUpdatingRule: updateRule.isPending,
    isRemovingRule: removeRule.isPending,
    isLearning: learnFromReclassification.isPending,
    
    // Helper functions
    applyRulesToHolding,
    getRulesBySource,
    getRulesByCategory,
    
    // Refresh
    refetch: query.refetch,
  };
}

/**
 * Hook to learn from manual reclassification
 * Use this when user manually changes an instrument's category
 */
export function useLearnFromReclassification() {
  const { learnFromReclassification } = useInstrumentRules();
  
  return {
    learn: learnFromReclassification,
    isLearning: false, // Will be handled by useInstrumentRules
  };
}