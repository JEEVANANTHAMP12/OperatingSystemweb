import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Loader2, Trash2, Upload } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AVATAR_MAX_SOURCE_BYTES,
  formatBytes,
} from "@/lib/avatar-upload";
import { getInitials } from "@/lib/auth-context";
import { AvatarCropper } from "@/src/components/profile/AvatarCropper";

export type PendingAvatarChange =
  | { kind: "none" }
  | { kind: "remove" }
  | { kind: "upload"; blob: Blob; previewUrl: string; mimeType: string };

type EditProfileSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  currentAvatarUrl: string | null;
  onNameChange: (value: string) => void;
  saving: boolean;
  error: string | null;
  onSaveProfile: (pendingAvatar: PendingAvatarChange) => Promise<void>;
};

export function EditProfileSheet({
  open,
  onOpenChange,
  name,
  currentAvatarUrl,
  onNameChange,
  saving,
  error,
  onSaveProfile,
}: EditProfileSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [pendingAvatar, setPendingAvatar] = useState<PendingAvatarChange>({
    kind: "none",
  });
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  // Clean up object URLs and reset transient crop state when the sheet closes.
  useEffect(() => {
    if (!open) {
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setPendingAvatar((prev) => {
        if (prev.kind === "upload") URL.revokeObjectURL(prev.previewUrl);
        return { kind: "none" };
      });
      setLocalError(null);
      setPreviewFailed(false);
    }
  }, [open]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setLocalError("Please choose a valid image file (PNG, JPG, or WebP).");
      return;
    }
    if (file.size > AVATAR_MAX_SOURCE_BYTES) {
      setLocalError("Image is too large. Please choose a file under 10 MB.");
      return;
    }

    setLocalError(null);
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  }

  function handleCropConfirm(result: {
    blob: Blob;
    previewUrl: string;
    mimeType: string;
  }) {
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPendingAvatar((prev) => {
      if (prev.kind === "upload") URL.revokeObjectURL(prev.previewUrl);
      return { kind: "upload", ...result };
    });
    setPreviewFailed(false);
    setLocalError(null);
  }

  function handleCropCancel() {
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }

  function handleRemoveAvatar() {
    setPendingAvatar((prev) => {
      if (prev.kind === "upload") URL.revokeObjectURL(prev.previewUrl);
      return { kind: "remove" };
    });
    setPreviewFailed(false);
    setLocalError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (sourceUrl) {
      setLocalError("Click 'Apply crop' or 'Cancel' before saving.");
      return;
    }
    await onSaveProfile(pendingAvatar);
  }

  const displayedAvatarUrl =
    pendingAvatar.kind === "upload"
      ? pendingAvatar.previewUrl
      : pendingAvatar.kind === "remove"
        ? null
        : currentAvatarUrl;

  const hasAvatar = Boolean(displayedAvatarUrl) && !previewFailed;
  const visibleError = localError ?? error;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto font-['Nunito',system-ui,sans-serif] sm:max-w-md"
      >
        <SheetHeader className="border-b border-border/70 px-6 pb-4 pt-6">
          <SheetTitle className="font-['Nunito',system-ui,sans-serif] text-[20px] font-extrabold">
            Edit profile
          </SheetTitle>
          <SheetDescription className="text-[13px] font-semibold">
            Upload a photo and crop it cleanly — automatically compressed to tiny WebP.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col gap-5 p-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            onChange={handleFileChange}
            className="hidden"
          />

          {sourceUrl ? (
            <AvatarCropper
              imageSrc={sourceUrl}
              onConfirm={handleCropConfirm}
              onCancel={handleCropCancel}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-[20px] border-2 border-[#e5e7eb] bg-[#f6f7f9] p-5 dark:border-border dark:bg-secondary/40">
              <div className="grid size-24 place-items-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-[#58cc02] to-[#3c8c02] text-[28px] font-extrabold text-white shadow-sm dark:border-card">
                {hasAvatar ? (
                  <img
                    src={displayedAvatarUrl!}
                    alt="Avatar preview"
                    onError={() => setPreviewFailed(true)}
                    className="size-full object-cover"
                  />
                ) : (
                  getInitials(name || "OS")
                )}
              </div>

              {pendingAvatar.kind === "upload" ? (
                <span className="rounded-full bg-[#eefbe3] px-3 py-1 text-[11px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300">
                  Ready to upload ·{" "}
                  {pendingAvatar.mimeType === "image/webp" ? "WebP" : "JPEG"} ·{" "}
                  {formatBytes(pendingAvatar.blob.size)}
                </span>
              ) : (
                <p className="text-[12px] font-semibold text-muted-foreground">
                  Auto-cropped to 256×256 WebP for crisp quality &amp; fast loading.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border-2 border-[#e5e7eb] bg-white px-4 text-[13px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] dark:border-border dark:bg-card dark:text-foreground"
                >
                  <Upload className="size-4 text-[#58cc02]" />
                  {hasAvatar ? "Change photo" : "Upload photo"}
                </button>

                {hasAvatar ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleRemoveAvatar}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border-2 border-[#fecdca] bg-[#fef3f2] px-3 text-[13px] font-extrabold text-[#b42318] transition-colors hover:bg-[#fee4e2]"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="sheet-full-name" className="text-[13px] font-extrabold">
              Full name
            </Label>
            <Input
              id="sheet-full-name"
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder="Your name"
              maxLength={120}
              disabled={saving}
              className="h-11 rounded-[12px] border-2 text-[14px] font-semibold"
            />
          </div>

          {visibleError ? (
            <div
              role="alert"
              className="rounded-[12px] border-2 border-[#fecdca] bg-[#fef3f2] px-3.5 py-2.5 text-[12px] font-bold text-[#b42318]"
            >
              {visibleError}
            </div>
          ) : null}

          <div className="mt-auto flex gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving || Boolean(sourceUrl)}
              className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[14px] font-extrabold text-[#173a00] transition-all hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save changes"
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="inline-flex h-12 cursor-pointer items-center justify-center rounded-[14px] border-2 border-[#e5e7eb] bg-white px-4 text-[14px] font-extrabold text-[#1f2430] transition-colors hover:bg-[#f6f7f9] dark:border-border dark:bg-secondary dark:text-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
