// src/app/api/habits/[id]/route.ts
import { NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase/admin";
import { headers } from "next/headers";
import { Timestamp, FieldValue } from "firebase-admin/firestore";

async function getUidFromToken() {
  const headersList = headers();
  const token = headersList.get("Authorization")?.split("Bearer ")[1];

  if (!token) {
    throw new Error("No token provided");
  }

  const decodedToken = await adminAuth.verifyIdToken(token);
  return decodedToken.uid;
}

// This PUT handler is for toggling a completion for a specific day
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const uid = await getUidFromToken();
    const { id } = await params;
    const { date } = await request.json(); // Expecting a date string in ISO format

    if (!date) {
      return NextResponse.json({ error: "Date is required" }, { status: 400 });
    }

    const completionDate = new Date(date);
    completionDate.setHours(0, 0, 0, 0);
    const completionTimestamp = Timestamp.fromDate(completionDate);

    const habitRef = adminDb
      .collection("users")
      .doc(uid)
      .collection("habits")
      .doc(id);

    const doc = await habitRef.get();
    if (!doc.exists) {
      return NextResponse.json({ error: "Habit not found" }, { status: 404 });
    }

    const completions = (doc.data()?.completions || []) as Timestamp[];
    const alreadyCompleted = completions.some(c => c.isEqual(completionTimestamp));

    if (alreadyCompleted) {
      // Remove the completion
      await habitRef.update({
        completions: FieldValue.arrayRemove(completionTimestamp),
      });
    } else {
      // Add the completion
      await habitRef.update({
        completions: FieldValue.arrayUnion(completionTimestamp),
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error updating habit:", error);
    if (error.message.includes("token")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const uid = await getUidFromToken();
    const { id } = await params;

    const habitRef = adminDb
      .collection("users")
      .doc(uid)
      .collection("habits")
      .doc(id);

    await habitRef.delete();

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    console.error("Error deleting habit:", error);
    if (error.message.includes("token")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
