"use client";

import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_WHATSAPP = "919999999999";

export function WhatsAppButton({
  message = "Hi Glowmint, I have a question about a product.",
  label = "Ask on WhatsApp",
  phone = DEFAULT_WHATSAPP,
  className,
}: {
  message?: string;
  label?: string;
  phone?: string;
  className?: string;
}) {
  const digits = phone.replace(/\D/g, "");
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-whatsapp px-5 text-base font-semibold text-whatsapp-foreground transition hover:opacity-90",
        className
      )}
    >
      <MessageCircle className="h-5 w-5" /> {label}
    </a>
  );
}
