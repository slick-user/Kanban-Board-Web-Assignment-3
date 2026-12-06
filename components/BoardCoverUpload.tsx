"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import Button from "@/components/Button";

export default function BoardCoverUpload({ boardId }: { boardId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    setOk(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setPending(true);
    try {
      const fd = new FormData();
      fd.set("boardId", boardId);
      fd.set("file", file);
      const res = await fetch("/api/uploads/board-cover", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setError(data.error || "Upload failed.");
        return;
      }
      setOk("Cover image updated.");
      router.refresh();
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Board cover image</p>
          <p className="text-xs text-muted">JPG, PNG or WebP. Max 5 MB. Stored securely via Cloudinary.</p>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <Button type="button" variant="secondary" disabled={pending} onClick={() => inputRef.current?.click()}>
            {pending ? "Uploading…" : "Upload cover"}
          </Button>
        </div>
      </div>
      {ok && <p className="text-xs text-emerald-700">{ok}</p>}
      {error && <p className="text-xs text-rose-700" role="alert">{error}</p>}
    </div>
  );
}
