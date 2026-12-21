"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import { isAdminOrStaff } from "@/lib/utils";

const NAV = [
  { href: "/shop", label: "Shop all" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;

export function Navbar() {
  const router = useRouter();
  const { user, profile, openAuthModal, signOut, loading } = useAuth();
  const { totalItems, openCart } = useCart();

  const [q, setQ] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const showAdmin = isAdminOrStaff(profile);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    setMobileOpen(false);
    const trimmed = q.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="-ml-2 rounded-full p-2 text-foreground md:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-6 w-6" />
        </button>

        <Link href="/" className="flex items-center gap-2">
          <span className="font-display text-2xl font-semibold text-primary">
            Glowmint
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-6 text-sm md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="text-muted-foreground transition hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
          {user && (
            <Link
              href="/orders"
              className="text-muted-foreground transition hover:text-foreground"
            >
              My Orders
            </Link>
          )}
          {showAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              {profile?.role === "super_admin" ? "Admin" : "Staff"}
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form onSubmit={submitSearch} className="hidden md:block">
            <div className="flex items-center gap-2 rounded-full border bg-card px-3 py-1.5">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products"
                className="w-40 bg-transparent text-sm outline-none"
                aria-label="Search products"
              />
            </div>
          </form>

          <button
            type="button"
            className="rounded-full p-2 md:hidden"
            aria-label="Search"
            onClick={() => setSearchOpen((v) => !v)}
          >
            {searchOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Search className="h-5 w-5" />
            )}
          </button>

          {!loading &&
            (user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary/40"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold uppercase text-primary-foreground">
                    {profile?.full_name?.[0] ||
                      user.email?.[0] ||
                      user.phone?.slice(-1) ||
                      "U"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>

                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setMenuOpen(false)}
                    />
                    <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border bg-card p-1.5 shadow-xl">
                      <div className="border-b px-3 py-2.5">
                        <p className="truncate text-xs font-semibold">
                          {profile?.full_name || "Customer"}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {user.email || user.phone}
                        </p>
                        {profile?.role && profile.role !== "customer" && (
                          <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">
                            {profile.role.replace("_", " ")}
                          </span>
                        )}
                      </div>
                      <Link
                        href="/orders"
                        onClick={() => setMenuOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-muted"
                      >
                        <Package className="h-4 w-4 text-muted-foreground" />
                        My Orders &amp; Complaints
                      </Link>
                      {showAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false);
                          await signOut();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition hover:border-primary"
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            ))}

          <button
            type="button"
            onClick={openCart}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            aria-label="Open bag"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="text-xs font-bold">{totalItems}</span>
          </button>
        </div>
      </div>

      {searchOpen && (
        <form onSubmit={submitSearch} className="border-t px-4 py-3 md:hidden">
          <div className="flex items-center gap-2 rounded-full border bg-card px-4 py-2.5">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search bags, earrings, clips…"
              className="w-full bg-transparent text-base outline-none"
              aria-label="Search products"
            />
          </div>
        </form>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="flex h-full w-72 flex-col bg-background p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl font-semibold text-primary">
                Glowmint
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-full p-1.5 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="border-b py-4 text-lg"
              >
                Home
              </Link>
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMobileOpen(false)}
                  className="border-b py-4 text-lg"
                >
                  {n.label}
                </Link>
              ))}
              {user && (
                <Link
                  href="/orders"
                  onClick={() => setMobileOpen(false)}
                  className="border-b py-4 text-lg"
                >
                  My Orders
                </Link>
              )}
              {showAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="border-b py-4 text-lg font-medium text-primary"
                >
                  Admin Panel
                </Link>
              )}
            </nav>
          </aside>
        </div>
      )}
    </header>
  );
}
