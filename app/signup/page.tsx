import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-background px-4">
          <p className="text-sm text-muted" role="status">
            Loading signup…
          </p>
        </main>
      }
    >
      <AuthForm mode="signup" />
    </Suspense>
  );
}
