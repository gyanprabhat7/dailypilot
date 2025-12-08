// src/app/api/tasks/[id]/route.ts
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getUidFromToken } from "@/lib/auth/get-uid";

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
