"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

interface JoinClientProps {
  companyName: string;
  emailDomain: string;
  inviteCode: string;
  authenticated: boolean;
  userEmail: string | null;
  error: string | null;
}

export function JoinClient({
  companyName,
  emailDomain,
  inviteCode,
  authenticated,
  userEmail,
  error: initialError,
}: JoinClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  async function handleGoogleSignIn() {
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/join/${inviteCode}`,
      },
    });
    if (error) {
      setError(error.message);
    }
  }

  async function handleJoin() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/team/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Failed to join team");
        setLoading(false);
        return;
      }

      // Success — redirect to the game
      router.push("/");
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 p-4">
      <div className="mb-10">
        <Image
          src="/viderica-logo.jpeg"
          alt="Viderica — Start. Build. Exit."
          width={260}
          height={208}
          className="mx-auto"
          priority
        />
      </div>

      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-neutral-100">
            Join {companyName}
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            You&apos;ve been invited to join the team on Viderica
          </p>
          {emailDomain && (
            <p className="mt-1 text-xs text-neutral-500">
              Restricted to @{emailDomain} accounts
            </p>
          )}
        </div>

        {error && (
          <div className="rounded-md bg-red-900/30 border border-red-800 px-3 py-2">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {!authenticated ? (
          // User not logged in — show Google sign-in
          <Button
            variant="outline"
            className="w-full border-neutral-700 bg-neutral-900 py-5 text-neutral-100 hover:bg-neutral-800 hover:text-white"
            onClick={handleGoogleSignIn}
          >
            <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Sign in with Google to join
          </Button>
        ) : !error ? (
          // User authenticated, no errors — show join button
          <div className="space-y-4">
            <div className="rounded-md bg-neutral-900 border border-neutral-800 px-4 py-3 text-center">
              <p className="text-sm text-neutral-300">
                Signed in as <span className="font-medium text-neutral-100">{userEmail}</span>
              </p>
            </div>
            <Button
              className="w-full bg-indigo-700 hover:bg-indigo-600 text-white py-5"
              onClick={handleJoin}
              disabled={loading}
            >
              {loading ? "Joining..." : `Join ${companyName}`}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
