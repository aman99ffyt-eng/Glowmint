import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Returns ONLY enabled payment gateways (code, display_name, and UPI ID for manual_upi).
 * Secret keys and API keys are NEVER exposed to clients.
 */
export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ gateways: [], configured: false });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_enabled_payment_gateways");

    if (error) {
      console.error("Failed to fetch enabled gateways:", error);
      return NextResponse.json({ gateways: [], error: error.message }, { status: 500 });
    }

    return NextResponse.json({ gateways: data ?? [], configured: true });
  } catch (err) {
    console.error("Checkout gateways error:", err);
    return NextResponse.json(
      { gateways: [], error: "Unable to load payment options." },
      { status: 500 }
    );
  }
}
