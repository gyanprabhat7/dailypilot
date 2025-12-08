"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Task } from "@/types";

export default function TaskList() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskText, setNewTaskText] = useState("");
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

    const fetchTasks = async () => {
      setLoading(true);
      try {
        const headers = await getAuthHeaders();
        const response = await fetch("/api/tasks", { headers });
        if (response.ok) {
          const data = await response.json();
          setTasks(data);
        }
      } catch (error) {
        console.error("Failed to fetch tasks:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [user, getAuthHeaders]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskText.trim() === "" || !user) return;

    try {
      const headers = await getAuthHeaders();
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers,
        body: JSON.stringify({ text: newTaskText }),
      });
      if (response.ok) {
        const newTask = await response.json();
        // The createdAt from server is a string, convert it
        setTasks((prev) => [{ ...newTask, createdAt: new Date(newTask.createdAt) }, ...prev]);
      }
    } catch (error) {
      console.error("Failed to add task:", error);
    }
    setNewTaskText("");
  };

  const toggleTaskCompletion = async (id: string, completed: boolean) => {
    if (!user) return;
    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ completed: !completed }),
      });
      setTasks(
        tasks.map((task) =>
          task.id === id ? { ...task, completed: !completed } : task
        )
      );
    } catch (error) {
      console.error("Failed to toggle task completion:", error);
    }
  };

  const deleteTask = async (id: string) => {
    if (!user) return;
    try {
      const headers = await getAuthHeaders();
      await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
        headers,
      });
      setTasks(tasks.filter((task) => task.id !== id));
    } catch (error) {
      console.error("Failed to delete task:", error);
    }
  };

  if (loading) {
    return <div className="p-4 text-center text-gray-500">Loading tasks...</div>;
  }

  return (
    <div className="p-4 bg-white border rounded-lg shadow-sm">
      <h3 className="text-lg font-semibold">Tasks</h3>
      <form onSubmit={handleAddTask} className="flex gap-2 mt-4">
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder="Add a new task..."
          className="flex-grow px-3 py-2 placeholder-gray-400 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800 disabled:bg-gray-400"
          disabled={!user}
        >
          Add Task
        </button>
      </form>
      <ul className="mt-4 space-y-2">
        {tasks.map((task) => (
          <li
            key={task.id}
            className="flex items-center justify-between p-2 border-b"
          >
            <span
              className={`flex-grow cursor-pointer ${
                task.completed ? "line-through text-gray-500" : ""
              }`}
              onClick={() => toggleTaskCompletion(task.id, task.completed)}
            >
              {task.text}
            </span>
            <button
              onClick={() => deleteTask(task.id)}
              className="text-sm font-medium text-red-600 hover:text-red-800"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}


