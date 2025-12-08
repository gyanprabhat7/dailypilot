// src/app/api/tasks/[id]/route.ts
import { NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase/admin";
import { headers } from "next/headers";

async function getUidFromToken() {
  const headersList = headers();
  const token = headersList.get("Authorization")?.split("Bearer ")[1];

  if (!token) {
    throw new Error("No token provided");
  }

  const decodedToken = await adminAuth.verifyIdToken(token);
  return decodedToken.uid;
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const uid = await getUidFromToken();
    const { id } = await params;
    const { completed } = await request.json();

    const taskRef = adminDb
      .collection("users")
      .doc(uid)
      .collection("tasks")
      .doc(id);
      
    await taskRef.update({ completed });

    return NextResponse.json({ success: true, id, completed });
  } catch (error: any) {
    console.error("Error updating task:", error);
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

    const taskRef = adminDb
      .collection("users")
      .doc(uid)
      .collection("tasks")
      .doc(id);

    await taskRef.delete();

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    console.error("Error deleting task:", error);
    if (error.message.includes("token")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
