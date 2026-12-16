"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BoardForm } from "@/components/BoardForm";
import { BoardIcon } from "@/components/Icons";
import { useAuth } from "@/components/AuthProvider";
import { usePinoraState } from "@/components/PinoraStateProvider";
import type { Board, DatabaseBoard } from "@/types/board";

type BoardEntry =
  | { source: "local"; board: Board }
  | { source: "database"; board: DatabaseBoard };

export default function BoardsPage() {
  const {
    boards,
    allPins,
    boardsLoaded,
    createBoard,
    updateBoard,
    deleteBoard,
    databaseBoards,
    databaseBoardsLoading,
    databaseBoardsLoadFailed,
    databaseBoardsError,
    retryDatabaseBoards,
    createDatabaseBoard,
    updateDatabaseBoard,
    deleteDatabaseBoard,
  } = usePinoraState();
  const { user } = useAuth();
  const [boardTarget, setBoardTarget] = useState<"local" | "database">("local");
  const [editingBoardKey, setEditingBoardKey] = useState<string | null>(null);
  const [pendingBoardKey, setPendingBoardKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const boardEntries: BoardEntry[] = [
    ...boards.map((board) => ({ source: "local" as const, board })),
    ...databaseBoards.map((board) => ({ source: "database" as const, board })),
  ];

  function getBoardKey(entry: BoardEntry) {
    return `${entry.source}:${entry.board.id}`;
  }

  function getBoardHref(entry: BoardEntry) {
    return entry.source === "database"
      ? `/board/db/${entry.board.id}`
      : `/board/${entry.board.id}`;
  }

  async function handleCreateBoard(name: string, description: string) {
    if (boardTarget === "database") {
      await createDatabaseBoard(name, description);
      return;
    }

    const board = createBoard(name, description);
    if (!board) {
      throw new Error("Sign in to create a local board.");
    }
  }

  async function confirmDelete(entry: BoardEntry) {
    const { board, source } = entry;
    if (
      !window.confirm(
        `Delete "${board.name}"? Its saved pins will be removed from this board.`,
      )
    ) {
      return;
    }

    const key = getBoardKey(entry);
    setActionError(null);
    setPendingBoardKey(key);
    try {
      if (source === "database") {
        await deleteDatabaseBoard(board.id);
      } else {
        deleteBoard(board.id);
      }
      setEditingBoardKey(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to delete this board.",
      );
    } finally {
      setPendingBoardKey(null);
    }
  }

  function getPreviewPin(entry: BoardEntry) {
    return allPins.find((pin) =>
      entry.source === "database"
        ? typeof pin.id === "string" && entry.board.pinIds.includes(pin.id)
        : typeof pin.id === "number" && entry.board.pinIds.includes(pin.id),
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-16 pt-7 sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-[1180px]">
        <Link
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
          href="/"
        >
          <span aria-hidden="true" className="text-lg leading-none">←</span>
          Back to discovery
        </Link>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 sm:mt-7">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#df3f33]">
              Your collections
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] sm:text-4xl">
              Boards
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Gather the ideas you love into collections you can revisit.
            </p>
          </div>
          {boardsLoaded && !databaseBoardsLoading && (
            <p className="text-sm font-semibold text-muted">
              {boardEntries.length} {boardEntries.length === 1 ? "board" : "boards"}
            </p>
          )}
        </div>

        {actionError && (
          <p className="mt-5 rounded-xl bg-danger-surface px-4 py-3 text-sm text-danger" role="alert">
            {actionError}
          </p>
        )}

        <section
          aria-labelledby="create-board-heading"
          className="mt-7 rounded-[24px] border border-border bg-surface p-5 shadow-[0_6px_24px_rgba(37,31,23,.04)] sm:p-7"
        >
          <h2 className="mb-5 text-lg font-bold" id="create-board-heading">
            Create a board
          </h2>
          <fieldset className="mb-5 flex flex-wrap gap-3">
            <legend className="mb-2 text-sm font-semibold text-muted">
              Store this board in
            </legend>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input
                checked={boardTarget === "local"}
                className="accent-[#df3f33]"
                onChange={() => setBoardTarget("local")}
                type="radio"
                name="board-target"
              />
              This browser (local)
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input
                checked={boardTarget === "database"}
                className="accent-[#df3f33]"
                onChange={() => setBoardTarget("database")}
                type="radio"
                name="board-target"
              />
              My account (Supabase)
            </label>
          </fieldset>
          {boardTarget === "database" && !user && (
            <p className="mb-4 text-sm text-muted">
              Sign in is required for account boards.{" "}
              <Link className="font-bold text-[#df3f33] underline" href="/login">
                Sign in
              </Link>
            </p>
          )}
          <BoardForm
            onSubmit={handleCreateBoard}
            resetAfterSubmit
            submitLabel="Create board"
          />
        </section>

        <section aria-labelledby="your-boards-heading" className="mt-9">
          <h2 className="mb-4 text-xl font-bold tracking-[-0.03em]" id="your-boards-heading">
            Your boards
          </h2>

          {databaseBoardsLoading && (
            <p className="mb-4 rounded-2xl bg-surface px-5 py-4 text-sm text-muted" role="status">
              Loading account boards…
            </p>
          )}
          {databaseBoardsLoadFailed && (
            <p className="mb-4 rounded-2xl bg-surface px-5 py-4 text-sm text-danger" role="alert">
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
          )}

          {!boardsLoaded ? (
            <p className="rounded-2xl bg-surface px-5 py-8 text-sm text-muted" role="status">
              Loading local boards…
            </p>
          ) : boardEntries.length === 0 && databaseBoardsLoading ? null : boardEntries.length === 0 ? (
            <div className="grid min-h-64 place-items-center rounded-[24px] border border-dashed border-border bg-surface/60 px-6 py-10 text-center">
              <div>
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-surface-muted text-muted">
                  <BoardIcon size={25} />
                </span>
                <h3 className="mt-4 text-lg font-bold">Your boards start here</h3>
                <p className="mt-1 text-sm text-muted">
                  Create a board above, then save pins to it from discovery.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {boardEntries.map((entry) => {
                const { board, source } = entry;
                const previewPin = getPreviewPin(entry);
                const key = getBoardKey(entry);
                const editing = editingBoardKey === key;
                const boardHref = getBoardHref(entry);
                const pending = pendingBoardKey === key;

                return (
                  <article
                    className="overflow-hidden rounded-[22px] border border-border bg-surface shadow-[0_6px_24px_rgba(37,31,23,.04)]"
                    key={key}
                  >
                    <Link
                      className="group block focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#df3f33]"
                      href={boardHref}
                    >
                      <div className="relative grid aspect-[1.55] place-items-center overflow-hidden bg-surface-muted">
                        {previewPin ? (
                          <Image
                            alt=""
                            className="object-cover transition duration-500 group-hover:scale-[1.025]"
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            src={previewPin.image}
                            unoptimized={previewPin.unoptimized}
                          />
                        ) : (
                          <span className="grid size-14 place-items-center rounded-full bg-surface/80 text-muted">
                            <BoardIcon size={25} />
                          </span>
                        )}
                        <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold text-muted">
                          {source === "database" ? "Account" : "This browser"}
                        </span>
                        <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold text-muted">
                          {board.pinIds.length} {board.pinIds.length === 1 ? "pin" : "pins"}
                        </span>
                      </div>
                      <div className="px-4 pb-4 pt-3.5">
                        <h3 className="truncate text-base font-bold">{board.name}</h3>
                        <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-muted">
                          {board.description || "No description yet."}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
                      <Link
                        className="text-sm font-semibold text-muted transition hover:text-[#df3f33] focus-visible:outline-2 focus-visible:outline-[#df3f33]"
                        href={boardHref}
                      >
                        Open board
                      </Link>
                      <div className="flex gap-1">
                        <button
                          className="rounded-full px-3 py-2 text-xs font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-[#df3f33]"
                          disabled={pending}
                          onClick={() => setEditingBoardKey(editing ? null : key)}
                          type="button"
                        >
                          {editing ? "Cancel" : "Rename"}
                        </button>
                        <button
                          className="rounded-full px-3 py-2 text-xs font-semibold text-accent-strong transition hover:bg-danger-surface focus-visible:outline-2 focus-visible:outline-[#df3f33] disabled:opacity-50"
                          disabled={pending}
                          onClick={() => void confirmDelete(entry)}
                          type="button"
                        >
                          {pending ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    </div>

                    {editing && (
                      <div className="border-t border-border p-4">
                        <BoardForm
                          initialDescription={board.description}
                          initialName={board.name}
                          onCancel={() => setEditingBoardKey(null)}
                          onSubmit={async (name, description) => {
                            if (source === "database") {
                              await updateDatabaseBoard(board.id, name, description);
                            } else {
                              updateBoard(board.id, name, description);
                            }
                            setEditingBoardKey(null);
                          }}
                          submitLabel="Save changes"
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
