"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Save,
} from "lucide-react";
import type { PaymentGateway } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { AccessDenied } from "@/components/admin/AccessDenied";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { GATEWAY_META } from "@/lib/utils";

interface GatewayDraft {
  display_name: string;
  api_key: string;
  secret_key: string;
  is_enabled: boolean;
}

export default function AdminPaymentsPage() {
  const { profile } = useAuth();
  const isSuperAdmin = profile?.role === "super_admin";

  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [drafts, setDrafts] = useState<Record<string, GatewayDraft>>({});
  const [showSecret, setShowSecret] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadGateways = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/payment-gateways", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed loading gateways.");
      const list = (data.gateways ?? []) as PaymentGateway[];
      setGateways(list);

      const nextDrafts: Record<string, GatewayDraft> = {};
      for (const g of list) {
        nextDrafts[g.gateway_code] = {
          display_name: g.display_name,
          api_key: g.api_key || "",
          secret_key: "",
          is_enabled: g.is_enabled,
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load settings.");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadGateways();
  }, [loadGateways]);

  if (profile && !isSuperAdmin) {
    return (
      <AccessDenied
        title="Super Admin Only"
        message="Payment gateway API keys and secrets can only be viewed or updated by a Super Admin."
      />
    );
  }

  const updateDraft = (code: string, patch: Partial<GatewayDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [code]: { ...prev[code], ...patch },
    }));
  };

  const handleSave = async (gw: PaymentGateway, overrideEnabled?: boolean) => {
    const code = gw.gateway_code;
    const draft = drafts[code];
    if (!draft) return;

    setSavingCode(code);
    setError(null);
    setNotice(null);

    const payload: Record<string, unknown> = {
      gateway_code: code,
      display_name: draft.display_name,
      api_key: draft.api_key,
      is_enabled:
        overrideEnabled !== undefined ? overrideEnabled : draft.is_enabled,
    };
    if (draft.secret_key.trim()) {
      payload.secret_key = draft.secret_key.trim();
    }

    try {
      const res = await fetch("/api/admin/payment-gateways", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed.");

      const updated = data.gateway as PaymentGateway;
      setGateways((prev) =>
        prev.map((item) => (item.gateway_code === code ? updated : item))
      );
      setDrafts((prev) => ({
        ...prev,
        [code]: {
          display_name: updated.display_name,
          api_key: updated.api_key || "",
          secret_key: "",
          is_enabled: updated.is_enabled,
        },
      }));
      setNotice(
        `${updated.display_name} saved (${
          updated.is_enabled ? "Visible at Checkout" : "Hidden from Checkout"
        }).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save gateway.");
    } finally {
      setSavingCode(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
          Dynamic Checkout Configuration
        </p>
        <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
          Payment Gateways
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-[#6e6a63]">
          <Lock className="h-4 w-4 text-[#1e6b52]" />
          Only enabled gateways appear on the checkout page. Secret keys are encrypted at rest and never exposed to customers.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#6e6a63]">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading payment gateways...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {gateways.map((gw) => {
            const draft = drafts[gw.gateway_code];
            if (!draft) return null;
            const meta = GATEWAY_META[gw.gateway_code];
            const isManualUpi = gw.gateway_code === "manual_upi";
            const visible = Boolean(showSecret[gw.gateway_code]);

            return (
              <div
                key={gw.gateway_code}
                className="flex flex-col rounded-3xl border border-[#e6e0d6] bg-white p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#f1ece4] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
                        {meta?.label || gw.display_name}
                      </h2>
                      <span
                        className={
                          draft.is_enabled
                            ? "rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1e6b52]"
                            : "rounded-full bg-[#f1ece4] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#8d877c]"
                        }
                      >
                        {draft.is_enabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#6e6a63]">
                      {meta?.subtitle}
                    </p>
                  </div>

                  <ToggleSwitch
                    checked={draft.is_enabled}
                    disabled={savingCode === gw.gateway_code}
                    onChange={(next) => {
                      updateDraft(gw.gateway_code, { is_enabled: next });
                      handleSave(gw, next);
                    }}
                    label={`Enable ${meta?.label}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Checkout Display Label
                  </label>
                  <input
                    value={draft.display_name}
                    onChange={(e) =>
                      updateDraft(gw.gateway_code, {
                        display_name: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2 text-sm focus:border-[#9f5236] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    {isManualUpi
                      ? "Merchant UPI ID (shown to customers)"
                      : "API Key / Merchant ID / App ID"}
                  </label>
                  <input
                    value={draft.api_key}
                    onChange={(e) =>
                      updateDraft(gw.gateway_code, { api_key: e.target.value })
                    }
                    placeholder={
                      isManualUpi ? "yourstore@okhdfcbank" : "rzp_live_xxxxxxxx"
                    }
                    className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2 text-sm font-mono focus:border-[#9f5236] focus:outline-none"
                  />
                </div>

                {!isManualUpi && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-semibold">
                        Secret Key / Salt Key
                      </label>
                      {gw.has_secret_key && (
                        <span className="font-mono text-[10px] text-[#1e6b52]">
                          Saved: {gw.secret_key_masked}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={visible ? "text" : "password"}
                        value={draft.secret_key}
                        onChange={(e) =>
                          updateDraft(gw.gateway_code, {
                            secret_key: e.target.value,
                          })
                        }
                        placeholder={
                          gw.has_secret_key
                            ? "Leave blank to keep existing secret"
                            : "Enter secret key"
                        }
                        className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2 pr-10 text-sm font-mono focus:border-[#9f5236] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowSecret((prev) => ({
                            ...prev,
                            [gw.gateway_code]: !visible,
                          }))
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e6a63] hover:text-[#1a1917]"
                        aria-label="Toggle secret visibility"
                      >
                        {visible ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-auto flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={savingCode === gw.gateway_code}
                    onClick={() => handleSave(gw)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1a1917] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#9f5236] disabled:opacity-60"
                  >
                    {savingCode === gw.gateway_code ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save Configuration
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
