"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { usePinoraState } from "@/components/PinoraStateProvider";
import { useAuth } from "@/components/AuthProvider";
import { PIN_CATEGORIES } from "@/lib/categories";
import type { Pin } from "@/types/pin";
import { createClient } from "@/utils/supabase/client";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const IMAGE_FILE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

type PreviewState = {
  src: string;
  status: "idle" | "invalid" | "loading" | "loaded" | "error";
  ratio: number;
};

type FormErrors = {
  image?: string;
  title?: string;
  description?: string;
  category?: string;
  creator?: string;
  publish?: string;
};

function getImageUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function getImageFileError(file: File) {
  if (!IMAGE_FILE_EXTENSIONS[file.type]) {
    return "Choose a JPEG, PNG, WebP, AVIF, or GIF image.";
  }

  if (file.size === 0) {
    return "This image file is empty.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "Images must be 10 MB or smaller.";
  }

  return null;
}

export function CreatePinForm() {
  const fieldId = useId();
  const { createPin } = usePinoraState();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [imageUrl, setImageUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewState>({
    src: "",
    status: "idle",
    ratio: 0.8,
  });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(PIN_CATEGORIES[0]);
  const [creator, setCreator] = useState("You");
  const [errors, setErrors] = useState<FormErrors>({});
  const [publishedPin, setPublishedPin] = useState<Pin | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStage, setSubmissionStage] = useState<
    "uploading" | "publishing" | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const submissionInProgressRef = useRef(false);

  useEffect(
    () => () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    },
    [],
  );

  function releaseFilePreview() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  function handleImageUrlChange(value: string) {
    releaseFilePreview();
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setImageUrl(value);
    setErrors((current) => ({ ...current, image: undefined }));

    const normalizedUrl = getImageUrl(value);
    setPreview({
      src: normalizedUrl ?? "",
      status: normalizedUrl ? "loading" : value.trim() ? "invalid" : "idle",
      ratio: 0.8,
    });
  }

  function handleFileChange(file: File | null) {
    setErrors((current) => ({ ...current, image: undefined }));

    if (!file) {
      releaseFilePreview();
      setSelectedFile(null);
      setPreview({ src: "", status: "idle", ratio: 0.8 });
      return;
    }

    const fileError = getImageFileError(file);
    if (fileError) {
      setSelectedFile(null);
      if (!imageUrl.trim()) {
        releaseFilePreview();
        setPreview({ src: "", status: "idle", ratio: 0.8 });
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setErrors((current) => ({ ...current, image: fileError }));
      return;
    }

    releaseFilePreview();
    setImageUrl("");
    setSelectedFile(file);
    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;
    setPreview({ src: previewUrl, status: "loading", ratio: 0.8 });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInProgressRef.current) {
      return;
    }

    const nextErrors: FormErrors = {};
    const normalizedImageUrl = selectedFile ? null : getImageUrl(imageUrl);
    const normalizedTitle = title.trim();
    const normalizedCreator = creator.trim();
    const normalizedDescription = description.trim();

    if (selectedFile) {
      const fileError = getImageFileError(selectedFile);
      if (fileError) {
        nextErrors.image = fileError;
      } else if (
        preview.src !== objectUrlRef.current ||
        preview.status === "loading"
      ) {
        nextErrors.image = "Wait for the image preview to finish loading.";
      } else if (preview.status !== "loaded") {
        nextErrors.image = "This image could not be previewed. Choose another file.";
      }
    } else if (!imageUrl.trim()) {
      nextErrors.image = "Add an image URL or choose an image file to continue.";
    } else if (!normalizedImageUrl) {
      nextErrors.image = "Enter a valid HTTPS image URL.";
    } else if (normalizedImageUrl.length > 2048) {
      nextErrors.image = "Image URLs must be 2048 characters or fewer.";
    } else if (preview.src !== normalizedImageUrl || preview.status === "loading") {
      nextErrors.image = "Wait for the image preview to finish loading.";
    } else if (preview.status !== "loaded") {
      nextErrors.image = "This URL did not load as an image. Check it and try again.";
    }

    if (!normalizedTitle) {
      nextErrors.title = "Enter a title for your pin.";
    } else if (normalizedTitle.length > 100) {
      nextErrors.title = "Titles must be 100 characters or fewer.";
    }

    if (normalizedDescription.length > 500) {
      nextErrors.description = "Descriptions must be 500 characters or fewer.";
    }

    if (!PIN_CATEGORIES.some((pinCategory) => pinCategory === category)) {
      nextErrors.category = "Choose a category from the list.";
    }

    if (!normalizedCreator) {
      nextErrors.creator = "Enter a creator name.";
    } else if (normalizedCreator.length > 60) {
      nextErrors.creator = "Creator names must be 60 characters or fewer.";
    }

    if (
      Object.keys(nextErrors).length > 0 ||
      (!selectedFile && !normalizedImageUrl)
    ) {
      setErrors(nextErrors);
      return;
    }

    if (isAuthLoading) {
      setErrors({ publish: "Please wait while your sign-in status is checked." });
      return;
    }

    if (!user) {
      setErrors({ publish: "Sign in to publish a pin." });
      return;
    }

    submissionInProgressRef.current = true;
    setIsSubmitting(true);
    setSubmissionStage(selectedFile ? "uploading" : "publishing");
    let supabase: ReturnType<typeof createClient> | null = null;
    let uploadedStoragePath: string | null = null;
    try {
      supabase = createClient();
      let publishedImageUrl = normalizedImageUrl;

      if (selectedFile) {
        const extension = IMAGE_FILE_EXTENSIONS[selectedFile.type];
        const storagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("pinora-images")
          .upload(storagePath, selectedFile, {
            cacheControl: "3600",
            contentType: selectedFile.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error("Image upload failed. Please try again.");
        }

        uploadedStoragePath = storagePath;
        publishedImageUrl = supabase.storage
          .from("pinora-images")
          .getPublicUrl(storagePath).data.publicUrl;
        setSubmissionStage("publishing");
      }

      if (!publishedImageUrl) {
        throw new Error("Choose an image URL or file before publishing.");
      }

      const newPin = await createPin(
        {
          title: normalizedTitle,
          description: normalizedDescription,
          creator: normalizedCreator,
          category,
          image: publishedImageUrl,
          ratio: preview.ratio,
          unoptimized: true,
        },
        uploadedStoragePath,
      );

      uploadedStoragePath = null;
      setErrors({});
      setPublishedPin(newPin);
    } catch (caughtError) {
      let publishError =
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to publish this pin. Please try again.";

      if (uploadedStoragePath && supabase) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("pinora-images")
            .remove([uploadedStoragePath]);
          if (cleanupError) {
            throw cleanupError;
          }
        } catch (cleanupError) {
          console.error("Unable to clean up an unreferenced pin image.", cleanupError);
          publishError =
            "The pin could not be saved, and the uploaded image could not be removed. Please contact support before retrying.";
        }
      }

      console.error("Unable to publish the new pin.", caughtError);
      setErrors({
        publish: publishError,
      });
    } finally {
      submissionInProgressRef.current = false;
      setIsSubmitting(false);
      setSubmissionStage(null);
    }
  }

  function handleCreateAnother() {
    releaseFilePreview();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setImageUrl("");
    setSelectedFile(null);
    setPreview({ src: "", status: "idle", ratio: 0.8 });
    setTitle("");
    setDescription("");
    setCategory(PIN_CATEGORIES[0]);
    setCreator("You");
    setErrors({});
    setPublishedPin(null);
  }

  function updatePreview(
    src: string,
    status: PreviewState["status"],
    ratio = preview.ratio,
  ) {
    setPreview((current) =>
      current.src === src ? { ...current, status, ratio } : current,
    );
  }

  return (
    <form
      className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(280px,.95fr)]"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <div>
            <label
              className="mb-1.5 block text-sm font-semibold text-muted"
              htmlFor={`${fieldId}-image`}
            >
              Image URL <span className="font-normal text-subtle">(optional)</span>
            </label>
            <input
              aria-describedby={errors.image ? `${fieldId}-image-error` : `${fieldId}-image-help`}
              aria-invalid={Boolean(errors.image)}
              autoComplete="url"
              className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15 aria-[invalid=true]:border-[#c93228]"
              disabled={isSubmitting}
              id={`${fieldId}-image`}
              maxLength={2048}
              onChange={(event) => handleImageUrlChange(event.target.value)}
              placeholder="https://example.com/image.jpg"
              type="url"
              value={imageUrl}
            />
            <p className="mt-1.5 text-xs text-subtle" id={`${fieldId}-image-help`}>
              Use a direct HTTPS image URL, or choose a file below.
            </p>
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-semibold text-muted"
              htmlFor={`${fieldId}-file`}
            >
              Upload from your device
            </label>
            <input
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif,.jpg,.jpeg,.png,.webp,.avif,.gif"
              aria-describedby={
                errors.image ? `${fieldId}-image-error` : `${fieldId}-file-help`
              }
              aria-invalid={Boolean(errors.image)}
              className="block w-full min-w-0 rounded-xl border border-border bg-surface text-sm text-muted file:mr-3 file:border-0 file:bg-surface-muted file:px-3 file:py-3 file:text-sm file:font-semibold file:text-muted hover:file:bg-surface-muted sm:file:mr-4 sm:file:px-4"
              disabled={isSubmitting}
              id={`${fieldId}-file`}
              onChange={(event) =>
                handleFileChange(event.currentTarget.files?.[0] ?? null)
              }
              ref={fileInputRef}
              type="file"
            />
            <p className="mt-1.5 text-xs text-subtle" id={`${fieldId}-file-help`}>
              JPEG, PNG, WebP, AVIF, or GIF. Maximum size: 10 MB.
            </p>
            {selectedFile && (
              <p className="mt-1.5 break-all text-xs text-muted">
                Selected: {selectedFile.name} (
                {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)
              </p>
            )}
          </div>
          {errors.image && (
            <p
              className="text-sm text-accent-strong"
              id={`${fieldId}-image-error`}
              role="alert"
            >
              {errors.image}
            </p>
          )}
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-semibold text-muted"
            htmlFor={`${fieldId}-title`}
          >
            Pin title <span className="text-[#df3f33]">*</span>
          </label>
          <input
            aria-describedby={errors.title ? `${fieldId}-title-error` : undefined}
            aria-invalid={Boolean(errors.title)}
            className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15 aria-[invalid=true]:border-[#c93228]"
            disabled={isSubmitting}
            id={`${fieldId}-title`}
            maxLength={100}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Give your pin a title"
            required
            value={title}
          />
          <div className="mt-1.5 flex justify-between gap-3">
            {errors.title ? (
              <p className="text-sm text-accent-strong" id={`${fieldId}-title-error`} role="alert">
                {errors.title}
              </p>
            ) : (
              <span />
            )}
            <span className="shrink-0 text-xs text-subtle">{title.length}/100</span>
          </div>
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-semibold text-muted"
            htmlFor={`${fieldId}-description`}
          >
            Description <span className="font-normal text-subtle">(optional)</span>
          </label>
          <textarea
            aria-describedby={errors.description ? `${fieldId}-description-error` : undefined}
            aria-invalid={Boolean(errors.description)}
            className="min-h-28 w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-3 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15 aria-[invalid=true]:border-[#c93228]"
            disabled={isSubmitting}
            id={`${fieldId}-description`}
            maxLength={500}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add a few details about this idea"
            value={description}
          />
          <div className="mt-1.5 flex justify-between gap-3">
            {errors.description ? (
              <p className="text-sm text-accent-strong" id={`${fieldId}-description-error`} role="alert">
                {errors.description}
              </p>
            ) : (
              <span />
            )}
            <span className="shrink-0 text-xs text-subtle">{description.length}/500</span>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              className="mb-1.5 block text-sm font-semibold text-muted"
              htmlFor={`${fieldId}-category`}
            >
              Category <span className="text-[#df3f33]">*</span>
            </label>
            <select
              aria-describedby={errors.category ? `${fieldId}-category-error` : undefined}
              aria-invalid={Boolean(errors.category)}
              className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15 aria-[invalid=true]:border-[#c93228]"
              disabled={isSubmitting}
              id={`${fieldId}-category`}
              onChange={(event) => {
                setCategory(event.target.value);
                setErrors((current) => ({ ...current, category: undefined }));
              }}
              value={category}
            >
              {PIN_CATEGORIES.map((pinCategory) => (
                <option key={pinCategory} value={pinCategory}>
                  {pinCategory}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1.5 text-sm text-accent-strong" id={`${fieldId}-category-error`} role="alert">
                {errors.category}
              </p>
            )}
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-semibold text-muted"
              htmlFor={`${fieldId}-creator`}
            >
              Creator name <span className="text-[#df3f33]">*</span>
            </label>
            <input
              aria-describedby={errors.creator ? `${fieldId}-creator-error` : undefined}
              aria-invalid={Boolean(errors.creator)}
              className="h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15 aria-[invalid=true]:border-[#c93228]"
              disabled={isSubmitting}
              id={`${fieldId}-creator`}
              maxLength={60}
              onChange={(event) => setCreator(event.target.value)}
              required
              value={creator}
            />
            {errors.creator && (
              <p className="mt-1.5 text-sm text-accent-strong" id={`${fieldId}-creator-error`} role="alert">
                {errors.creator}
              </p>
            )}
            <p className="mt-1.5 text-xs text-subtle">
              Creator names are not stored by the current database schema.
            </p>
          </div>
        </div>

        {publishedPin && (
          <div
            className="rounded-2xl border border-success-border bg-success-surface p-4 text-sm text-success"
            role="status"
          >
            <p className="font-bold">Pin published successfully.</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link
                className="font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
                href={`/pin/${publishedPin.id}`}
              >
                Open your pin
              </Link>
              <button
                className="font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
                onClick={handleCreateAnother}
                type="button"
              >
                Create another pin
              </button>
            </div>
          </div>
        )}

        {errors.publish && (
          <p className="text-sm font-medium text-accent-strong" role="alert">
            {errors.publish}
            {!user && !isAuthLoading && (
              <>
                {" "}
                <Link
                  className="font-bold underline underline-offset-2"
                  href="/login?next=%2Fcreate"
                >
                  Sign in
                </Link>
              </>
            )}
          </p>
        )}

        {isSubmitting && (
          <div
            className="space-y-2 rounded-xl bg-surface-soft px-3.5 py-3 text-sm text-muted"
            role="status"
            aria-live="polite"
          >
            <p>
              {submissionStage === "uploading"
                ? "Uploading image…"
                : "Saving your pin…"}
            </p>
            <progress
              aria-label={
                submissionStage === "uploading"
                  ? "Uploading image"
                  : "Saving pin"
              }
              className="h-2 w-full accent-[#df3f33]"
            />
          </div>
        )}

        <button
          className="min-h-12 w-full rounded-full bg-[#df3f33] px-6 text-sm font-bold text-white shadow-[0_6px_18px_rgba(223,63,51,.18)] transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33] disabled:cursor-not-allowed disabled:opacity-55"
          disabled={Boolean(publishedPin) || isSubmitting || isAuthLoading}
          type="submit"
        >
          {isSubmitting
            ? submissionStage === "uploading"
              ? "Uploading image…"
              : "Publishing…"
            : "Publish Pin"}
        </button>
      </div>

      <aside
        aria-label="Live pin preview"
        className="self-start rounded-[22px] border border-border bg-surface-soft p-4 sm:p-5 lg:sticky lg:top-8"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold">Live preview</h2>
          <span className="text-xs text-subtle">
            {preview.status === "loaded"
              ? selectedFile
                ? "Ready to upload"
                : "Ready"
              : preview.status === "loading"
                ? "Loading image…"
                : preview.status === "error"
                  ? "Image could not load"
                  : "Add an image URL or choose a file"}
          </span>
        </div>
        <div
          className="relative mx-auto aspect-[4/5] max-h-[560px] overflow-hidden rounded-[16px] bg-surface-muted"
          style={{ aspectRatio: `${preview.ratio}` }}
        >
          {preview.status === "loading" && (
            <div className="absolute inset-0 grid place-items-center text-sm text-muted" role="status">
              Loading image…
            </div>
          )}
          {preview.src && preview.status !== "invalid" && (
            <Image
              alt={title.trim() ? `Preview of ${title.trim()}` : "Pin image preview"}
              className="object-cover"
              fill
              key={preview.src}
              onError={() => updatePreview(preview.src, "error")}
              onLoad={(event) => {
                const image = event.currentTarget;
                const ratio =
                  image.naturalWidth > 0 && image.naturalHeight > 0
                    ? Math.min(Math.max(image.naturalWidth / image.naturalHeight, 0.65), 1.25)
                    : 0.8;
                updatePreview(preview.src, "loaded", ratio);
              }}
              sizes="(max-width: 1024px) 100vw, 40vw"
              src={preview.src}
              unoptimized
            />
          )}
          {preview.status === "error" && (
            <div className="absolute inset-0 grid place-items-center bg-surface-muted/90 px-6 text-center text-sm text-muted">
              The image could not be loaded. Check the URL and try again.
            </div>
          )}
          {!preview.src && (
            <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-subtle">
              Choose a file or enter an image URL to preview it here.
            </div>
          )}
        </div>
        <div className="mt-3 min-w-0">
          <p className="truncate text-sm font-bold">{title.trim() || "Pin title"}</p>
          <p className="mt-1 truncate text-xs text-muted">{creator.trim() || "Creator"}</p>
        </div>
      </aside>
    </form>
  );
}
