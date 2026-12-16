import type { Board } from "@/types/board";

const STORAGE_KEY = "pinora.boards.v1";

export type BoardStoreSnapshot = {
  boards: Board[];
  loaded: boolean;
};

const serverSnapshot: BoardStoreSnapshot = {
  boards: [],
  loaded: false,
};

let snapshot = serverSnapshot;
let hasReadStorage = false;
const listeners = new Set<() => void>();

function isBoard(value: unknown): value is Board {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const board = value as Record<string, unknown>;

  return (
    typeof board.id === "string" &&
    typeof board.name === "string" &&
    typeof board.description === "string" &&
    Array.isArray(board.pinIds) &&
    board.pinIds.every(
      (pinId: unknown) =>
        typeof pinId === "number" || typeof pinId === "string",
    ) &&
    typeof board.createdAt === "string" &&
    typeof board.updatedAt === "string"
  );
}

function readStorage() {
  try {
    const storedBoards = window.localStorage.getItem(STORAGE_KEY);
    let boards: Board[] = [];

    if (storedBoards) {
      const parsed: unknown = JSON.parse(storedBoards);

      if (!Array.isArray(parsed) || !parsed.every(isBoard)) {
        throw new Error("Stored board data has an invalid format.");
      }

      boards = parsed;
    }

    snapshot = { boards, loaded: true };
  } catch (error) {
    console.error("Unable to load Pinora boards from local storage.", error);
    snapshot = { boards: [], loaded: true };
  }

  hasReadStorage = true;
}

export function getBoardSnapshot() {
  if (!hasReadStorage && typeof window !== "undefined") {
    readStorage();
  }

  return snapshot;
}

export function getServerBoardSnapshot() {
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

export function subscribeToBoardStore(listener: () => void) {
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

export function updateBoardStore(
  update: (boards: Board[]) => Board[],
) {
  const nextBoards = update(getBoardSnapshot().boards);
  snapshot = { boards: nextBoards, loaded: true };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextBoards));
    hasReadStorage = true;
  } catch (error) {
    console.error("Unable to save Pinora boards to local storage.", error);
  }

  notify();
}
