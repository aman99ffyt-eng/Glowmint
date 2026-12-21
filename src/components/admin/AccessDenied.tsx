import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function AccessDenied({
  title = "Access Restricted",
  message = "Your account does not have permission to view this section.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div className="mx-auto my-16 max-w-md rounded-3xl border border-[#e6e0d6] bg-white p-10 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl font-semibold text-[#1a1917]">
        {title}
      </h1>
      <p className="mt-2 text-sm text-[#6e6a63]">{message}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-[#1a1917] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#9f5236]"
        >
          Return to Store
        </Link>
        <Link
          href="/admin"
          className="rounded-full border border-[#dfd8cc] px-5 py-2.5 text-xs font-semibold text-[#1a1917] hover:bg-[#faf8f5]"
        >
          Dashboard Home
        </Link>
      </div>
    </div>
  );
}
