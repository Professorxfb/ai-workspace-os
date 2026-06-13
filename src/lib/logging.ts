/**
 * Logging helpers
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

type Level = 'info' | 'warn' | 'error' | 'debug';

function fmt(level: Level, msg: string, meta?: Record<string, unknown>): string {
  return JSON.stringify({ ts: new Date().toISOString(), level, msg, ...meta });
}

export const log = {
  info: (msg: string, meta?: Record<string, unknown>) => console.log(fmt('info', msg, meta)),
  warn: (msg: string, meta?: Record<string, unknown>) => console.warn(fmt('warn', msg, meta)),
  error: (msg: string, meta?: Record<string, unknown>) => console.error(fmt('error', msg, meta)),
  debug: (msg: string, meta?: Record<string, unknown>) => {
    if (process.env.NODE_ENV !== 'production') console.log(fmt('debug', msg, meta));
  },
};
