export {
  inferMapping,
  normalizeRows,
  rebuildNormalizedForFile,
  rebuildAllNormalized,
  type ColumnMapping,
  type NormalizedPosition,
} from "./normalize";

export {
  getActiveNormalizedPositions,
  consolidate,
  sortConsolidated,
  filterConsolidated,
  generateSummary,
  formatQuantity,
  formatPrice,
  formatCurrency,
  getUniqueCurrencies,
  getUniqueMarkets,
  type ConsolidatedPosition,
  type PositionComponent,
  type ConsolidationSummary,
  type SortField,
  type SortOrder,
} from "./consolidate";
