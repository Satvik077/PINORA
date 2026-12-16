"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth, type AuthProfile } from "@/components/AuthProvider";
import { createClient } from "@/utils/supabase/client";

const MAX_AVATAR_SIZE = 10 * 1024 * 1024;
const AVATAR_FILE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};
const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,32}$/;

function getAvatarFileError(file: File) {
  if (!AVATAR_FILE_EXTENSIONS[file.type]) {
    return "Choose a JPEG, PNG, WebP, AVIF, or GIF image.";
  }

  if (file.size === 0) {
    return "This image file is empty.";
  }

  if (file.size > MAX_AVATAR_SIZE) {
    return "Images must be 10 MB or smaller.";
  }

  return null;
}

function getProfileSaveError(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  ) {
    return "That username is already in use. Choose another one.";
  }

  if (
    error instanceof Error &&
    /network|fetch failed/i.test(error.message)
  ) {
    return "Unable to reach the profile service. Check your connection and try again.";
  }

  return error instanceof Error
    ? error.message
    : "Unable to save your profile. Please try again.";
}

export function ProfileEditor({ profile }: { profile: AuthProfile }) {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarPreviewLoaded, setAvatarPreviewLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const avatarPreviewUrlRef = useRef<string | null>(null);
  const saveInProgressRef = useRef(false);

  useEffect(
    () => () => {
      if (avatarPreviewUrlRef.current) {
        URL.revokeObjectURL(avatarPreviewUrlRef.current);
      }
    },
    [],
  );

  function releaseAvatarPreview() {
    if (avatarPreviewUrlRef.current) {
      URL.revokeObjectURL(avatarPreviewUrlRef.current);
      avatarPreviewUrlRef.current = null;
    }
  }

  function handleAvatarChange(file: File | null) {
    setFieldError(null);
    setSaveError(null);
    setSuccessMessage(null);

    if (!file) {
      releaseAvatarPreview();
      setAvatarFile(null);
      setAvatarPreview(null);
      setAvatarPreviewLoaded(false);
      return;
    }

    const fileError = getAvatarFileError(file);
    if (fileError) {
      releaseAvatarPreview();
      setAvatarFile(null);
      setAvatarPreview(null);
      setAvatarPreviewLoaded(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = "";
      }
      setFieldError(fileError);
      return;
    }

    releaseAvatarPreview();
    const previewUrl = URL.createObjectURL(file);
    avatarPreviewUrlRef.current = previewUrl;
    setAvatarFile(file);
    setAvatarPreview(previewUrl);
    setAvatarPreviewLoaded(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveInProgressRef.current) {
      return;
    }

    const normalizedUsername = username.trim();
    const normalizedDisplayName = displayName.trim();
    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      setFieldError(
        "Username must be 3–32 characters and contain only letters, numbers, or underscores.",
      );
      return;
    }

    if (normalizedDisplayName.length > 80) {
      setFieldError("Display names must be 80 characters or fewer.");
      return;
    }

    if (avatarFile && !avatarPreviewLoaded) {
      setFieldError("Wait for the avatar preview to load before saving.");
      return;
    }

    if (!user || user.id !== profile.id) {
      setSaveError("Your sign-in changed. Reload this page and try again.");
      return;
    }

    setFieldError(null);
    setSaveError(null);
    setSuccessMessage(null);
    saveInProgressRef.current = true;
    setIsSaving(true);
    let uploadedAvatarPath: string | null = null;
    let supabase: ReturnType<typeof createClient> | null = null;

    try {
      supabase = createClient();
      let nextAvatarUrl = avatarUrl;

      if (avatarFile) {
        const extension = AVATAR_FILE_EXTENSIONS[avatarFile.type];
        const storagePath = `${user.id}/avatars/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("pinora-images")
          .upload(storagePath, avatarFile, {
            cacheControl: "3600",
            contentType: avatarFile.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error("Avatar upload failed. Please try again.");
        }

        uploadedAvatarPath = storagePath;
        nextAvatarUrl = supabase.storage
          .from("pinora-images")
          .getPublicUrl(storagePath).data.publicUrl;
      }

      const { data, error } = await supabase
        .from("profiles")
        .update({
          username: normalizedUsername,
          display_name: normalizedDisplayName || null,
          avatar_url: nextAvatarUrl,
        })
        .eq("id", user.id)
        .select("id, username, display_name, avatar_url")
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error(
          "Your profile record is missing and could not be updated. Please contact support.",
        );
      }

      uploadedAvatarPath = null;
      setUsername(data.username);
      setDisplayName(data.display_name ?? "");
      setAvatarUrl(data.avatar_url);
      setAvatarFile(null);
      releaseAvatarPreview();
      setAvatarPreview(null);
      setAvatarPreviewLoaded(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = "";
      }
      setSuccessMessage("Your profile has been saved.");
      refreshProfile();
      router.refresh();
    } catch (caughtError) {
      let message = getProfileSaveError(caughtError);

      if (uploadedAvatarPath && supabase) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("pinora-images")
            .remove([uploadedAvatarPath]);
          if (cleanupError) {
            throw cleanupError;
          }
        } catch (cleanupError) {
          console.error("Unable to clean up an unreferenced profile avatar.", cleanupError);
          message =
            "The profile could not be saved, and the uploaded avatar could not be removed. Please contact support before retrying.";
        }
      }

      console.error("Unable to save the profile.", caughtError);
      setSaveError(message);
    } finally {
      saveInProgressRef.current = false;
      setIsSaving(false);
    }
  }

  const displayedAvatar = avatarPreview ?? avatarUrl;
  const avatarInitial = (displayName.trim() || username).slice(0, 1).toUpperCase();

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div className="flex flex-col items-center gap-5 rounded-2xl bg-surface-soft p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-avatar-surface text-2xl font-bold uppercase text-accent-strong ring-4 ring-surface">
          {displayedAvatar ? (
            <Image
              alt="Profile avatar preview"
              className="object-cover"
              fill
              sizes="96px"
              src={displayedAvatar}
              unoptimized
              onLoad={() => {
                if (avatarPreview) {
                  setAvatarPreviewLoaded(true);
                }
              }}
              onError={() => {
                if (avatarPreview) {
                  setAvatarPreviewLoaded(false);
                  setFieldError(
                    "This avatar could not be previewed. Choose another image.",
                  );
                }
              }}
            />
          ) : (
            avatarInitial
          )}
        </div>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <label
            className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-muted transition hover:bg-surface-muted"
            htmlFor="profile-avatar"
          >
            {avatarFile ? "Choose a different image" : "Upload avatar"}
          </label>
          <input
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif,.jpg,.jpeg,.png,.webp,.avif,.gif"
            className="sr-only"
            disabled={isSaving}
            id="profile-avatar"
            onChange={(event) =>
              handleAvatarChange(event.currentTarget.files?.[0] ?? null)
            }
            ref={avatarInputRef}
            type="file"
          />
          <p className="mt-2 text-xs leading-5 text-muted">
            JPEG, PNG, WebP, AVIF, or GIF; maximum 10 MB. The avatar will be
            publicly viewable.
          </p>
          {avatarFile && (
            <p className="mt-1 break-all text-xs text-muted">
              Previewing {avatarFile.name} (
              {(avatarFile.size / (1024 * 1024)).toFixed(1)} MB)
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          className="mb-1.5 block text-sm font-semibold text-muted"
          htmlFor="profile-display-name"
        >
          Display name
        </label>
        <input
          autoComplete="name"
          className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
          disabled={isSaving}
          id="profile-display-name"
          maxLength={80}
          onChange={(event) => setDisplayName(event.target.value)}
          value={displayName}
        />
        <p className="mt-1.5 text-xs text-subtle">
          Optional; up to 80 characters.
        </p>
      </div>

      <div>
        <label
          className="mb-1.5 block text-sm font-semibold text-muted"
          htmlFor="profile-username"
        >
          Username
        </label>
        <div className="flex h-12 items-center rounded-xl border border-border bg-surface px-3.5 focus-within:border-[#df3f33] focus-within:ring-2 focus-within:ring-[#df3f33]/15">
          <span className="mr-1 text-sm text-subtle">@</span>
          <input
            autoComplete="username"
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
            disabled={isSaving}
            id="profile-username"
            maxLength={32}
            minLength={3}
            onChange={(event) => setUsername(event.target.value)}
            required
            value={username}
          />
        </div>
        <p className="mt-1.5 text-xs text-subtle">
          3–32 characters: letters, numbers, and underscores.
        </p>
      </div>

      {(fieldError || saveError) && (
        <p className="rounded-xl bg-danger-surface px-3.5 py-3 text-sm text-danger" role="alert">
          {fieldError ?? saveError}
        </p>
      )}
      {successMessage && (
        <p className="rounded-xl bg-success-surface px-3.5 py-3 text-sm text-success" role="status">
          {successMessage}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-border px-6 text-sm font-semibold text-muted transition hover:bg-surface-muted"
          href={`/profile/${encodeURIComponent(profile.username)}`}
        >
          View profile
        </Link>
        <button
          className="min-h-12 rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white transition hover:bg-[#c93228] disabled:cursor-not-allowed disabled:opacity-55"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? "Saving profile…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
