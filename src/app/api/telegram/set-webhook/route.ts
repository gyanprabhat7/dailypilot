// src/app/api/telegram/set-webhook/route.ts
import { NextResponse } from "next/server";
import bot from "@/lib/telegram/bot";

const WEBHOOK_URL = `https://dailypilot.epiction.co/api/telegram/webhook`;

export async function GET() {
  try {
    await bot.setWebHook(WEBHOOK_URL);
    console.log(`Webhook set to ${WEBHOOK_URL}`);
    return NextResponse.json({
      success: true,
      message: `Webhook successfully set to ${WEBHOOK_URL}`,
    });
  } catch (error: any) {
    console.error("Error setting webhook:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
