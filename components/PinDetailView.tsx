"use client";

import Image from "next/image";
import Link from "next/link";
import { PinDetailSaveButton } from "@/components/PinDetailSaveButton";
import { PinNotFound } from "@/components/PinNotFound";
import { usePinoraState } from "@/components/PinoraStateProvider";
import type { Pin } from "@/types/pin";

type PinDetailViewProps = {
  pinId: string;
  initialPin?: Pin;
};

export function PinDetailView({ pinId, initialPin }: PinDetailViewProps) {
  const {
    allPins,
    pinsLoaded,
    publicPinsLoading,
    publicPinsError,
    savedPinsLoading,
    savedPinsError,
    savedPinsLoadFailed,
    retrySavedPins,
  } = usePinoraState();
  const isNumericId = /^\d+$/.test(pinId);
  const parsedPinId = isNumericId ? Number(pinId) : Number.NaN;
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      pinId,
    );
  const pin =
    initialPin ??
    (isNumericId && Number.isSafeInteger(parsedPinId)
      ? allPins.find(
          (candidate) =>
            typeof candidate.id === "number" &&
            candidate.id === parsedPinId,
        )
      : isUuid
        ? allPins.find((candidate) => candidate.id === pinId)
        : undefined);

  if (!initialPin && (!pinsLoaded || (isUuid && publicPinsLoading))) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5">
        <p className="text-sm text-muted" role="status">Loading pin…</p>
      </main>
    );
  }

  if (!pin && isUuid && publicPinsError) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5">
        <p className="max-w-md text-center text-sm text-danger" role="alert">
          {publicPinsError}
        </p>
      </main>
    );
  }

  if (!pin) {
    return <PinNotFound />;
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
      <div className="mx-auto max-w-[1180px]">
        <Link
          className="mb-5 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] sm:mb-7"
          href="/"
        >
          <span aria-hidden="true" className="text-lg leading-none">←</span>
          Back to discovery
        </Link>

        <article className="overflow-hidden rounded-[24px] bg-surface shadow-[0_8px_36px_rgba(37,31,23,.07)] sm:rounded-[30px]">
          <div className="grid lg:grid-cols-[1.15fr_.85fr]">
            <div
              className="relative min-h-[340px] overflow-hidden bg-image-placeholder sm:min-h-[480px] lg:min-h-[680px]"
              style={{ aspectRatio: `${pin.ratio}` }}
            >
              <Image
                alt={`${pin.title} by ${pin.creator}`}
                className="object-cover"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                src={pin.image}
                unoptimized={pin.unoptimized}
              />
            </div>

            <div className="flex flex-col p-6 sm:p-9 lg:p-10">
              <span className="w-fit rounded-full bg-surface-muted px-3.5 py-1.5 text-xs font-semibold text-muted">
                {pin.category}
              </span>
              <h1 className="mt-5 text-3xl font-bold leading-tight tracking-[-0.04em] sm:text-4xl">
                {pin.title}
              </h1>
              <p className="mt-5 text-[15px] leading-7 text-muted">
                {pin.description}
              </p>

              <div className="mt-8 border-t border-border pt-6">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-subtle">
                  Created by
                </p>
                <p className="mt-1.5 text-base font-bold">{pin.creator}</p>
              </div>

              {savedPinsError && (
                <p className="mt-5 text-sm text-danger" role="alert">
                  {savedPinsError}
                  {savedPinsLoadFailed && (
                    <>
                      {" "}
                      <button
                        className="font-bold underline underline-offset-2"
                        onClick={retrySavedPins}
                        type="button"
                      >
                        Retry
                      </button>
                    </>
                  )}
                </p>
              )}

              {savedPinsLoading && (
                <p className="mt-5 text-sm text-muted" role="status">
                  Loading your saved pins…
                </p>
              )}

              <div className="mt-7 flex flex-wrap gap-3 sm:mt-9">
                <PinDetailSaveButton pin={pin} />
              </div>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
