"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);

  async function handleGoogleSignup() {
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
    }
  }

  async function handleEmailSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSuccess(true);
      setLoading(false);
    }
  }

  if (success) {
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
        <div className="w-full max-w-sm text-center space-y-6">
          <div>
            <h1 className="text-xl font-semibold text-neutral-100">Check your email</h1>
            <p className="mt-2 text-sm text-neutral-400">
              We sent a confirmation link to <strong className="text-neutral-200">{email}</strong>.
              Click the link to activate your account.
            </p>
          </div>
          <Link href="/login">
            <Button variant="outline" className="w-full border-neutral-700 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white mt-4">
              Back to Sign In
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 p-4">
      {/* Logo (includes V icon, VIDERICA text, and tagline) */}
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

      {/* Signup Card */}
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-neutral-100">Create your account</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Join your team on Viderica
          </p>
        </div>

        {/* Google OAuth — Primary */}
        <Button
          variant="outline"
          className="w-full border-neutral-700 bg-neutral-900 py-5 text-neutral-100 hover:bg-neutral-800 hover:text-white"
          onClick={handleGoogleSignup}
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
          Sign up with Google
        </Button>

        {error && (
          <div className="rounded-md bg-red-900/30 border border-red-800 px-3 py-2">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {/* Email/Password — Secondary, collapsed by default */}
        {!showEmailForm ? (
          <>
            <div className="relative">
              <Separator className="bg-neutral-800" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-neutral-950 px-2 text-xs text-neutral-600">
                or
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowEmailForm(true)}
              className="w-full text-center text-sm text-neutral-500 hover:text-neutral-300 transition-colors"
            >
              Sign up with email and password
            </button>
          </>
        ) : (
          <>
            <div className="relative">
              <Separator className="bg-neutral-800" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-neutral-950 px-2 text-xs text-neutral-600">
                or
              </span>
            </div>
            <form onSubmit={handleEmailSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-neutral-400 text-xs">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-neutral-900 border-neutral-700 text-neutral-100"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-neutral-400 text-xs">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-neutral-900 border-neutral-700 text-neutral-100"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="text-neutral-400 text-xs">
                  Confirm Password
                </Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-neutral-900 border-neutral-700 text-neutral-100"
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-neutral-800 hover:bg-neutral-700 text-neutral-200"
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </form>
          </>
        )}

        <p className="text-center text-sm text-neutral-500">
          Already have an account?{" "}
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
