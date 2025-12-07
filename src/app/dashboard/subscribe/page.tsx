"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function SubscribePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/signin");
    }
  }, [user, loading, router]);

  const handleSubscribe = async () => {
    if (!user) return;

    try {
      // Step 1: Create an order on the backend
      const orderResponse = await fetch("/api/razorpay/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 99900, currency: "INR" }), // Example: ₹999.00
      });
      
      const order = await orderResponse.json();
      if (!orderResponse.ok) {
        throw new Error(order.error || "Failed to create order");
      }

      // Step 2: Open Razorpay Checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: "DailyPilot AI",
        description: "Premium Subscription",
        order_id: order.id,
        handler: async function (response: any) {
          const token = await user.getIdToken();
          // Step 3: Verify payment on the backend
          await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { 
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          alert("Payment Successful!");
          router.push("/dashboard");
        },
        prefill: {
          name: user.displayName || "",
          email: user.email || "",
        },
        theme: {
          color: "#000000",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error("Subscription failed:", error);
      alert(`Subscription failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <div className="flex flex-col min-h-screen bg-gray-50">
        <header className="flex items-center justify-between p-4 bg-white border-b">
          <h1 className="text-xl font-bold" onClick={() => router.push('/dashboard')}>DailyPilot AI</h1>
        </header>
        <main className="flex flex-col items-center justify-center flex-grow p-4 text-center">
          <h2 className="text-3xl font-bold">Unlock Premium Features</h2>
          <p className="mt-2 text-gray-600">
            Subscribe to get unlimited access to all features.
          </p>
          <div className="p-8 mt-8 bg-white border rounded-lg shadow-md">
            <p className="text-4xl font-bold">₹999 <span className="text-lg font-normal">/ year</span></p>
            <button
              onClick={handleSubscribe}
              className="w-full px-8 py-3 mt-6 text-lg font-medium text-white bg-black rounded-md hover:bg-gray-800"
            >
              Subscribe Now
            </button>
          </div>
        </main>
      </div>
    </>
  );
}
