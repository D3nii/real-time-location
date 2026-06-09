import { Redis } from "@upstash/redis";

import { LOCATION_TTL_SECONDS } from "./constants";
import type { UserLocation } from "./types";

const KEY_PREFIX = "rtl:loc:";

type MemoryEntry = {
  data: UserLocation;
  expiresAt: number;
};

declare global {
  // eslint-disable-next-line no-var
  var __rtlMemoryStore: Map<string, MemoryEntry> | undefined;
}

function getMemoryStore() {
  if (!globalThis.__rtlMemoryStore) {
    globalThis.__rtlMemoryStore = new Map();
  }
  return globalThis.__rtlMemoryStore;
}

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return null;
  }

  return new Redis({ url, token });
}

function locationKey(userId: string) {
  return `${KEY_PREFIX}${userId}`;
}

export function isUsingSharedStore() {
  return Boolean(getRedis());
}

/** API is always available; without Redis we fall back to in-memory (single-instance only). */
export function isStoreConfigured() {
  return true;
}

export async function upsertLocation(location: UserLocation) {
  const redis = getRedis();

  if (redis) {
    await redis.set(locationKey(location.userId), location, {
      ex: LOCATION_TTL_SECONDS,
    });
    return;
  }

  const store = getMemoryStore();
  store.set(location.userId, {
    data: location,
    expiresAt: Date.now() + LOCATION_TTL_SECONDS * 1000,
  });
}

export async function listActiveLocations(): Promise<UserLocation[]> {
  const redis = getRedis();
  const now = Date.now();

  if (redis) {
    const keys = await redis.keys(`${KEY_PREFIX}*`);
    if (keys.length === 0) {
      return [];
    }

    const values = await redis.mget<UserLocation[]>(...keys);
    return values.filter((value): value is UserLocation => value !== null);
  }

  const store = getMemoryStore();
  const active: UserLocation[] = [];

  for (const [userId, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(userId);
      continue;
    }

    active.push(entry.data);
  }

  return active.sort((a, b) => a.label.localeCompare(b.label));
}
