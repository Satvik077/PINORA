import { Suspense } from "react";
import { PublicProfileView } from "@/components/PublicProfileView";

export default function PublicProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-background px-5">
          <p className="text-sm text-muted" role="status">
            Loading profile…
          </p>
        </main>
      }
    >
      <PublicProfileView />
    </Suspense>
  );
}
