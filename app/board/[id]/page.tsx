import { Suspense } from "react";
import { BoardDetail } from "@/components/BoardDetail";

export default function BoardPage({ params }: PageProps<"/board/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-background px-5">
          <p className="text-sm text-muted">Loading your board…</p>
        </main>
      }
    >
      <BoardPageContent params={params} />
    </Suspense>
  );
}

async function BoardPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BoardDetail boardId={id} />;
}
