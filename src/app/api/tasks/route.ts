// src/app/api/tasks/route.ts
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { Timestamp } from "firebase-admin/firestore";
import { getUidFromToken } from "@/lib/auth/get-uid";

export async function GET() {
  try {
    const uid = await getUidFromToken();
    const tasksSnapshot = await adminDb
      .collection("users")
      .doc(uid)
      .collection("tasks")
      .orderBy("createdAt", "desc")
      .get();

    const tasks = tasksSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        text: data.text,
        completed: data.completed,
        createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
      };
    });

    return NextResponse.json(tasks);
  } catch (error: any) {
    console.error("Error fetching tasks:", error);
    if (error.message.includes("token")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const uid = await getUidFromToken();
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json({ error: "Missing task text" }, { status: 400 });
    }

    const newTask = {
      text,
      completed: false,
      createdAt: Timestamp.now(),
    };

    const taskRef = await adminDb
      .collection("users")
      .doc(uid)
      .collection("tasks")
      .add(newTask);

    return NextResponse.json({ id: taskRef.id, ...newTask });
  } catch (error: any) {
    console.error("Error creating task:", error);
    if (error.message.includes("token")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
