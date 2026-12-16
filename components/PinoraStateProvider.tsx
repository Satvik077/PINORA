"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  getCreatedPinSnapshot,
  getServerCreatedPinSnapshot,
  subscribeToCreatedPinStore,
} from "@/lib/pinStore";
import { pins as samplePins } from "@/lib/data";
import {
  getBoardSnapshot,
  getServerBoardSnapshot,
  subscribeToBoardStore,
  updateBoardStore,
} from "@/lib/boardStore";
import { useAuth } from "@/components/AuthProvider";
import { fetchPublicPins, mapPublicPin } from "@/lib/publicPins";
import type { Board, DatabaseBoard } from "@/types/board";
import type { Database } from "@/types/database.types";
import type { Pin, PinId } from "@/types/pin";
import { createClient } from "@/utils/supabase/client";

type PinoraStateContextValue = {
  savedIds: PinId[];
  toggleSaved: (id: PinId) => Promise<void>;
  pendingSavedPinIds: string[];
  savedPinsLoading: boolean;
  savedPinsLoadFailed: boolean;
  savedPinsError: string | null;
  retrySavedPins: () => void;
  allPins: Pin[];
  pinsLoaded: boolean;
  publicPinsLoading: boolean;
  publicPinsError: string | null;
  createPin: (
    pin: Omit<Pin, "id">,
    storagePath?: string | null,
  ) => Promise<Pin>;
  boards: Board[];
  boardsLoaded: boolean;
  createBoard: (name: string, description: string) => Board | null;
  updateBoard: (id: string, name: string, description: string) => void;
  deleteBoard: (id: string) => void;
  togglePinInBoard: (boardId: string, pinId: PinId) => void;
  removePinFromBoard: (boardId: string, pinId: PinId) => void;
  databaseBoards: DatabaseBoard[];
  databaseBoardsLoading: boolean;
  databaseBoardsLoadFailed: boolean;
  databaseBoardsError: string | null;
  retryDatabaseBoards: () => void;
  createDatabaseBoard: (name: string, description: string) => Promise<DatabaseBoard>;
  updateDatabaseBoard: (id: string, name: string, description: string) => Promise<void>;
  deleteDatabaseBoard: (id: string) => Promise<void>;
  addDatabasePinToBoard: (boardId: string, pin: Pin) => Promise<void>;
  removeDatabasePinFromBoard: (boardId: string, pinId: string) => Promise<void>;
};

const PinoraStateContext = createContext<PinoraStateContextValue | null>(null);

function mergePins(existingPins: Pin[], incomingPins: Pin[]) {
  const mergedPins = [...existingPins];
  const seenIds = new Set(existingPins.map((pin) => pin.id));

  for (const pin of incomingPins) {
    if (!seenIds.has(pin.id)) {
      seenIds.add(pin.id);
      mergedPins.push(pin);
    }
  }

  return mergedPins;
}

