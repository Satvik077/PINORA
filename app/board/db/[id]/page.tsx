import { Suspense } from "react";
import { BoardDetail } from "@/components/BoardDetail";

export default function DatabaseBoardPage({
  params,
}: PageProps<"/board/db/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-background px-5">
          <p className="text-sm text-muted">Loading your board…</p>
        </main>
      }
    >
      <DatabaseBoardPageContent params={params} />
    </Suspense>
  );
}

async function DatabaseBoardPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BoardDetail boardId={id} source="database" />;
}
