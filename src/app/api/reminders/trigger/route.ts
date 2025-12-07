// src/app/api/reminders/trigger/route.ts
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import bot from "@/lib/telegram/bot";
import { Timestamp } from "firebase-admin/firestore";

export async function GET() {
  try {
    const now = Timestamp.now();
    const querySnapshot = await adminDb.collectionGroup("reminders")
      .where("sent", "==", false)
      .where("dueAt", "<=", now)
      .get();

    if (querySnapshot.empty) {
      return NextResponse.json({ success: true, message: "No reminders to send." });
    }

    const promises = querySnapshot.docs.map(async (doc) => {
      const reminder = doc.data();
      const userRef = doc.ref.parent.parent; // Get the user document
      if (!userRef) return;

      const userDoc = await userRef.get();
      const userData = userDoc.data();

      if (userData && userData.telegramChatId) {
        await bot.sendMessage(
          userData.telegramChatId,
          `🔔 Reminder: ${reminder.text}`
        );
        await doc.ref.update({ sent: true });
      }
    });

    await Promise.all(promises);

    return NextResponse.json({ success: true, sent: querySnapshot.size });
  } catch (error: any) {
    console.error("Error sending reminders:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
