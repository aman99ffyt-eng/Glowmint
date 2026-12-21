"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type FaqItem = { q: string; a: string };

export const HOME_FAQS: FaqItem[] = [
  {
    q: "How do I pay?",
    a: "Pay securely via Razorpay, Cashfree, PhonePe / FreePay, or Manual UPI — whichever options are enabled at checkout. Orders are confirmed personally before dispatch.",
  },
  {
    q: "What happens after I place an order?",
    a: "Your order is saved in My Orders. Our team confirms the product, price, and delivery address via phone or WhatsApp before shipping.",
  },
  {
    q: "How long does delivery take?",
    a: "Usually 3–7 working days after your order is confirmed, depending on your PIN code across India.",
  },
  {
    q: "Can I cancel my order or raise a complaint?",
    a: "Yes. You can cancel anytime before dispatch, or raise a complaint directly from My Orders and track status live (Pending → Working → Resolved).",
  },
];

export const ALL_FAQS: FaqItem[] = [
  ...HOME_FAQS,
  {
    q: "Are there any delivery charges?",
    a: "Complimentary pan-India shipping is included on orders, and any special express charge is always communicated clearly before dispatch.",
  },
  {
    q: "Are the reviews genuine?",
    a: "Yes! Customers can post verified photo and video reviews directly on product pages. Click any thumbnail to view full screen.",
  },
  {
    q: "What if I receive a damaged or wrong item?",
    a: "Please record a quick unboxing video and raise a complaint in My Orders within 48 hours of delivery. Our support team will resolve it promptly.",
  },
  {
    q: "Do the photos match the product?",
    a: "We use real photos and video previews wherever possible. Minor colour variations can occur due to screens and lighting.",
  },
  {
    q: "Is my information safe?",
    a: "We only collect what we need to deliver your order — name, phone, and address. Authentication is secured by Supabase Auth with strict Row-Level Security.",
  },
];

export function FaqList({ items }: { items: FaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y rounded-2xl border bg-card px-5">
      {items.map((f, i) => {
        const open = openIdx === i;
        return (
          <div key={f.q} className="py-1">
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : i)}
              className="flex w-full items-center justify-between gap-4 py-4 text-left text-base font-medium text-foreground transition hover:text-primary"
              aria-expanded={open}
            >
              <span>{f.q}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                  open && "rotate-180 text-primary"
                )}
              />
            </button>
            {open && (
              <p className="pb-4 pr-6 text-[15px] leading-relaxed text-muted-foreground">
                {f.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
