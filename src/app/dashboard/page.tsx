"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { auth } from "@/lib/firebase/config";
import TaskList from "@/components/dashboard/task-list";
import HabitTracker from "@/components/dashboard/habit-tracker";
import Link from "next/link";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/signin");
    }
  }, [user, loading, router]);

  const handleSignOut = async () => {
    await auth.signOut();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Or a redirect component
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="flex items-center justify-between p-4 bg-white border-b">
        <h1 className="text-xl font-bold">DailyPilot AI</h1>
        <div className="flex items-center gap-4">
          <Link href="/dashboard/connect" className="text-sm font-medium text-gray-600 hover:text-black">
            Connect Telegram
          </Link>
          <button
            onClick={handleSignOut}
            className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800"
          >
            Sign Out
          </button>
        </div>
      </header>
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-semibold">Welcome, {user.email}</h2>
          <div className="grid gap-6 mt-6 md:grid-cols-2">
            <TaskList />
            <HabitTracker />
          </div>
        </div>
      </main>
    </div>
  );
}

