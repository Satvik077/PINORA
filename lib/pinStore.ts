import { pins as samplePins } from "@/lib/data";
import { PIN_CATEGORIES } from "@/lib/categories";
import type { Pin } from "@/types/pin";

const STORAGE_KEY = "pinora.createdPins.v1";

export type PinStoreSnapshot = {
  createdPins: Pin[];
  loaded: boolean;
};

const serverSnapshot: PinStoreSnapshot = {
  createdPins: [],
  loaded: false,
};

let snapshot = serverSnapshot;
let hasReadStorage = false;
const listeners = new Set<() => void>();
const samplePinIds = new Set(samplePins.map((pin) => pin.id));

function isCreatedPin(value: unknown): value is Pin {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const pin = value as Record<string, unknown>;

  if (
    typeof pin.id !== "number" ||
    !Number.isSafeInteger(pin.id) ||
    typeof pin.title !== "string" ||
    pin.title.trim().length === 0 ||
    pin.title.length > 100 ||
    typeof pin.description !== "string" ||
    pin.description.length > 500 ||
    typeof pin.creator !== "string" ||
    pin.creator.trim().length === 0 ||
    typeof pin.category !== "string" ||
    !PIN_CATEGORIES.some((category) => category === pin.category) ||
    typeof pin.image !== "string" ||
    typeof pin.ratio !== "number" ||
    !Number.isFinite(pin.ratio) ||
    pin.ratio <= 0 ||
    pin.unoptimized !== true ||
    samplePinIds.has(pin.id)
  ) {
    return false;
  }

  try {
    const imageUrl = new URL(pin.image);
    return imageUrl.protocol === "https:" || imageUrl.protocol === "http:";
  } catch {
    return false;
  }
}

function readStorage() {
  try {
    const storedPins = window.localStorage.getItem(STORAGE_KEY);
    const createdPins: Pin[] = [];

    if (storedPins) {
      const parsed: unknown = JSON.parse(storedPins);
      const seenIds = new Set(samplePinIds);
      if (!Array.isArray(parsed)) {
        throw new Error("Stored created-pin data has an invalid format.");
      }

      for (const pin of parsed as unknown[]) {
        if (!isCreatedPin(pin) || seenIds.has(pin.id)) {
          throw new Error("Stored created-pin data has an invalid format.");
        }

        seenIds.add(pin.id);
        createdPins.push(pin);
      }
    }

    snapshot = { createdPins, loaded: true };
  } catch (error) {
    console.error("Unable to load created Pinora pins from local storage.", error);
    snapshot = { createdPins: [], loaded: true };
  }

  hasReadStorage = true;
}

export function getCreatedPinSnapshot() {
  if (!hasReadStorage && typeof window !== "undefined") {
    readStorage();
  }

  return snapshot;
}

export function getServerCreatedPinSnapshot() {
  return serverSnapshot;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function handleStorageChange(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) {
    return;
  }

  hasReadStorage = false;
  readStorage();
  notify();
}

export function subscribeToCreatedPinStore(listener: () => void) {
  listeners.add(listener);

  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageChange);
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageChange);
    }
  };
}

export function updateCreatedPinStore(
  update: (createdPins: Pin[]) => Pin[],
) {
  const createdPins = update(getCreatedPinSnapshot().createdPins);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(createdPins));
    hasReadStorage = true;
  } catch (error) {
    console.error("Unable to save created Pinora pins to local storage.", error);
    throw new Error("Unable to save this pin in this browser. Check storage settings and try again.");
  }

  snapshot = { createdPins, loaded: true };
  notify();
}
