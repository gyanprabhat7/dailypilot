"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/auth-provider";
import { auth } from "@/lib/firebase/config";

export default function HomePage() {
  const { user, loading } = useAuth();

  const handleSignOut = async () => {
    await auth.signOut();
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <header className="flex items-center justify-between p-4 border-b">
        <h1 className="text-xl font-bold">DailyPilot AI</h1>
        <nav className="flex items-center gap-4">
          {loading ? (
            <div className="w-20 h-8 bg-gray-200 rounded animate-pulse" />
          ) : user ? (
            <>
              <Link
                href="/dashboard"
                className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800"
              >
                Dashboard
              </Link>
              <button
                onClick={handleSignOut}
                className="text-sm font-medium text-gray-600 hover:text-black"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/signin"
                className="text-sm font-medium text-gray-600 hover:text-black"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800"
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </header>
      <main className="flex flex-col items-center justify-center flex-grow text-center">
        <h2 className="text-4xl font-bold">Welcome to DailyPilot AI</h2>
        <p className="mt-4 text-lg text-gray-600">
          Your personal AI assistant for tasks, habits, and reminders.
        </p>
        <div className="mt-8">
          <Link
            href={user ? "/dashboard" : "/signup"}
            className="px-8 py-3 text-lg font-medium text-white bg-black rounded-md hover:bg-gray-800"
          >
            Get Started
          </Link>
        </div>
      </main>
    </div>
  );
}
