"use client";

import Link from "next/link";
import { CreatePinForm } from "@/components/CreatePinForm";

export default function CreatePage() {
  return (
    <main className="min-h-screen bg-background px-4 pb-16 pt-7 sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-[1120px]">
        <Link
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
          href="/"
        >
          <span aria-hidden="true" className="text-lg leading-none">←</span>
          Back to discovery
        </Link>

        <div className="mb-6 mt-5 sm:mb-8 sm:mt-7">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#df3f33]">
            Add to your collection
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] sm:text-4xl">
            Create a Pin
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Share an image and the details that make it worth saving.
          </p>
        </div>

        <section
          aria-label="Create a new pin"
          className="rounded-[24px] border border-border bg-surface p-5 shadow-[0_8px_32px_rgba(37,31,23,.05)] sm:p-7 lg:p-8"
        >
          <CreatePinForm />
        </section>
      </div>
    </main>
  );
}
