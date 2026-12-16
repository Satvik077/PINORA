import { Suspense } from "react";
import { PinDetailView } from "@/components/PinDetailView";
import { pins as samplePins } from "@/lib/data";

export function generateStaticParams() {
  return samplePins.map((pin) => ({ id: String(pin.id) }));
}

export default function PinDetailPage({
  params,
}: PageProps<"/pin/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-background px-5">
          <p className="text-sm text-muted">Loading pin…</p>
        </main>
      }
    >
      <PinDetailContent params={params} />
    </Suspense>
  );
}

async function PinDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initialPin = samplePins.find((candidate) => String(candidate.id) === id);
  return <PinDetailView initialPin={initialPin} pinId={id} />;
}
