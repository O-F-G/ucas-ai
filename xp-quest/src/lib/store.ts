import { Redis } from "@upstash/redis";
import { initialState, migrate, type GameState } from "./game";

const STATE_KEY = "xpq:state";
const UNDO_KEY = "xpq:undo";

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

const memory = globalThis as unknown as { __xpq?: Map<string, GameState> };
memory.__xpq ??= new Map();

async function get(key: string): Promise<GameState | null> {
  if (redis) return (await redis.get<GameState>(key)) ?? null;
  const v = memory.__xpq!.get(key);
  return v ? structuredClone(v) : null;
}

async function set(key: string, value: GameState): Promise<void> {
  if (redis) await redis.set(key, value);
  else memory.__xpq!.set(key, structuredClone(value));
}

export function usingRedis(): boolean {
  return redis !== null;
}

export async function loadState(): Promise<GameState> {
  const saved = await get(STATE_KEY);
  return saved ? migrate(saved) : initialState();
}

let chain: Promise<unknown> = Promise.resolve();

/** Serialises read-modify-write within this instance and keeps one undo snapshot. */
export function mutate<T>(
  fn: (state: GameState) => T | Promise<T>,
  shouldSave: (result: T) => boolean = () => true,
): Promise<T> {
  const run = chain.then(async () => {
    const state = await loadState();
    const snapshot = structuredClone(state);
    const result = await fn(state);
    if (!shouldSave(result)) return result;
    await set(UNDO_KEY, snapshot);
    await set(STATE_KEY, state);
    return result;
  });
  chain = run.catch(() => undefined);
  return run;
}

export function undoLast(): Promise<boolean> {
  const run = chain.then(async () => {
    const prev = await get(UNDO_KEY);
    if (!prev) return false;
    await set(STATE_KEY, prev);
    if (redis) await redis.del(UNDO_KEY);
    else memory.__xpq!.delete(UNDO_KEY);
    return true;
  });
  chain = run.catch(() => undefined);
  return run;
}
