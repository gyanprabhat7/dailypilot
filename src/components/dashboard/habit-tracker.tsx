"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Habit } from "@/types";

export default function HabitTracker() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabitText, setNewHabitText] = useState("");
  const [loading, setLoading] = useState(true);

  const getAuthHeaders = useCallback(async () => {
    if (!user) throw new Error("User not authenticated");
    const token = await user.getIdToken();
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchHabits = async () => {
      setLoading(true);
      try {
        const headers = await getAuthHeaders();
        const response = await fetch("/api/habits", { headers });
        if (response.ok) {
          const data = await response.json();
          // Convert date strings from server to Date objects
          const formattedData = data.map((habit: any) => ({
            ...habit,
            createdAt: new Date(habit.createdAt),
            completions: habit.completions.map((c: string) => new Date(c)),
          }));
          setHabits(formattedData);
        }
      } catch (error) {
        console.error("Failed to fetch habits:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHabits();
  }, [user, getAuthHeaders]);

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newHabitText.trim() === "" || !user) return;

    try {
      const headers = await getAuthHeaders();
      const response = await fetch("/api/habits", {
        method: "POST",
        headers,
        body: JSON.stringify({ text: newHabitText }),
      });
      if (response.ok) {
        const newHabit = await response.json();
        setHabits((prev) => [{ ...newHabit, createdAt: new Date(newHabit.createdAt), completions: [] }, ...prev]);
      }
    } catch (error) {
      console.error("Failed to add habit:", error);
    }
    setNewHabitText("");
  };

  const toggleHabitCompletion = async (id: string) => {
    if (!user) return;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/habits/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ date: today.toISOString() }),
      });

      // Optimistically update UI
      setHabits(
        habits.map((habit) => {
          if (habit.id === id) {
            const alreadyCompleted = habit.completions.some(
              (comp) => new Date(comp).setHours(0, 0, 0, 0) === today.getTime()
            );
            if (alreadyCompleted) {
              return {
                ...habit,
                completions: habit.completions.filter(
                  (comp) => new Date(comp).setHours(0, 0, 0, 0) !== today.getTime()
                ),
              };
            } else {
              return { ...habit, completions: [...habit.completions, today] };
            }
          }
          return habit;
        })
      );
    } catch (error) {
      console.error("Failed to toggle habit completion:", error);
    }
  };
  
  const isCompletedToday = (habit: Habit) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return habit.completions.some(comp => new Date(comp).setHours(0,0,0,0) === today.getTime());
  }

  if (loading) {
    return <div className="p-4 text-center text-gray-500">Loading habits...</div>;
  }

  return (
    <div className="p-4 mt-6 bg-white border rounded-lg shadow-sm md:mt-0">
      <h3 className="text-lg font-semibold">Habit Tracker</h3>
      <form onSubmit={handleAddHabit} className="flex gap-2 mt-4">
        <input
          type="text"
          value={newHabitText}
          onChange={(e) => setNewHabitText(e.target.value)}
          placeholder="Add a new habit..."
          className="flex-grow px-3 py-2 placeholder-gray-400 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800 disabled:bg-gray-400"
          disabled={!user}
        >
          Add Habit
        </button>
      </form>
      <div className="mt-4 space-y-2">
        {habits.map((habit) => (
          <div
            key={habit.id}
            onClick={() => toggleHabitCompletion(habit.id)}
            className={`flex items-center justify-between p-3 rounded-md cursor-pointer transition-colors ${
              isCompletedToday(habit)
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 hover:bg-gray-200"
            }`}
          >
            <span>{habit.text}</span>
            {/* Optional: Add a delete button here if desired */}
          </div>
        ))}
      </div>
    </div>
  );
}