function mapDatabaseBoard(
  row: Database["public"]["Tables"]["boards"]["Row"],
  pinIds: string[] = [],
  sourcePinMap: Record<string, string> = {},
): DatabaseBoard {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    pinIds,
    sourcePinMap,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isUuid(value: string | number): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

function databaseWriteError(error: { code?: string; message: string }) {
  return new Error(
    error.code === "23505"
      ? "A board with this name already exists."
      : error.message,
  );
}

export function PinoraStateProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [localSavedIds, setLocalSavedIds] = useState<number[]>([]);
  const [databaseSavedPins, setDatabaseSavedPins] = useState<{
    ownerId: string | null;
    ids: string[];
  }>({ ownerId: null, ids: [] });
  const [savedPinsStatus, setSavedPinsStatus] = useState<{
    ownerId: string | null;
    error: string | null;
    loadFailed: boolean;
  }>({ ownerId: null, error: null, loadFailed: false });
  const [savedPinsRetryingUserId, setSavedPinsRetryingUserId] = useState<string | null>(
    null,
  );
  const [pendingSavedPinIds, setPendingSavedPinIds] = useState<string[]>([]);
  const [savedPinsRefreshKey, setSavedPinsRefreshKey] = useState(0);
  const pendingSavedPinIdsRef = useRef(new Set<string>());
  const [publicPins, setPublicPins] = useState<Pin[]>([]);
  const [publicPinsLoading, setPublicPinsLoading] = useState(true);
  const [publicPinsError, setPublicPinsError] = useState<string | null>(null);
  const [databaseBoardState, setDatabaseBoardState] = useState<{
    ownerId: string | null;
    boards: DatabaseBoard[];
    error: string | null;
    loadFailed: boolean;
  }>({ ownerId: null, boards: [], error: null, loadFailed: false });
  const [databaseBoardsRetryingUserId, setDatabaseBoardsRetryingUserId] =
    useState<string | null>(null);
  const [databaseBoardsRefreshKey, setDatabaseBoardsRefreshKey] = useState(0);
  const { user, isLoading: authLoading, error: authError } = useAuth();
  const userId = user?.id ?? null;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  const databaseBoardsRevisionRef = useRef(0);
  const savedPinsStatusForUser =
    savedPinsStatus.ownerId === userId ? savedPinsStatus : null;
  const savedPinsLoading =
    authLoading ||
    (userId !== null && databaseSavedPins.ownerId !== userId) ||
    (userId !== null && savedPinsRetryingUserId === userId);
  const savedPinsLoadFailed = savedPinsStatusForUser?.loadFailed ?? false;
  const savedPinsError = savedPinsStatusForUser?.error ?? null;
  const databaseBoards = databaseBoardState.ownerId === userId
    ? databaseBoardState.boards
    : [];
  const databaseBoardStatusForUser =
    databaseBoardState.ownerId === userId ? databaseBoardState : null;
  const databaseBoardsLoading =
    authLoading ||
    (userId !== null && databaseBoardState.ownerId !== userId) ||
    (userId !== null && databaseBoardsRetryingUserId === userId);
  const databaseBoardsLoadFailed =
    databaseBoardStatusForUser?.loadFailed ?? false;
  const databaseBoardsError = databaseBoardStatusForUser?.error ?? null;
  const boardSnapshot = useSyncExternalStore(
    subscribeToBoardStore,
    getBoardSnapshot,
    getServerBoardSnapshot,
  );
  const pinSnapshot = useSyncExternalStore(
    subscribeToCreatedPinStore,
    getCreatedPinSnapshot,
    getServerCreatedPinSnapshot,
  );

  const savedIds = useMemo(
    () => [
      ...localSavedIds,
      ...(databaseSavedPins.ownerId === userId ? databaseSavedPins.ids : []),
    ],
    [databaseSavedPins, localSavedIds, userId],
  );

  useEffect(() => {
    let active = true;

    async function loadPublicPins() {
      try {
        const fetchedPins = await fetchPublicPins();
        if (active) {
          setPublicPins((current) => mergePins(current, fetchedPins));
          setPublicPinsError(null);
        }
      } catch (error) {
        console.error("Unable to load public pins from Supabase.", error);
        if (active) {
          setPublicPinsError(
            "Public pins could not be loaded. Existing pins are still available.",
          );
        }
      } finally {
        if (active) {
          setPublicPinsLoading(false);
        }
      }
    }

    void loadPublicPins();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (authLoading || !userId) {
      return () => {
        active = false;
      };
    }

    const authenticatedUserId = userId;

    async function loadSavedPins() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("saved_pins")
          .select("pin_id")
          .eq("user_id", authenticatedUserId);

        if (error) {
          throw new Error(error.message);
        }

        if (active) {
          setDatabaseSavedPins({
            ownerId: authenticatedUserId,
            ids: data.map((savedPin) => savedPin.pin_id),
          });
          setSavedPinsStatus({
            ownerId: authenticatedUserId,
            error: null,
            loadFailed: false,
          });
        }
      } catch (error) {
        console.error("Unable to load saved pins from Supabase.", error);
        if (active) {
          setDatabaseSavedPins((current) =>
            current.ownerId === authenticatedUserId
              ? current
              : { ownerId: authenticatedUserId, ids: [] },
          );
          setSavedPinsStatus({
            ownerId: authenticatedUserId,
            loadFailed: true,
            error:
              error instanceof Error
                ? `Unable to load your saved database pins: ${error.message}`
                : "Unable to load your saved database pins.",
          });
        }
      } finally {
        if (active) {
          setSavedPinsRetryingUserId((current) =>
            current === authenticatedUserId ? null : current,
          );
        }
      }
    }

    void loadSavedPins();

    return () => {
      active = false;
    };
  }, [authLoading, savedPinsRefreshKey, userId]);

  useEffect(() => {
    let active = true;

    if (authLoading || !userId) {
      return () => {
        active = false;
      };
    }

    const authenticatedUserId = userId;
    const requestRevision = databaseBoardsRevisionRef.current;

    async function loadDatabaseBoards() {
      try {
        const supabase = createClient();
        const { data: rows, error: boardsError } = await supabase
          .from("boards")
          .select("id, owner_id, name, description, created_at, updated_at")
          .eq("owner_id", authenticatedUserId)
          .order("created_at", { ascending: false });

        if (boardsError) {
          throw new Error(boardsError.message);
        }

        const boardIds = rows.map((row) => row.id);
        let memberships: Array<{ board_id: string; pin_id: string }> = [];

        if (boardIds.length > 0) {
          const { data, error } = await supabase
            .from("board_pins")
            .select("board_id, pin_id")
            .in("board_id", boardIds);

          if (error) {
            throw new Error(error.message);
          }

          memberships = data;
        }

        const pinIdsByBoard = new Map<string, string[]>();
        for (const membership of memberships) {
          const pinIds = pinIdsByBoard.get(membership.board_id) ?? [];
          pinIds.push(membership.pin_id);
          pinIdsByBoard.set(membership.board_id, pinIds);
        }

        const sourcePinMapByBoard = new Map<string, Record<string, string>>();
        if (memberships.length > 0) {
          const membershipPinIds = [
            ...new Set(memberships.map((membership) => membership.pin_id)),
          ];
          const { data: pinRows, error: pinRowsError } = await supabase
            .from("pins")
            .select("id, source_pin_id")
            .in("id", membershipPinIds);

          if (pinRowsError) {
            throw new Error(pinRowsError.message);
          }

          const sourcePinIdsByPinId = new Map(
            pinRows
              .filter(
                (pinRow): pinRow is typeof pinRow & { source_pin_id: string } =>
                  pinRow.source_pin_id !== null,
              )
              .map((pinRow) => [pinRow.id, pinRow.source_pin_id]),
          );
          for (const membership of memberships) {
            const sourcePinId = sourcePinIdsByPinId.get(membership.pin_id);
            if (sourcePinId === undefined) {
              continue;
            }

            const sourcePinMap =
              sourcePinMapByBoard.get(membership.board_id) ?? {};
            sourcePinMap[sourcePinId] = membership.pin_id;
            sourcePinMapByBoard.set(membership.board_id, sourcePinMap);
          }
        }

        if (
          active &&
          userIdRef.current === authenticatedUserId &&
          databaseBoardsRevisionRef.current === requestRevision
        ) {
          setDatabaseBoardState({
            ownerId: authenticatedUserId,
            boards: rows.map((row) =>
              mapDatabaseBoard(
                row,
                pinIdsByBoard.get(row.id) ?? [],
                sourcePinMapByBoard.get(row.id) ?? {},
              ),
            ),
            error: null,
            loadFailed: false,
          });
        }
      } catch (error) {
        console.error("Unable to load database boards from Supabase.", error);
        if (
          active &&
          userIdRef.current === authenticatedUserId &&
          databaseBoardsRevisionRef.current === requestRevision
        ) {
          setDatabaseBoardState((current) => ({
            ownerId: authenticatedUserId,
            boards:
              current.ownerId === authenticatedUserId ? current.boards : [],
            error:
              error instanceof Error
                ? `Unable to load your boards: ${error.message}`
                : "Unable to load your boards.",
            loadFailed: true,
          }));
        }
      } finally {
        if (active) {
          setDatabaseBoardsRetryingUserId((current) =>
            current === authenticatedUserId ? null : current,
          );
        }
      }
    }

    void loadDatabaseBoards();

    return () => {
      active = false;
    };
  }, [authLoading, databaseBoardsRefreshKey, userId]);

  const allPins = useMemo(
    () => {
      const seenIds = new Set<number | string>();
      return [...samplePins, ...pinSnapshot.createdPins, ...publicPins].filter(
        (pin) => {
          if (seenIds.has(pin.id)) {
            return false;
          }

          seenIds.add(pin.id);
          return true;
        },
      );
    },
    [pinSnapshot.createdPins, publicPins],
  );

  function requireAuthentication() {
    if (user) {
      return true;
    }

    if (typeof window !== "undefined") {
      const next = encodeURIComponent(window.location.pathname);
      router.push(`/login?next=${next}`);
    }

    return false;
  }

  async function toggleSaved(id: PinId) {
    if (typeof id === "number") {
      if (!requireAuthentication()) {
        return;
      }

      setLocalSavedIds((current) =>
        current.includes(id)
          ? current.filter((pinId) => pinId !== id)
          : [...current, id],
      );
      return;
    }

    if (authLoading) {
      setSavedPinsStatus({
        ownerId: null,
        error: "Please wait while your sign-in status is checked.",
        loadFailed: false,
      });
      return;
    }

    if (!userId) {
      setSavedPinsStatus({
        ownerId: null,
        error: authError
          ? "Unable to verify your sign-in status. Please try signing in again."
          : "Sign in to save database pins.",
        loadFailed: false,
      });
      if (!authError) {
        requireAuthentication();
      }
      return;
    }

    if (savedPinsLoading || databaseSavedPins.ownerId !== userId) {
      setSavedPinsStatus({
        ownerId: userId,
        error: "Your saved pins are still loading. Please try again.",
        loadFailed: false,
      });
      return;
    }

    if (savedPinsLoadFailed) {
      setSavedPinsStatus({
        ownerId: userId,
        error: "Reload your saved pins before changing them.",
        loadFailed: true,
      });
      return;
    }

    if (pendingSavedPinIdsRef.current.has(id)) {
      return;
    }

    pendingSavedPinIdsRef.current.add(id);
    setPendingSavedPinIds((current) =>
      current.includes(id) ? current : [...current, id],
    );
    setSavedPinsStatus({ ownerId: userId, error: null, loadFailed: false });

    const alreadySaved = databaseSavedPins.ids.includes(id);

    try {
      const supabase = createClient();

      if (alreadySaved) {
        const { error } = await supabase
          .from("saved_pins")
          .delete()
          .eq("user_id", userId)
          .eq("pin_id", id);

        if (error) {
          throw new Error(error.message);
        }
      } else {
        const { error } = await supabase
          .from("saved_pins")
          .insert({ user_id: userId, pin_id: id });

        if (error && error.code !== "23505") {
          throw new Error(error.message);
        }
      }

      setDatabaseSavedPins((current) => {
        if (current.ownerId !== userId) {
          return current;
        }

        return {
          ownerId: userId,
          ids: alreadySaved
            ? current.ids.filter((pinId) => pinId !== id)
            : current.ids.includes(id)
              ? current.ids
              : [...current.ids, id],
        };
      });
      setSavedPinsStatus({ ownerId: userId, error: null, loadFailed: false });
    } catch (error) {
      console.error("Unable to update saved pins in Supabase.", error);
      setSavedPinsStatus({
        ownerId: userId,
        error:
          error instanceof Error
            ? `Unable to update saved pins: ${error.message}`
            : "Unable to update saved pins. Please try again.",
        loadFailed: false,
      });
    } finally {
      pendingSavedPinIdsRef.current.delete(id);
      setPendingSavedPinIds((current) =>
        current.filter((pinId) => pinId !== id),
      );
    }
  }

  function retrySavedPins() {
    if (!userId) {
      return;
    }

    setSavedPinsRetryingUserId(userId);
    setSavedPinsRefreshKey((current) => current + 1);
  }

  async function createPin(
    pinData: Omit<Pin, "id">,
    storagePath: string | null = null,
  ) {
    if (!user) {
      requireAuthentication();
      throw new Error("Sign in to create a pin.");
    }

    const supabase = createClient();
    const { data, error } = await supabase
      .from("pins")
      .insert({
        owner_id: user.id,
        title: pinData.title,
        description: pinData.description,
        category: pinData.category,
        creator_name: pinData.creator,
        image_url: pinData.image,
        visibility: "public",
        storage_path: storagePath,
      })
      .select("id, image_url, title, description, category, creator_name")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Supabase did not return the created pin.");
    }

    const createdPin = mapPublicPin(data);
    setPublicPins((current) => mergePins(current, [createdPin]));
    setPublicPinsError(null);
    return createdPin;
  }

  function createBoard(name: string, description: string) {
    if (!requireAuthentication()) {
      return null;
    }

    const now = new Date().toISOString();
    const board: Board = {
      id: crypto.randomUUID(),
      name,
      description,
      pinIds: [],
      createdAt: now,
      updatedAt: now,
    };

    updateBoardStore((current) => [...current, board]);
    return board;
  }

  function updateBoard(id: string, name: string, description: string) {
    if (!requireAuthentication()) {
      return;
    }

    updateBoardStore((current) =>
      current.map((board) =>
        board.id === id
          ? { ...board, name, description, updatedAt: new Date().toISOString() }
          : board,
      ),
    );
  }

  function deleteBoard(id: string) {
    if (!requireAuthentication()) {
      return;
    }

    updateBoardStore((current) =>
      current.filter((board) => board.id !== id),
    );
  }

  function togglePinInBoard(boardId: string, pinId: PinId) {
    if (!requireAuthentication()) {
      return;
    }

    updateBoardStore((current) =>
      current.map((board) => {
        if (board.id !== boardId) {
          return board;
        }

        const pinIds = board.pinIds.includes(pinId)
          ? board.pinIds.filter((currentPinId) => currentPinId !== pinId)
          : [...board.pinIds, pinId];

        return { ...board, pinIds, updatedAt: new Date().toISOString() };
      }),
    );
  }

  function removePinFromBoard(boardId: string, pinId: PinId) {
    if (!requireAuthentication()) {
      return;
    }

    updateBoardStore((current) =>
      current.map((board) =>
        board.id === boardId
          ? {
              ...board,
              pinIds: board.pinIds.filter((currentPinId) => currentPinId !== pinId),
              updatedAt: new Date().toISOString(),
            }
          : board,
      ),
    );
  }

  function retryDatabaseBoards() {
    if (!userId) {
      return;
    }

    setDatabaseBoardsRetryingUserId(userId);
    setDatabaseBoardsRefreshKey((current) => current + 1);
  }

  function ensureDatabaseBoardsReady(action: string): string {
    if (!userId) {
      requireAuthentication();
      throw new Error(`Sign in to ${action}.`);
    }

    if (
      databaseBoardsLoading ||
      databaseBoardState.ownerId !== userId
    ) {
      throw new Error("Your boards are still loading. Please try again.");
    }

    if (databaseBoardsLoadFailed) {
      throw new Error("Reload your boards before making changes.");
    }

    return userId;
  }

  async function createDatabaseBoard(name: string, description: string) {
    const ownerId = ensureDatabaseBoardsReady("create an account board");

    const supabase = createClient();
    const { data, error } = await supabase
      .from("boards")
      .insert({
        owner_id: ownerId,
        name,
        description,
      })
      .select("id, owner_id, name, description, created_at, updated_at")
      .single();

    if (error) {
      throw databaseWriteError(error);
    }

    if (!data) {
      throw new Error("Supabase did not return the created board.");
    }

    if (userIdRef.current !== ownerId) {
      throw new Error("Your account changed before the board could be updated.");
    }

    const createdBoard = mapDatabaseBoard(data);
    databaseBoardsRevisionRef.current += 1;
    setDatabaseBoardState((current) => ({
      ownerId,
      boards:
        current.ownerId === ownerId
          ? [createdBoard, ...current.boards]
          : [createdBoard],
      error: null,
      loadFailed: false,
    }));
    return createdBoard;
  }

  async function updateDatabaseBoard(
    id: string,
    name: string,
    description: string,
  ) {
    const ownerId = ensureDatabaseBoardsReady("edit an account board");

    const supabase = createClient();
    const { data, error } = await supabase
      .from("boards")
      .update({ name, description })
      .eq("id", id)
      .eq("owner_id", ownerId)
      .select("id, owner_id, name, description, created_at, updated_at")
      .single();

    if (error) {
      throw databaseWriteError(error);
    }

    if (!data) {
      throw new Error("The board could not be found or updated.");
    }

    if (userIdRef.current !== ownerId) {
      throw new Error("Your account changed before the board could be updated.");
    }

    const updatedBoard = mapDatabaseBoard(data);
    databaseBoardsRevisionRef.current += 1;
    setDatabaseBoardState((current) => ({
      ...current,
      boards:
        current.ownerId === ownerId
          ? current.boards.map((board) =>
              board.id === id
                ? { ...updatedBoard, pinIds: board.pinIds }
                : board,
            )
          : current.boards,
    }));
  }

  async function deleteDatabaseBoard(id: string) {
    const ownerId = ensureDatabaseBoardsReady("delete an account board");

    const supabase = createClient();
    const { data, error } = await supabase
      .from("boards")
      .delete()
      .eq("id", id)
      .eq("owner_id", ownerId)
      .select("id")
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("The board could not be found or deleted.");
    }

    if (userIdRef.current !== ownerId) {
      throw new Error("Your account changed before the board could be updated.");
    }

    databaseBoardsRevisionRef.current += 1;
    setDatabaseBoardState((current) => ({
      ...current,
      boards:
        current.ownerId === ownerId
          ? current.boards.filter((board) => board.id !== id)
          : current.boards,
    }));
  }

  async function addDatabasePinToBoard(boardId: string, pin: Pin) {
    const ownerId = ensureDatabaseBoardsReady("add pins to an account board");

    const supabase = createClient();
    let databasePinId: string;
    if (isUuid(pin.id)) {
      databasePinId = pin.id;
    } else {
      const { data, error } = await supabase
        .from("pins")
        .upsert(
          {
            owner_id: ownerId,
            source_pin_id: String(pin.id),
            title: pin.title,
            description: pin.description,
            category: pin.category,
            creator_name: pin.creator,
            image_url: pin.image,
            visibility: "private",
          },
          { onConflict: "owner_id,source_pin_id" },
        )
        .select("id")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      if (!data) {
        throw new Error("Supabase did not return the saved pin.");
      }

      databasePinId = data.id;
    }

    if (userIdRef.current !== ownerId) {
      throw new Error("Your account changed before the board could be updated.");
    }

    const { error } = await supabase
      .from("board_pins")
      .insert({ board_id: boardId, pin_id: databasePinId });

    if (error && error.code !== "23505") {
      throw new Error(error.message);
    }

    if (userIdRef.current !== ownerId) {
      throw new Error("Your account changed before the board could be updated.");
    }

    databaseBoardsRevisionRef.current += 1;
    setDatabaseBoardState((current) => ({
      ...current,
      boards:
        current.ownerId === ownerId
          ? current.boards.map((board) =>
              board.id === boardId
                ? {
                    ...board,
                    pinIds: board.pinIds.includes(databasePinId)
                      ? board.pinIds
                      : [...board.pinIds, databasePinId],
                    sourcePinMap: isUuid(pin.id)
                      ? board.sourcePinMap
                      : {
                          ...board.sourcePinMap,
                          [String(pin.id)]: databasePinId,
                        },
                  }
                : board,
            )
          : current.boards,
    }));
  }

  async function removeDatabasePinFromBoard(boardId: string, pinId: string) {
    const ownerId = ensureDatabaseBoardsReady("remove pins from an account board");

    const supabase = createClient();
    const { error } = await supabase
      .from("board_pins")
      .delete()
      .eq("board_id", boardId)
      .eq("pin_id", pinId);

    if (error) {
      throw new Error(error.message);
    }

    if (userIdRef.current !== ownerId) {
      throw new Error("Your account changed before the board could be updated.");
    }

    databaseBoardsRevisionRef.current += 1;
    setDatabaseBoardState((current) => ({
      ...current,
      boards:
        current.ownerId === ownerId
          ? current.boards.map((board) =>
              board.id === boardId
                ? (() => {
                    const sourcePinMap = { ...board.sourcePinMap };
                    for (const [sourcePinId, databasePinId] of Object.entries(
                      sourcePinMap,
                    )) {
                      if (databasePinId === pinId) {
                        delete sourcePinMap[sourcePinId];
                      }
                    }

                    return {
                      ...board,
                      pinIds: board.pinIds.filter(
                        (currentPinId) => currentPinId !== pinId,
                      ),
                      sourcePinMap,
                    };
                  })()
                : board,
            )
          : current.boards,
    }));
  }

  return (
    <PinoraStateContext.Provider
      value={{
        savedIds,
        toggleSaved,
        pendingSavedPinIds,
        savedPinsLoading,
        savedPinsLoadFailed,
        savedPinsError,
        retrySavedPins,
        allPins,
        pinsLoaded: pinSnapshot.loaded,
        publicPinsLoading,
        publicPinsError,
        createPin,
        boards: boardSnapshot.boards,
        boardsLoaded: boardSnapshot.loaded,
        createBoard,
        updateBoard,
        deleteBoard,
        togglePinInBoard,
        removePinFromBoard,
        databaseBoards,
        databaseBoardsLoading,
        databaseBoardsLoadFailed,
        databaseBoardsError,
        retryDatabaseBoards,
        createDatabaseBoard,
        updateDatabaseBoard,
        deleteDatabaseBoard,
        addDatabasePinToBoard,
        removeDatabasePinFromBoard,
      }}
    >
      {children}
    </PinoraStateContext.Provider>
  );
}

export function usePinoraState() {
  const context = useContext(PinoraStateContext);

  if (!context) {
    throw new Error("usePinoraState must be used within a PinoraStateProvider");
  }

  return context;
}
