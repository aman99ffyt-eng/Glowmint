"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Star,
  Store,
  Users,
  UserCog,
  X,
} from "lucide-react";
import type { Profile } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { cn, hasPermission } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
}

export function AdminSidebar({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  const isSuperAdmin = profile.role === "super_admin";

  const items: NavItem[] = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, visible: true },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag, visible: isSuperAdmin },
    { href: "/admin/customers", label: "Customers", icon: Users, visible: isSuperAdmin },
    {
      href: "/admin/products",
      label: "Products",
      icon: Package,
      visible: hasPermission(profile, "can_manage_products"),
    },
    {
      href: "/admin/reviews",
      label: "Reviews",
      icon: Star,
      visible: hasPermission(profile, "can_moderate_reviews"),
    },
    {
      href: "/admin/complaints",
      label: "Complaints",
      icon: AlertTriangle,
      visible: hasPermission(profile, "can_manage_complaints"),
    },
    { href: "/admin/payments", label: "Payments", icon: CreditCard, visible: isSuperAdmin },
    { href: "/admin/staff", label: "Staff", icon: UserCog, visible: isSuperAdmin },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3, visible: isSuperAdmin },
  ].filter((item) => item.visible);

  const mobileTabs = items.slice(0, 4);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-muted/40 pb-20 md:pb-0">
      {/* Exact Sajni sticky light top header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="flex h-14 items-center gap-4 px-4">
          <Link
            href="/admin"
            className="flex items-center gap-2 font-display text-lg font-semibold text-foreground"
          >
            Glowmint Admin
            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide text-primary">
              {isSuperAdmin ? "Super Admin" : "Staff"}
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {profile.full_name || profile.email || profile.phone}
            </span>
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground"
            >
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">View store</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Body with Sajni light left sidebar */}
      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-52 shrink-0 overflow-y-auto border-r border-border bg-background p-3 md:block">
          <nav className="space-y-0.5">
            {items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
                    active
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6">
          {children}
        </main>
      </div>

      {/* Exact Sajni mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-background md:hidden">
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-xs",
                active ? "text-primary font-medium" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center gap-0.5 py-2 text-xs text-muted-foreground"
        >
          <Menu className="h-5 w-5" />
          More
        </button>
      </nav>

      {/* Mobile "All sections" bottom sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="max-h-[80vh] w-full overflow-y-auto rounded-t-2xl border-t bg-background p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg font-semibold">All sections</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-full p-1.5 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="grid grid-cols-3 gap-2">
              {items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border p-3 text-xs",
                      active
                        ? "border-primary text-primary font-medium"
                        : "border-border text-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
