"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  Film,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { MediaItem } from "@/types/database";
import { cn, optimizeMediaUrl } from "@/lib/utils";

interface MediaUploaderProps {
  value: MediaItem[];
  onChange: (next: MediaItem[]) => void;
  folder?: string;
  maxFiles?: number;
  label?: string;
  helperText?: string;
  compact?: boolean;
}

interface UploadProgress {
  id: string;
  name: string;
  progress: number;
}

export function MediaUploader({
  value,
  onChange,
  folder = "/glowmint",
  maxFiles = 10,
  label = "Photos & Videos",
  helperText = "Upload JPG, PNG, WebP images or MP4/WebM videos directly to ImageKit.",
  compact = false,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const uploadSingleFile = async (file: File): Promise<MediaItem> => {
    const authRes = await fetch("/api/imagekit-auth", { cache: "no-store" });
    const authData = await authRes.json();

    if (!authRes.ok) {
      throw new Error(authData.error || "Unable to authorize ImageKit upload.");
    }

    const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setUploads((prev) => [
      ...prev,
      { id: uploadId, name: file.name, progress: 0 },
    ]);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileName", file.name.replace(/\s+/g, "-"));
    formData.append("publicKey", authData.publicKey);
    formData.append("signature", authData.signature);
    formData.append("expire", String(authData.expire));
    formData.append("token", authData.token);
    formData.append("folder", folder);
    formData.append("useUniqueFileName", "true");

    try {
      const uploaded = await new Promise<{
        url: string;
        fileId?: string;
        name?: string;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload");

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            const pct = Math.round((evt.loaded / evt.total) * 100);
            setUploads((prev) =>
              prev.map((u) => (u.id === uploadId ? { ...u, progress: pct } : u))
            );
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error("Invalid response from ImageKit."));
            }
          } else {
            try {
              const errJson = JSON.parse(xhr.responseText);
              reject(new Error(errJson.message || "ImageKit upload failed."));
            } catch {
              reject(new Error(`ImageKit upload failed (${xhr.status}).`));
            }
          }
        };

        xhr.onerror = () =>
          reject(new Error("Network error during ImageKit upload."));

        xhr.send(formData);
      });

      const isVideo = file.type.startsWith("video/");
      return {
        url: uploaded.url,
        type: isVideo ? "video" : "image",
        name: uploaded.name || file.name,
        fileId: uploaded.fileId,
      };
    } finally {
      setUploads((prev) => prev.filter((u) => u.id !== uploadId));
    }
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const remaining = maxFiles - value.length;
    if (remaining <= 0) {
      setError(`You can upload at most ${maxFiles} files.`);
      return;
    }

    const files = Array.from(fileList).slice(0, remaining);
    const validFiles = files.filter((file) => {
      const okType =
        file.type.startsWith("image/") || file.type.startsWith("video/");
      const maxSize = file.type.startsWith("video/")
        ? 50 * 1024 * 1024
        : 10 * 1024 * 1024;
      if (!okType) {
        setError(`Unsupported file type: ${file.name}`);
        return false;
      }
      if (file.size > maxSize) {
        setError(
          `${file.name} exceeds limit (${
            file.type.startsWith("video/") ? "50MB video" : "10MB image"
          }).`
        );
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const added: MediaItem[] = [];
    for (const file of validFiles) {
      try {
        const item = await uploadSingleFile(file);
        added.push(item);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    }

    if (added.length > 0) {
      onChange([...value, ...added]);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const removeAt = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-[#1a1917]">{label}</label>
          <span className="text-xs text-[#6e6a63]">
            {value.length} / {maxFiles}
          </span>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition",
          compact ? "px-4 py-5" : "px-6 py-8",
          isDragging
            ? "border-[#9f5236] bg-[#9f5236]/5"
            : "border-[#dcd5c9] bg-[#faf8f5] hover:border-[#9f5236]/60 hover:bg-[#f6f2eb]"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#9f5236] shadow-sm transition group-hover:scale-105">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="text-center text-sm font-medium text-[#1a1917]">
          Click to upload or drag &amp; drop
        </p>
        <p className="mt-1 text-center text-xs text-[#6e6a63]">{helperText}</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((u) => (
            <div
              key={u.id}
              className="rounded-xl border border-[#e6e0d6] bg-white px-3.5 py-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 truncate font-medium text-[#1a1917]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9f5236]" />
                  {u.name}
                </span>
                <span className="text-[#6e6a63]">{u.progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#efeae1]">
                <div
                  className="h-full rounded-full bg-[#9f5236] transition-all duration-150"
                  style={{ width: `${u.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {value.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              className="group relative aspect-square overflow-hidden rounded-xl border border-[#e6e0d6] bg-[#f1ece4]"
            >
              {item.type === "video" ? (
                <>
                  <video
                    src={item.url}
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    <Film className="h-3 w-3" /> Video
                  </div>
                </>
              ) : (
                <img
                  src={optimizeMediaUrl(item.url, { width: 320 })}
                  alt={item.name || "Uploaded media"}
                  className="h-full w-full object-cover"
                />
              )}

              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition hover:bg-red-600 group-hover:opacity-100"
                aria-label="Remove media"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>

              {idx === 0 && (
                <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Cover
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
