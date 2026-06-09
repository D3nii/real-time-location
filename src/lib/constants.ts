/** How long a user stays visible without a heartbeat (seconds). */
export const LOCATION_TTL_SECONDS = 90;

/** How often each client sends its position to the server (ms). */
export const HEARTBEAT_INTERVAL_MS = 15_000;

/** How often each client fetches everyone else's position (ms). */
export const POLL_INTERVAL_MS = 5_000;

export const USER_ID_STORAGE_KEY = "rtl-user-id";
export const USER_LABEL_STORAGE_KEY = "rtl-user-label";
