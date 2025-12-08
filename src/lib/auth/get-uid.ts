// src/lib/auth/get-uid.ts
import { headers } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin";

export async function getUidFromToken() {
  const headersList = await headers();
  const token = headersList.get("Authorization")?.split("Bearer ")[1];

  if (!token) {
    throw new Error("No token provided");
  }

  const decodedToken = await adminAuth.verifyIdToken(token);
  return decodedToken.uid;
}
