// src/app/api/habits/route.ts
import { NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase/admin";
import { headers } from "next/headers";
import { Timestamp } from "firebase-admin/firestore";

async function getUidFromToken() {
  const headersList = headers();
  const token = headersList.get("Authorization")?.split("Bearer ")[1];

  if (!token) {
    throw new Error("No token provided");
  }

  const decodedToken = await adminAuth.verifyIdToken(token);
  return decodedToken.uid;
}

export async function GET() {
  try {
    const uid = await getUidFromToken();
    const habitsSnapshot = await adminDb
      .collection("users")
      .doc(uid)
      .collection("habits")
      .orderBy("createdAt", "desc")
      .get();

    const habits = habitsSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        text: data.text,
        createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
        completions: data.completions.map((c: Timestamp) => c.toDate().toISOString()),
      };
    });

    return NextResponse.json(habits);
  } catch (error: any) {
    console.error("Error fetching habits:", error);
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
      return NextResponse.json({ error: "Missing habit text" }, { status: 400 });
    }

    const newHabit = {
      text,
      completions: [],
      createdAt: Timestamp.now(),
    };

    const habitRef = await adminDb
      .collection("users")
      .doc(uid)
      .collection("habits")
      .add(newHabit);

    return NextResponse.json({ id: habitRef.id, ...newHabit });
  } catch (error: any) {
    console.error("Error creating habit:", error);
    if (error.message.includes("token")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
