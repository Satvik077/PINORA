"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BoardForm } from "@/components/BoardForm";
import { PinGrid } from "@/components/PinGrid";
import { useAuth } from "@/components/AuthProvider";
import { fetchReadablePinsByIds } from "@/lib/publicPins";
import type { BoardSource } from "@/types/board";
import type { Pin, PinId } from "@/types/pin";
import { usePinoraState } from "@/components/PinoraStateProvider";

export function BoardDetail({
  boardId,
  source = "local",
}: {
  boardId: string;
  source?: BoardSource;
}) {
  const router = useRouter();
  const {
    boards,
    boardsLoaded,
    databaseBoards,
    databaseBoardsLoading,
    databaseBoardsError,
    databaseBoardsLoadFailed,
    retryDatabaseBoards,
    allPins,
    pinsLoaded,
    savedIds,
    pendingSavedPinIds,
    savedPinsLoading,
    savedPinsLoadFailed,
    toggleSaved,
    updateBoard,
    deleteBoard,
    removePinFromBoard,
    updateDatabaseBoard,
    deleteDatabaseBoard,
    removeDatabasePinFromBoard,
  } = usePinoraState();
  const { user, isLoading: authLoading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingBoardPinIds, setPendingBoardPinIds] = useState<PinId[]>([]);
  const localBoard = source === "local"
    ? boards.find((candidate) => candidate.id === boardId)
    : undefined;
  const databaseBoard = source === "database"
    ? databaseBoards.find((candidate) => candidate.id === boardId)
    : undefined;
  const board = localBoard ?? databaseBoard;
  const databasePinIds = databaseBoard?.pinIds ?? [];
  const databasePinsKey = databaseBoard
    ? `${databaseBoard.id}:${databasePinIds.join(",")}`
    : null;
  const [databasePinsState, setDatabasePinsState] = useState<{
    key: string | null;
    pins: Pin[];
    error: string | null;
  }>({ key: null, pins: [], error: null });
  const [databasePinsRetryKey, setDatabasePinsRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    if (source !== "database" || !databaseBoard || databasePinsKey === null) {
      return () => {
        active = false;
      };
    }

    const key = databasePinsKey;
    const pinIds = databaseBoard.pinIds;

    async function loadBoardPins() {
      try {
        const pins = await fetchReadablePinsByIds(pinIds);
        if (active) {
          setDatabasePinsState({ key, pins, error: null });
        }
      } catch (error) {
        console.error("Unable to load pins for this database board.", error);
        if (active) {
          setDatabasePinsState({
            key,
            pins: [],
            error:
              error instanceof Error
                ? `Unable to load this board's pins: ${error.message}`
                : "Unable to load this board's pins.",
          });
        }
      }
    }

    void loadBoardPins();

    return () => {
      active = false;
    };
  }, [source, databaseBoard, databasePinsKey, databasePinsRetryKey]);

  const localBoardPins = useMemo(
    () =>
      allPins.filter(
        (pin) => localBoard?.pinIds.includes(pin.id),
      ),
    [allPins, localBoard?.pinIds],
  );
  const databaseBoardPins =
    databasePinsState.key === databasePinsKey
      ? databasePinsState.pins.filter(
          (pin) =>
            typeof pin.id === "string" && databasePinIds.includes(pin.id),
        )
      : [];
  const boardPins = source === "database" ? databaseBoardPins : localBoardPins;
  const databasePinsLoading =
    source === "database" &&
    databaseBoard !== undefined &&
    databasePinsState.key !== databasePinsKey;
  const databasePinsError =
    databasePinsState.key === databasePinsKey ? databasePinsState.error : null;

  function handleDelete() {
    if (!board || !window.confirm(
      `Delete "${board.name}"? Its saved pins will be removed from this board.`,
    )) {
      return;
    }

    setActionError(null);
    if (source === "local") {
      deleteBoard(board.id);
      router.push("/boards");
      return;
    }

    setIsDeleting(true);
    void deleteDatabaseBoard(board.id)
      .then(() => router.push("/boards"))
      .catch((error: unknown) => {
        setActionError(
          error instanceof Error ? error.message : "Unable to delete this board.",
        );
      })
      .finally(() => {
        setIsDeleting(false);
      });
  }

  function removePinFromCurrentBoard(currentBoardId: string, pinId: PinId) {
    if (source === "local") {
      removePinFromBoard(currentBoardId, pinId);
      return;
    }

    if (source === "database" && typeof pinId === "string") {
      if (pendingBoardPinIds.includes(pinId)) {
        return;
      }

      setActionError(null);
      setPendingBoardPinIds((current) => [...current, pinId]);
      void removeDatabasePinFromBoard(currentBoardId, pinId).catch(
        (error: unknown) => {
          setActionError(
            error instanceof Error
              ? error.message
              : "Unable to remove this pin from the board.",
          );
        },
      ).finally(() => {
        setPendingBoardPinIds((current) =>
          current.filter((currentPinId) => currentPinId !== pinId),
        );
      });
    }
  }

  if (
    (source === "local" && (!boardsLoaded || !pinsLoaded)) ||
    (source === "database" && databaseBoardsLoading)
  ) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5">
        <p className="text-sm text-muted" role="status">Loading your board…</p>
      </main>
    );
  }

  if (source === "database" && databaseBoardsLoadFailed) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5">
        <p className="max-w-md text-center text-sm text-danger" role="alert">
          {databaseBoardsError}
          {" "}
          <button
            className="font-bold underline underline-offset-2"
            onClick={retryDatabaseBoards}
            type="button"
          >
            Retry
          </button>
        </p>
      </main>
    );
  }

  if (source === "database" && !authLoading && !user) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5 py-12 text-center">
        <div className="max-w-md">
          <h1 className="text-3xl font-bold tracking-[-0.04em]">
            Sign in to view this board
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Account boards are only available to their signed-in owner.
          </p>
          <Link
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#df3f33] px-5 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
            href="/login"
          >
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  if (!board) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5 py-12 text-center">
        <div className="max-w-md">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#df3f33]">
            Board not found
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-[-0.04em]">
            This board isn’t here
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            It may have been deleted, or the link may be incorrect.
          </p>
          <Link
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#df3f33] px-5 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
            href="/boards"
          >
            View your boards
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-20 pt-7 sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-[1400px]">
        <Link
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
          href="/boards"
        >
          <span aria-hidden="true" className="text-lg leading-none">←</span>
          Back to boards
        </Link>

        <section className="mt-5 rounded-[24px] border border-border bg-surface p-5 shadow-[0_6px_24px_rgba(37,31,23,.04)] sm:mt-7 sm:p-7">
          {isEditing ? (
            <div className="max-w-xl">
              <h1 className="mb-5 text-2xl font-bold tracking-[-0.04em]">
                Rename board
              </h1>
              <BoardForm
                initialDescription={board.description}
                initialName={board.name}
                onCancel={() => setIsEditing(false)}
                onSubmit={async (name, description) => {
                  if (source === "database") {
                    await updateDatabaseBoard(board.id, name, description);
                  } else {
                    updateBoard(board.id, name, description);
                  }

                  setIsEditing(false);
                }}
                submitLabel="Save changes"
              />
            </div>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#df3f33]">
                  {source === "database" ? "Account board" : "Local board"}
                </p>
                <h1 className="mt-2 break-words text-3xl font-bold tracking-[-0.045em] sm:text-4xl">
                  {board.name}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                  {board.description || "No description yet."}
                </p>
                <p className="mt-3 text-sm font-semibold text-muted">
                  {board.pinIds.length} {board.pinIds.length === 1 ? "saved pin" : "saved pins"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  className="min-h-10 rounded-full border border-border px-4 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
                  onClick={() => setIsEditing(true)}
                  type="button"
                >
                  Rename
                </button>
                <button
                  className="min-h-10 rounded-full px-4 text-sm font-semibold text-accent-strong transition hover:bg-danger-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
                  disabled={isDeleting}
                  onClick={handleDelete}
                  type="button"
                >
                  {isDeleting ? "Deleting…" : "Delete board"}
                </button>
              </div>
            </div>
          )}
          {actionError && (
            <p className="mt-4 text-sm text-danger" role="alert">
              {actionError}
            </p>
          )}
        </section>

        <section aria-label={`${board.name} saved pins`} className="mt-8">
          {databasePinsLoading && (
            <p className="mb-4 text-sm text-muted" role="status">
              Loading pins in this board…
            </p>
          )}
          {databasePinsError && (
            <p className="mb-4 text-sm text-danger" role="alert">
              {databasePinsError}
              {" "}
              <button
                className="font-bold underline underline-offset-2"
                onClick={() => setDatabasePinsRetryKey((current) => current + 1)}
                type="button"
              >
                Retry
              </button>
            </p>
          )}
          {source === "database" &&
            !databasePinsLoading &&
            !databasePinsError &&
            databaseBoardPins.length < databasePinIds.length && (
              <p className="mb-4 text-sm text-muted" role="status">
                Some pins in this board are no longer available or visible.
              </p>
            )}
          {boardPins.length > 0 ? (
            <PinGrid
              boardId={board.id}
              onRemoveFromBoard={removePinFromCurrentBoard}
              onToggleSaved={toggleSaved}
              pins={boardPins}
              pendingBoardPinIds={pendingBoardPinIds}
              savedIds={savedIds}
              pendingSavedPinIds={pendingSavedPinIds}
              savedPinsLoading={savedPinsLoading}
              savedPinsLoadFailed={savedPinsLoadFailed}
            />
          ) : databasePinsLoading ? null : databasePinsError ? null : (
            <div className="grid min-h-72 place-items-center rounded-[24px] border border-dashed border-border bg-surface/60 px-6 py-10 text-center">
              <div>
                <h2 className="text-lg font-bold">No pins in this board yet</h2>
                <p className="mt-1 text-sm text-muted">
                  Save ideas to this board from discovery or a pin detail page.
                </p>
                <Link
                  className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#df3f33] px-5 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
                  href="/"
                >
                  Discover pins
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
