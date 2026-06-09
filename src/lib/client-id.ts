import {
  USER_ID_STORAGE_KEY,
  USER_LABEL_STORAGE_KEY,
} from "./constants";

export function getOrCreateUserId() {
  if (typeof window === "undefined") {
    return "";
  }

  const existing = window.localStorage.getItem(USER_ID_STORAGE_KEY);
  if (existing) {
    return existing;
  }

  const userId = crypto.randomUUID();
  window.localStorage.setItem(USER_ID_STORAGE_KEY, userId);
  return userId;
}

export function getStoredLabel() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(USER_LABEL_STORAGE_KEY) ?? "";
}

export function saveLabel(label: string) {
  window.localStorage.setItem(USER_LABEL_STORAGE_KEY, label.trim());
}
