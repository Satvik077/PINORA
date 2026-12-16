"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BoardForm } from "@/components/BoardForm";
import { BoardIcon } from "@/components/Icons";
import { useAuth } from "@/components/AuthProvider";
import { usePinoraState } from "@/components/PinoraStateProvider";
import type { Board, DatabaseBoard } from "@/types/board";
import type { Pin, PinId } from "@/types/pin";

type SaveToBoardButtonProps = {
  pin: Pin;
  variant?: "detail" | "menu";
  onClose?: () => void;
};

type BoardOption =
  | (Board & { source: "local" })
  | (DatabaseBoard & { source: "database" });

function isDatabasePinId(pinId: PinId): pinId is string {
  return (
    typeof pinId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      pinId,
    )
  );
}

export function SaveToBoardButton({
  pin,
  variant = "detail",
  onClose,
}: SaveToBoardButtonProps) {
  const pinId = pin.id;
  const pinTitle = pin.title;
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    boards,
    boardsLoaded,
    togglePinInBoard,
    databaseBoards,
    databaseBoardsLoading,
    databaseBoardsError,
    databaseBoardsLoadFailed,
    retryDatabaseBoards,
    createDatabaseBoard,
    addDatabasePinToBoard,
    removeDatabasePinFromBoard,
  } = usePinoraState();
  const { user, isLoading: authLoading } = useAuth();
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingBoardId, setPendingBoardId] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null,
  );
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [optimisticBoardSaved, setOptimisticBoardSaved] = useState<
    Record<string, boolean>
  >({});
  const availableBoards: BoardOption[] = [
    ...databaseBoards.map((board) => ({ ...board, source: "database" as const })),
    ...boards.map((board) => ({ ...board, source: "local" as const })),
  ];
  const boardsLoading = authLoading || !boardsLoaded;
  const boardsLoadFailed = Boolean(user) && databaseBoardsLoadFailed;
  const boardsError = databaseBoardsError;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [isOpen]);

  function closeDialog() {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    } else {
      setIsOpen(false);
    }
  }

  async function toggleBoardPin(board: BoardOption) {
    const key = `${board.source}:${board.id}`;
    if (pendingBoardId === key) {
      return;
    }

    setActionError(null);
    setConfirmationMessage(null);
    if (board.source === "database") {
      const databasePinId = isDatabasePinId(pinId)
        ? pinId
        : board.sourcePinMap[String(pinId)];
      const isSaved = Boolean(databasePinId);
      setOptimisticBoardSaved((current) => ({
        ...current,
        [key]: !isSaved,
      }));
      setConfirmationMessage(
        isSaved ? `Removing from ${board.name}` : `Saved to ${board.name}`,
      );
      setPendingBoardId(key);
      try {
        if (isSaved) {
          if (!databasePinId) {
            throw new Error("Unable to find this pin on the account board.");
          }
          await removeDatabasePinFromBoard(board.id, databasePinId);
        } else {
          await addDatabasePinToBoard(board.id, pin);
        }
        setConfirmationMessage(
          isSaved ? `Removed from ${board.name}` : `Saved to ${board.name}`,
        );
      } catch (error) {
        setConfirmationMessage(null);
        setOptimisticBoardSaved((current) => {
          const next = { ...current };
          delete next[key];
          return next;
        });
        setActionError(
          error instanceof Error ? error.message : "Unable to update this board.",
        );
      } finally {
        setOptimisticBoardSaved((current) => {
          const next = { ...current };
          delete next[key];
          return next;
        });
        setPendingBoardId(null);
      }
      return;
    }

    if (board.source === "local") {
      const isSaved = board.pinIds.includes(pinId);
      togglePinInBoard(board.id, pinId);
      if (!user) {
        setActionError("Sign in to update this board.");
        return;
      }

      setConfirmationMessage(
        isSaved ? `Removed from ${board.name}` : `Saved to ${board.name}`,
      );
    }
  }

  async function createBoardAndSave(name: string, description: string) {
    setActionError(null);
    setConfirmationMessage(null);

    const board = await createDatabaseBoard(name, description);
    await addDatabasePinToBoard(board.id, pin);
    setConfirmationMessage(`Saved to ${board.name}`);

    setIsCreatingBoard(false);
  }

  function isPinSavedToBoard(board: BoardOption) {
    if (board.source === "database") {
      return isDatabasePinId(pinId)
        ? board.pinIds.includes(pinId)
        : Boolean(board.sourcePinMap[String(pinId)]);
    }

    return board.pinIds.includes(pinId);
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Save ${pinTitle} to a board`}
        className={
          variant === "menu"
            ? "flex min-h-10 w-full items-center gap-2 rounded-xl px-2.5 text-left text-sm font-semibold text-foreground transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand"
            : "flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-surface px-5 text-sm font-bold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
        }
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <BoardIcon size={18} />
        Save to board
      </button>

      {isOpen && (
        <dialog
          aria-labelledby="save-to-board-title"
          className="fixed inset-0 z-[100] m-auto max-h-[min(90vh,42rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-[24px] border-0 bg-background p-0 text-foreground shadow-[0_24px_80px_rgba(0,0,0,.24)] backdrop:bg-black/45"
          onClick={(event) => {
            if (event.target === dialogRef.current) {
              closeDialog();
            }
          }}
          onClose={() => {
            setIsOpen(false);
            onClose?.();
          }}
          ref={dialogRef}
        >
          <div className="p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-[-0.03em]" id="save-to-board-title">
                  Save to a board
                </h2>
                <p className="mt-1 text-sm text-muted">{pinTitle}</p>
              </div>
              <button
                aria-label="Close board selection"
                className="grid size-9 shrink-0 place-items-center rounded-full text-xl leading-none text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-[#df3f33]"
                onClick={closeDialog}
                type="button"
              >
                ×
              </button>
            </div>

            {actionError && (
              <p className="mt-4 text-sm text-danger" role="alert">
                {actionError}
              </p>
            )}

            {pendingBoardId && (
              <p className="mt-4 text-sm text-muted" role="status">
                Updating{" "}
                {availableBoards.find(
                  (board) => `${board.source}:${board.id}` === pendingBoardId,
                )?.name ?? "board"}
                …
              </p>
            )}

            {confirmationMessage && (
              <p className="mt-4 text-sm font-semibold text-success" role="status">
                {confirmationMessage}
              </p>
            )}

            {!authLoading && !user ? (
              <p className="mt-6 text-sm text-muted">
                <Link
                  className="font-bold text-[#df3f33] underline underline-offset-2"
                  href="/login"
                  onClick={closeDialog}
                >
                  Sign in
                </Link>
                {" "}to save pins to your boards.
              </p>
            ) : boardsLoading ? (
              <p className="mt-6 text-sm text-muted" role="status">
                Loading your boards…
              </p>
            ) : (
                <>
                {databaseBoardsLoading && (
                  <p className="mt-6 text-sm text-muted" role="status">
                    Loading account boards…
                  </p>
                )}
                {boardsLoadFailed && (
                  <p className="mt-4 text-sm text-danger" role="alert">
                    {boardsError}
                    {" "}
                    <button
                      className="font-bold underline underline-offset-2"
                      onClick={retryDatabaseBoards}
                      type="button"
                    >
                      Retry
                    </button>
                  </p>
                )}
                {availableBoards.length > 0 && (
                <fieldset className="mt-6 space-y-2">
                  <legend className="mb-2 text-sm font-semibold text-muted">
                    Choose one or more boards
                  </legend>
                  {availableBoards.map((board) => (
                    <label
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 transition hover:border-border-strong"
                      key={`${board.source}:${board.id}`}
                    >
                      <input
                        checked={
                          optimisticBoardSaved[`${board.source}:${board.id}`] ??
                          isPinSavedToBoard(board)
                        }
                        disabled={pendingBoardId !== null}
                        className="size-4 accent-[#df3f33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
                        onChange={() => void toggleBoardPin(board)}
                        type="checkbox"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                        {board.name}
                      </span>
                      <span className="text-xs text-subtle">
                        {board.source === "database" ? "Account" : "This browser"}
                      </span>
                      <span className="text-xs text-subtle">
                        {board.pinIds.length} {board.pinIds.length === 1 ? "pin" : "pins"}
                      </span>
                    </label>
                  ))}
                </fieldset>
                )}
                {availableBoards.length === 0 &&
                  !databaseBoardsLoading &&
                  !boardsLoadFailed &&
                  !isCreatingBoard && (
                <div className="mt-6 rounded-2xl border border-dashed border-border px-5 py-7 text-center">
                  <p className="text-sm font-semibold">You don’t have any boards yet.</p>
                  <p className="mt-1 text-sm text-muted">
                    Create a board to start collecting pins.
                  </p>
                </div>
                )}
                {isCreatingBoard ? (
                  <div className="mt-5 rounded-2xl border border-border bg-surface p-4">
                    <h3 className="mb-4 text-sm font-bold">Create a board and save</h3>
                    <BoardForm
                      onCancel={() => setIsCreatingBoard(false)}
                      onSubmit={createBoardAndSave}
                      submitLabel="Create and save"
                    />
                  </div>
                ) : (
                  <button
                    className="mt-4 inline-flex min-h-10 items-center rounded-full bg-[#df3f33] px-4 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
                    onClick={() => setIsCreatingBoard(true)}
                    type="button"
                  >
                    + Create new board
                  </button>
                )}
                </>
            )}

            <button
              className="mt-6 min-h-11 w-full rounded-full bg-neutral-900 text-sm font-bold text-white transition hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
              onClick={closeDialog}
              type="button"
            >
              Done
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
