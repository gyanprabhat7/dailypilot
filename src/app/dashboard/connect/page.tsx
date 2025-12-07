"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ConnectPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/signin");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  const connectCommand = `/connect ${user.uid}`;

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="flex items-center justify-between p-4 bg-white border-b">
        <h1 className="text-xl font-bold" onClick={() => router.push('/dashboard')}>DailyPilot AI</h1>
      </header>
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-semibold">Connect your Telegram Account</h2>
          <p className="mt-4 text-gray-600">
            To connect your Telegram account, send the following command to the
            DailyPilot AI bot on Telegram:
          </p>
          <div className="p-4 mt-4 font-mono text-lg bg-gray-100 rounded-md">
            {connectCommand}
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(connectCommand)}
            className="px-4 py-2 mt-4 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800"
          >
            Copy Command
          </button>
        </div>
      </main>
    </div>
  );
}
