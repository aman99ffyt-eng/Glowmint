import Link from "next/link";
import { MessageSquareWarning, Package } from "lucide-react";
import { PageShell } from "@/components/store/PageShell";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";

export default function ContactPage() {
  return (
    <PageShell
      title="Contact us"
      intro="Have a question about an order, sizing, or delivery? Reach our team anytime."
    >
      <div className="space-y-4">
        <div className="max-w-sm">
          <WhatsAppButton
            label="Chat on WhatsApp"
            message="Hi Glowmint, I need some help with my order."
          />
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border bg-card p-5">
            <MessageSquareWarning className="h-6 w-6 text-primary" />
            <h2 className="!mt-3 !mb-1 text-lg font-semibold">
              Order Issue or Complaint?
            </h2>
            <p className="text-sm text-muted-foreground">
              Raise a ticket directly from your order history and track status
              live (Pending → Working → Resolved).
            </p>
            <Link
              href="/orders"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <Package className="h-4 w-4" /> Open My Orders →
            </Link>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <h2 className="!mt-0 !mb-2 text-lg font-semibold">Support Hours</h2>
            <p className="text-sm text-muted-foreground">
              Monday – Saturday, 10:00 AM – 7:00 PM IST.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              For damaged or wrong items, please share a quick unboxing video
              within 48 hours of delivery.
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
