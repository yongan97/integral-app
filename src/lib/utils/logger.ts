import type { LogEntry } from "@/lib/types";

/**
 * Logger simple para debugging y auditoría
 */
class Logger {
  private logs: LogEntry[] = [];

  private log(level: LogEntry["level"], message: string, context?: Record<string, unknown>) {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      context,
    };

    this.logs.push(entry);

    // Console output en desarrollo
    if (process.env.NODE_ENV === "development") {
      const color =
        level === "error"
          ? "\x1b[31m"
          : level === "warn"
            ? "\x1b[33m"
            : level === "info"
              ? "\x1b[36m"
              : "\x1b[90m";
      const reset = "\x1b[0m";

      console.log(
        `${color}[${level.toUpperCase()}]${reset} ${message}`,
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
}

export const logger = new Logger();
