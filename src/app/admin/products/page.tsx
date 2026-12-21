"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Film,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import type { MediaItem, Product } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { AccessDenied } from "@/components/admin/AccessDenied";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { MediaUploader } from "@/components/ui/MediaUploader";
import {
  formatINR,
  hasPermission,
  normalizeMediaList,
  optimizeMediaUrl,
  slugify,
} from "@/lib/utils";

const CATEGORIES = [
  "Trending Finds",
  "Bags & Clutches",
  "Jewellery",
  "Hair Accessories",
  "Beauty Tools",
  "Organisers",
  "Everyday Essentials",
];

export default function AdminProductsPage() {
  const { profile } = useAuth();
  const allowed = hasPermission(profile, "can_manage_products");

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Ethnic Wear");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [comparePrice, setComparePrice] = useState("");
  const [stock, setStock] = useState("10");
  const [mediaUrls, setMediaUrls] = useState<MediaItem[]>([]);
  const [isLive, setIsLive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed loading products.");
      setProducts(data.products ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  if (profile && !allowed) {
    return (
      <AccessDenied
        title="Products Access Restricted"
        message="You need the 'Manage Products' permission to create or edit products."
      />
    );
  }

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setSlug("");
    setCategory("Bags & Clutches");
    setDescription("");
    setPrice("");
    setComparePrice("");
    setStock("10");
    setMediaUrls([]);
    setIsLive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setTitle(p.title);
    setSlug(p.slug);
    setCategory(p.category || "Apparel");
    setDescription(p.description || "");
    setPrice(String(p.price));
    setComparePrice(p.compare_price ? String(p.compare_price) : "");
    setStock(String(p.stock));
    setMediaUrls(normalizeMediaList(p.media_urls));
    setIsLive(Boolean(p.is_live));
    setFormError(null);
    setModalOpen(true);
  };

  const handleToggleLive = async (p: Product, nextLive: boolean) => {
    setTogglingId(p.id);
    setProducts((prev) =>
      prev.map((item) => (item.id === p.id ? { ...item, is_live: nextLive } : item))
    );
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_live: nextLive }),
      });
      if (!res.ok) throw new Error("Failed to update status.");
    } catch {
      // Revert on failure
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, is_live: !nextLive } : item
        )
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    const payload = {
      title: title.trim(),
      slug: slugify(slug || title),
      category,
      description: description.trim(),
      price: Number(price),
      compare_price: comparePrice.trim() ? Number(comparePrice) : null,
      stock: Number(stock),
      media_urls: mediaUrls,
      is_live: isLive,
    };

    try {
      const url = editing
        ? `/api/admin/products/${editing.id}`
        : "/api/admin/products";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save product.");

      if (editing) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editing.id ? data.product : p))
        );
      } else {
        setProducts((prev) => [data.product, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.title}" permanently?`)) return;
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed.");
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const filtered = products.filter((p) =>
    search.trim()
      ? p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase())
      : true
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
            Catalog Management
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
            Products
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1a1917] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#9f5236]"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-[#e6e0d6] bg-white">
        <div className="flex items-center justify-between border-b border-[#f1ece4] px-5 py-4">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c9589]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-full border border-[#e0d9cd] bg-[#faf8f5] py-2 pl-10 pr-4 text-xs focus:border-[#9f5236] focus:outline-none"
            />
          </div>
          <span className="hidden text-xs text-[#6e6a63] sm:inline">
            {filtered.length} product{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#6e6a63]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading products...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-[#6e6a63]">
            No products yet. Click &ldquo;Add Product&rdquo; to upload photos &amp; videos to ImageKit.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf8f5] uppercase tracking-wider text-[#6e6a63]">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Media</th>
                  <th className="px-5 py-3">Live / Draft</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1ece4]">
                {filtered.map((p) => {
                  const media = normalizeMediaList(p.media_urls);
                  const cover = media.find((m) => m.type === "image")?.url;
                  const videoCount = media.filter((m) => m.type === "video").length;
                  return (
                    <tr key={p.id} className="hover:bg-[#faf8f5]/50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#f1ece4]">
                            {cover ? (
                              <img
                                src={optimizeMediaUrl(cover, { width: 120 })}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div>
                            <p className="font-semibold text-[#1a1917]">{p.title}</p>
                            <p className="text-[11px] text-[#8d877c]">{p.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#1a1917]">
                          {formatINR(Number(p.price))}
                        </p>
                        {p.compare_price && (
                          <p className="text-[11px] text-[#9c9589] line-through">
                            {formatINR(Number(p.compare_price))}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            p.stock > 5
                              ? "font-semibold text-[#1e6b52]"
                              : p.stock > 0
                                ? "font-semibold text-amber-700"
                                : "font-semibold text-red-600"
                          }
                        >
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-[#6e6a63]">
                        <span className="inline-flex items-center gap-1">
                          {media.length} file{media.length === 1 ? "" : "s"}
                          {videoCount > 0 && (
                            <Film className="h-3.5 w-3.5 text-[#9f5236]" />
                          )}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <ToggleSwitch
                            size="sm"
                            checked={Boolean(p.is_live)}
                            disabled={togglingId === p.id}
                            onChange={(next) => handleToggleLive(p, next)}
                            label={`Toggle live status for ${p.title}`}
                          />
                          <span
                            className={
                              p.is_live
                                ? "text-[11px] font-semibold text-[#1e6b52]"
                                : "text-[11px] font-medium text-[#8d877c]"
                            }
                          >
                            {p.is_live ? "Live" : "Draft"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {p.is_live && (
                            <Link
                              href={`/product/${p.slug}`}
                              target="_blank"
                              className="rounded-lg p-2 text-[#6e6a63] hover:bg-[#f1ece4] hover:text-[#1a1917]"
                              title="View on storefront"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="rounded-lg p-2 text-[#6e6a63] hover:bg-[#f1ece4] hover:text-[#1a1917]"
                            title="Edit product"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="rounded-lg p-2 text-[#6e6a63] hover:bg-red-50 hover:text-red-600"
                            title="Delete product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#e6e0d6] bg-white p-6 sm:p-7 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#f1ece4] pb-4">
              <h2 className="font-display text-3xl font-semibold text-[#1a1917]">
                {editing ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-2 text-[#6e6a63] hover:bg-[#f1ece4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">
                  Product Title *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!editing) setSlug(slugify(e.target.value));
                  }}
                  placeholder="Handloom Mulmul Kurta Set"
                  className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Slug</label>
                <input
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                  placeholder="handloom-mulmul-kurta-set"
                  className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm font-mono focus:border-[#9f5236] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Selling Price (₹) *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="2499"
                  className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Compare-at MRP (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                  placeholder="3499"
                  className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Stock Quantity *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#e6e0d6] bg-[#faf8f5] px-4 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-[#1a1917]">
                    Publish Status
                  </p>
                  <p className="text-[11px] text-[#6e6a63]">
                    {isLive ? "Live on storefront" : "Saved as Draft"}
                  </p>
                </div>
                <ToggleSwitch checked={isLive} onChange={setIsLive} />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Fabric details, fit, wash care, artisan story..."
                  className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                />
              </div>
            </div>

            <MediaUploader
              value={mediaUrls}
              onChange={setMediaUrls}
              folder="/glowmint/products"
              maxFiles={10}
              label="Product Photos & Videos (ImageKit)"
              helperText="Upload multiple high-resolution product photos & MP4/WebM videos. First image is the cover."
            />

            <div className="flex justify-end gap-3 border-t border-[#f1ece4] pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full px-5 py-2.5 text-xs font-semibold text-[#6e6a63] hover:bg-[#f1ece4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-[#1a1917] px-7 py-2.5 text-xs font-semibold text-white hover:bg-[#9f5236] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
