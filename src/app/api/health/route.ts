// src/app/api/health/route.ts
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";

export async function GET() {
  try {
    // A simple check to see if we can access Firestore
    await adminDb.listCollections();
    return NextResponse.json({ status: "ok", message: "Firebase Admin SDK is initialized." });
  } catch (error: any) {
    console.error("Firebase Admin SDK initialization error:", error);
    return NextResponse.json(
      { status: "error", message: error.message },
      { status: 500 }
    );
  }
}
