"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { useCart } from "@/components/providers/CartProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import type { PublicPaymentGateway } from "@/types/database";
import { cn, formatINR, GATEWAY_META, optimizeMediaUrl } from "@/lib/utils";

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user, profile, openAuthModal } = useAuth();

  const [gateways, setGateways] = useState<PublicPaymentGateway[]>([]);
  const [loadingGateways, setLoadingGateways] = useState(true);
  const [selectedGateway, setSelectedGateway] = useState<string>("");
  const [upiRef, setUpiRef] = useState("");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  const [placedMessage, setPlacedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      if (!fullName && profile.full_name) setFullName(profile.full_name);
      if (!phone && profile.phone) setPhone(profile.phone);
    }
  }, [profile, fullName, phone]);

  useEffect(() => {
    fetch("/api/checkout/gateways", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const list = (data.gateways ?? []) as PublicPaymentGateway[];
        setGateways(list);
        if (list.length > 0) setSelectedGateway(list[0].gateway_code);
      })
      .catch(() => setGateways([]))
      .finally(() => setLoadingGateways(false));
  }, []);

  const activeGatewayObj = gateways.find(
    (g) => g.gateway_code === selectedGateway
  );

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      openAuthModal("/checkout");
      return;
    }

    if (!selectedGateway) {
      setError("Please select an enabled payment method.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
          })),
          payment_gateway: selectedGateway,
          payment_reference:
            selectedGateway === "manual_upi" ? upiRef.trim() : null,
          shipping_address: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            address_line1: address1.trim(),
            address_line2: address2.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pincode: pincode.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not place order.");

      setPlacedOrderId(data.order.id);
      setPlacedMessage(data.message);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {placedOrderId ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-[#e6e0d6] bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-[#1e6b52]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="font-display text-4xl font-semibold text-[#1a1917]">
              Order Confirmed
            </h1>
            <p className="mt-2 text-sm text-[#6e6a63]">
              {placedMessage || "Thank you for shopping with Glowmint."}
            </p>
            <p className="mt-4 rounded-xl bg-[#faf8f5] px-4 py-2 font-mono text-xs text-[#1a1917]">
              Order ID: {placedOrderId.slice(0, 8).toUpperCase()}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/orders"
                className="rounded-full bg-[#1a1917] px-6 py-3 text-sm font-semibold text-white hover:bg-[#9f5236]"
              >
                Track in My Orders
              </Link>
              <Link
                href="/"
                className="rounded-full border border-[#dfd8cc] px-6 py-3 text-sm font-semibold text-[#1a1917] hover:bg-[#faf8f5]"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-md rounded-3xl border border-[#e6e0d6] bg-white p-10 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#9f5236]" />
            <h1 className="font-display mt-4 text-3xl font-semibold">
              Your bag is empty
            </h1>
            <p className="mt-2 text-sm text-[#6e6a63]">
              Add products before heading to checkout.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-[#1a1917] px-7 py-3 text-sm font-semibold text-white hover:bg-[#9f5236]"
            >
              Browse Storefront
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
                  Secure Checkout
                </p>
                <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
                  Delivery &amp; Payment
                </h1>
              </div>

              {!user && (
                <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#e0d9cd] bg-white p-4 sm:flex-row sm:items-center">
                  <p className="text-sm text-[#4f4b45]">
                    Please sign in to place your order and track delivery.
                  </p>
                  <button
                    type="button"
                    onClick={() => openAuthModal("/checkout")}
                    className="rounded-full bg-[#1a1917] px-5 py-2 text-xs font-semibold text-white hover:bg-[#9f5236]"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Shipping Address */}
              <div className="rounded-3xl border border-[#e6e0d6] bg-white p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
                  Shipping Address
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Full Name
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Rahul Sharma"
                      className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Phone Number
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Address Line 1
                  </label>
                  <input
                    required
                    value={address1}
                    onChange={(e) => setAddress1(e.target.value)}
                    placeholder="Flat / House No., Building, Street"
                    className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Landmark / Locality (Optional)
                  </label>
                  <input
                    value={address2}
                    onChange={(e) => setAddress2(e.target.value)}
                    placeholder="Near Metro Station..."
                    className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">City</label>
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mumbai"
                      className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      State
                    </label>
                    <input
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Maharashtra"
                      className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Pincode
                    </label>
                    <input
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="400001"
                      className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Payment Methods */}
              <div className="rounded-3xl border border-[#e6e0d6] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
                    Payment Method
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1e6b52]">
                    <Lock className="h-3.5 w-3.5" /> SSL Encrypted
                  </span>
                </div>

                {loadingGateways ? (
                  <div className="flex items-center gap-2 py-6 text-sm text-[#6e6a63]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading enabled payment options...
                  </div>
                ) : gateways.length === 0 ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                    No payment gateways are currently enabled. A Super Admin can
                    enable Razorpay, Cashfree, FreePay / PhonePe, or Manual UPI
                    inside <strong>/admin/payments</strong>.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {gateways.map((gw) => {
                      const meta = GATEWAY_META[gw.gateway_code];
                      const active = selectedGateway === gw.gateway_code;
                      return (
                        <label
                          key={gw.gateway_code}
                          className={cn(
                            "flex cursor-pointer items-start gap-3.5 rounded-2xl border-2 p-4 transition",
                            active
                              ? "border-[#1a1917] bg-[#faf8f5]"
                              : "border-[#ece6dc] bg-white hover:border-[#cfc7b9]"
                          )}
                        >
                          <input
                            type="radio"
                            name="payment_gateway"
                            value={gw.gateway_code}
                            checked={active}
                            onChange={() => setSelectedGateway(gw.gateway_code)}
                            className="mt-1 accent-[#1a1917]"
                          />
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {gw.gateway_code === "manual_upi" ||
                              gw.gateway_code === "freepay_phonepe" ? (
                                <Smartphone className="h-4 w-4 text-[#9f5236]" />
                              ) : (
                                <CreditCard className="h-4 w-4 text-[#9f5236]" />
                              )}
                              <span className="text-sm font-semibold text-[#1a1917]">
                                {gw.display_name}
                              </span>
                              {meta?.badge && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#1e6b52]">
                                  {meta.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#6e6a63]">
                              {meta?.subtitle}
                            </p>
                          </div>
                        </label>
                      );
                    })}

                    {selectedGateway === "manual_upi" && (
                      <div className="rounded-2xl border border-[#dfd8cc] bg-[#faf8f5] p-4 space-y-3">
                        <p className="text-xs text-[#4f4b45]">
                          Send <strong>{formatINR(subtotal)}</strong> to UPI ID:{" "}
                          <span className="rounded bg-white px-2 py-0.5 font-mono font-semibold text-[#1a1917]">
                            {activeGatewayObj?.upi_id || "merchant@upi"}
                          </span>
                        </p>
                        <div>
                          <label className="mb-1 block text-xs font-semibold">
                            UPI UTR / Transaction Reference Number *
                          </label>
                          <input
                            required
                            value={upiRef}
                            onChange={(e) => setUpiRef(e.target.value)}
                            placeholder="e.g., 435612987451"
                            className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm font-mono focus:border-[#9f5236] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-5">
              <div className="sticky top-28 rounded-3xl border border-[#e6e0d6] bg-white p-6 space-y-5">
                <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
                  Order Summary
                </h2>
                <ul className="divide-y divide-[#f1ece4]">
                  {items.map((item) => (
                    <li key={item.product_id} className="flex gap-3.5 py-3">
                      <img
                        src={optimizeMediaUrl(item.image_url, { width: 160 })}
                        alt={item.title}
                        className="h-16 w-14 rounded-lg bg-[#f1ece4] object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium text-[#1a1917]">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#6e6a63]">
                          Qty: {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-semibold">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 border-t border-[#e6e0d6] pt-4 text-sm">
                  <div className="flex justify-between text-[#6e6a63]">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#6e6a63]">
                    <span>Shipping</span>
                    <span className="font-medium text-[#1e6b52]">Free</span>
                  </div>
                  <div className="flex justify-between border-t border-[#f1ece4] pt-3 text-base font-bold text-[#1a1917]">
                    <span>Total</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || gateways.length === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1a1917] py-3.5 text-sm font-semibold text-white transition hover:bg-[#9f5236] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Place Order • {formatINR(subtotal)}
                </button>
              </div>
            </aside>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
