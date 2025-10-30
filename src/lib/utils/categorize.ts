/**
 * Categoriza un instrumento financiero basándose en su ticker
 * Usa las mismas reglas que el prompt de Claude Vision
 */
export function categorizeByTicker(ticker: string): string {
  const normalizedTicker = ticker.toUpperCase().trim();

  // Cuenta Corriente: efectivo explícito
  if (
    normalizedTicker === "PESOS" ||
    normalizedTicker === "USD MEP" ||
    normalizedTicker === "DOLARES" ||
    normalizedTicker === "DÓLARES" ||
    normalizedTicker === "EFECTIVO" ||
    normalizedTicker === "USD" ||
    normalizedTicker === "ARS"
  ) {
    return "Cuenta Corriente";
  }

  // Fondos: contienen palabras clave
  if (
    normalizedTicker.includes("FCI") ||
    normalizedTicker.includes("FONDO") ||
    normalizedTicker.includes("AHORRO") ||
    normalizedTicker.includes("ALLA")
  ) {
    return "Fondos";
  }

  // Bonos: formato típico AL30, AE38, GD30, etc.
  if (/^[A-Z]{2}\d{2,3}[A-Z]?$/.test(normalizedTicker)) {
    return "Bonos";
  }

  // CEDEARs: empresas tech USA
  const techStocks = [
    "AAPL", "GOOGL", "GOOG", "MSFT", "META", "NVDA", "AMZN",
    "NFLX", "TSLA", "AMD", "INTC", "ORCL", "CRM", "ADBE",
    "PYPL", "SQ", "SHOP", "UBER", "LYFT", "ABNB", "COIN"
  ];
  if (techStocks.includes(normalizedTicker)) {
    return "CEDEARs";
  }

  // CEDEARs: otras empresas USA
  const usaStocks = [
    "KO", "PEP", "WMT", "JPM", "BAC", "DIS", "NKE", "MCD",
    "V", "MA", "COST", "HD", "TGT", "LOW", "CVX", "XOM",
    "JNJ", "PFE", "MRK", "UNH", "ABT", "T", "VZ", "CMCSA",
    "PG", "KHC", "GE", "BA", "CAT", "MMM", "HON", "IBM",
    "BABA", "JD", "PDD", "NIO", "XPEV", "LI"
  ];
  if (usaStocks.includes(normalizedTicker)) {
    return "CEDEARs";
  }

  // CEDEARs: ETFs internacionales
  const etfs = [
    "QQQ", "SPY", "EWZ", "IWM", "IBIT", "ARKK", "ARKG", "ARKW",
    "VTI", "VOO", "VEA", "VWO", "GLD", "SLV", "TLT", "IEF",
    "XLE", "XLF", "XLK", "XLV", "XLI", "XLP", "XLU", "XLY"
  ];
  if (etfs.includes(normalizedTicker)) {
    return "CEDEARs";
  }

  // Acciones argentinas: bancos
  const bancos = ["GGAL", "BBAR", "BMA", "SUPV", "COME"];
  if (bancos.includes(normalizedTicker)) {
    return "Acciones";
  }

  // Acciones argentinas: energía
  const energia = [
    "YPF", "YPFD", "TGSU2", "TGNO4", "PAMP", "EDN", "CECO2",
    "DGCU2", "CEPU"
  ];
  if (energia.includes(normalizedTicker)) {
    return "Acciones";
  }

  // Acciones argentinas: telecomunicaciones
  const telecom = ["TECO2", "TRAN"];
  if (telecom.includes(normalizedTicker)) {
    return "Acciones";
  }

  // Acciones argentinas: retail y consumo
  const retail = ["LOMA", "CRES", "IRSA", "IRCP", "AGRO"];
  if (retail.includes(normalizedTicker)) {
    return "Acciones";
  }

  // Acciones argentinas: industrial
  const industrial = [
    "ALUA", "MIRG", "TXAR", "VIST", "BHIP", "BOLT", "BYMA",
    "CAPX", "CARC", "CELU", "CGPA2", "FERR", "GARO", "GCLA",
    "HARG", "INVJ", "LEDE", "LONG", "METR", "MOLA", "MOLI",
    "MORI", "PATA", "POLL", "RICH", "RIGO", "ROSE", "SAMI",
    "SEMI", "TGLT", "VALO"
  ];
  if (industrial.includes(normalizedTicker)) {
    return "Acciones";
  }

  // Si tiene número al final (ej: TGSU2, TECO2), probablemente sea acción argentina
  if (/^[A-Z]{3,6}\d$/.test(normalizedTicker)) {
    return "Acciones";
  }

  // Si es ticker corto (3-5 letras) sin números, podría ser CEDEAR
  if (/^[A-Z]{3,5}$/.test(normalizedTicker)) {
    return "CEDEARs";
  }

  // Por defecto: Otro
  return "Otro";
}
