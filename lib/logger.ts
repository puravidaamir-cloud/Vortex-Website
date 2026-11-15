/**
 * Tiny structured logger. The only place in the app allowed to touch `console`
 * (enforced by the `no-console` ESLint rule). Emits one JSON line per entry in
 * production so Vercel log drains can parse it; pretty output in development.
 *
 * Context objects are shallow-redacted: any key that looks like a secret is masked,
 * so passwords/tokens can never leak through a careless `logger.info({ ...input })`.
 */
type Level = "debug" | "info" | "warn" | "error";
type Context = Record<string, unknown>;

const SECRET_KEY = /pass(word)?|secret|token|authorization|cookie|api[-_]?key|hash/i;
const isProd = process.env.NODE_ENV === "production";

function redact(ctx: Context | undefined): Context | undefined {
  if (!ctx) return undefined;
  const out: Context = {};
  for (const [k, v] of Object.entries(ctx)) {
    if (SECRET_KEY.test(k)) out[k] = "[redacted]";
    else if (v instanceof Error) out[k] = { name: v.name, message: v.message, stack: isProd ? undefined : v.stack };
    else out[k] = v;
  }
  return out;
}

function emit(level: Level, msg: string, ctx?: Context) {
  if (level === "debug" && isProd) return;
  const safe = redact(ctx);
  const sink = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  if (isProd) sink(JSON.stringify({ level, msg, time: new Date().toISOString(), ...safe }));
  else sink(`[${level}] ${msg}`, safe ?? "");
}

export const logger = {
  debug: (msg: string, ctx?: Context) => emit("debug", msg, ctx),
  info: (msg: string, ctx?: Context) => emit("info", msg, ctx),
  warn: (msg: string, ctx?: Context) => emit("warn", msg, ctx),
  error: (msg: string, ctx?: Context) => emit("error", msg, ctx),
};
