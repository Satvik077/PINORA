import Link from "next/link";

export function PinNotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 py-16 text-center">
      <div className="max-w-md">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#df3f33]">
          Pin not found
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-[-0.04em]">
          This pin isn’t here
        </h1>
        <p className="mt-3 text-muted">
          It may have been removed, or the link may be incorrect.
        </p>
        <Link
          className="mt-7 inline-flex rounded-full bg-[#df3f33] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
          href="/"
        >
          Back to discovery
        </Link>
      </div>
    </main>
  );
}
