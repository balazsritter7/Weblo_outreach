"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "A belépés nem sikerült.");
        return;
      }
      const next = searchParams.get("next") || "/";
      router.replace(next);
      router.refresh();
    } catch {
      setError("Hálózati hiba. Próbáld újra.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={onSubmit} className="card w-full max-w-md p-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
          Weblo Agency
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          Megkeresési dashboard
        </h1>
        <p className="mt-2 text-sm muted">
          Add meg a dashboard jelszavát a folytatáshoz.
        </p>
        <label className="mt-6 block text-sm font-medium" htmlFor="password">
          Jelszó
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 h-11 w-full rounded-lg border border-[var(--card-border)] bg-transparent px-3 outline-none ring-[var(--ring)] focus:ring-2"
          autoComplete="current-password"
          autoFocus
        />
        {error ? (
          <p className="mt-3 text-sm text-[var(--danger)]">{error}</p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[#042f2e] disabled:opacity-60 dark:text-[#042f2e]"
        >
          {pending ? "Belépés..." : "Belépés"}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
