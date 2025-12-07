// src/app/api/razorpay/webhook/route.ts
import { NextResponse } from "next/server";
import crypto from "crypto";
import { adminDb } from "@/lib/firebase/admin";

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET!;

  try {
    const body = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    const shasum = crypto.createHmac("sha256", secret);
    shasum.update(body);
    const digest = shasum.digest("hex");

    if (digest !== signature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    // Signature is valid, process the event
    const event = JSON.parse(body);
    const { payload } = event;

    if (event.event === "subscription.charged") {
      const subscription = payload.subscription.entity;
      const customerId = subscription.customer_id;
      // You would need to map your internal user ID to Razorpay's customer_id
      // For now, we don't have this mapping, so this part is a placeholder.
      // In a real app, you'd store the customer_id when the user first subscribes.
      console.log(`Subscription charged for customer ${customerId}`);
    }

    if (event.event === "subscription.cancelled") {
      const subscription = payload.subscription.entity;
      const customerId = subscription.customer_id;
      // Same as above, you'd need to find the user by customer_id
      console.log(`Subscription cancelled for customer ${customerId}`);
    }

    return NextResponse.json({ status: "ok" });
  } catch (error: any) {
    console.error("Error processing Razorpay webhook:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
