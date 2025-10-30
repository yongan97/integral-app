import type { LogEntry } from "@/lib/types";

/**
 * Log level enum
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4,
}

/**
 * Logger configuration
 */
interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  prefix?: string;
}

/**
 * Logger simple para debugging y auditoría
 */
class Logger {
  private logs: LogEntry[] = [];
  private config: LoggerConfig = {
    level: process.env.NODE_ENV === "production" ? LogLevel.INFO : LogLevel.DEBUG,
    enableConsole: true,
    prefix: "[Integral]",
  };

  /**
   * Configure logger
   */
  configure(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Set log level
   */
  setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  /**
   * Get current log level
   */
  getLevel(): LogLevel {
    return this.config.level;
  }

  private shouldLog(level: LogEntry["level"]): boolean {
    const levelValue =
      level === "debug"
        ? LogLevel.DEBUG
        : level === "info"
          ? LogLevel.INFO
          : level === "warn"
            ? LogLevel.WARN
            : LogLevel.ERROR;

    return levelValue >= this.config.level;
  }

  private log(level: LogEntry["level"], message: string, context?: Record<string, unknown>) {
    // Check if should log based on level
    if (!this.shouldLog(level)) {
      return;
    }

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      context,
    };

    this.logs.push(entry);

    // Console output
    if (this.config.enableConsole) {
      const color =
        level === "error"
          ? "\x1b[31m"
          : level === "warn"
            ? "\x1b[33m"
            : level === "info"
              ? "\x1b[36m"
              : "\x1b[90m";
      const reset = "\x1b[0m";
      const timestamp = entry.timestamp.toISOString();
      const prefix = this.config.prefix || "";

      console.log(
        `${color}[${timestamp}] ${prefix} [${level.toUpperCase()}]${reset} ${message}`,
        context ? context : ""
      );
    }
  }

  info(message: string, context?: Record<string, unknown>) {
    this.log("info", message, context);
  }

  warn(message: string, context?: Record<string, unknown>) {
    this.log("warn", message, context);
  }

  error(message: string, context?: Record<string, unknown>) {
    this.log("error", message, context);
  }

  debug(message: string, context?: Record<string, unknown>) {
    this.log("debug", message, context);
  }

  getLogs(): LogEntry[] {
    return this.logs;
  }

  clearLogs() {
    this.logs = [];
  }

  /**
   * Create a child logger with a specific context
   */
  child(context: string) {
    return {
      debug: (message: string, data?: Record<string, unknown>) =>
        this.debug(message, { ...data, _context: context }),
      info: (message: string, data?: Record<string, unknown>) =>
        this.info(message, { ...data, _context: context }),
      warn: (message: string, data?: Record<string, unknown>) =>
        this.warn(message, { ...data, _context: context }),
      error: (message: string, data?: Record<string, unknown>) =>
        this.error(message, { ...data, _context: context }),
    };
  }
}

export const logger = new Logger();
export default logger;
