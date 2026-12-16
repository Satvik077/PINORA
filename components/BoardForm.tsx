"use client";

import { useId, useState, type FormEvent } from "react";

type BoardFormProps = {
  initialName?: string;
  initialDescription?: string;
  submitLabel: string;
  resetAfterSubmit?: boolean;
  onSubmit: (name: string, description: string) => void | Promise<unknown>;
  onCancel?: () => void;
};

export function BoardForm({
  initialName = "",
  initialDescription = "",
  submitLabel,
  resetAfterSubmit = false,
  onSubmit,
  onCancel,
}: BoardFormProps) {
  const formId = useId();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Enter a name for your board.");
      return;
    }

    if (trimmedName.length > 60) {
      setError("Board names must be 60 characters or fewer.");
      return;
    }

    const trimmedDescription = description.trim();
    if (trimmedDescription.length > 180) {
      setError("Descriptions must be 180 characters or fewer.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      await onSubmit(trimmedName, trimmedDescription);

      if (resetAfterSubmit) {
        setName("");
        setDescription("");
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to save this board. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label
          className="mb-1.5 block text-sm font-semibold text-muted"
          htmlFor={`${formId}-name`}
        >
          Board name
        </label>
        <input
          autoComplete="off"
          className="h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
          id={`${formId}-name`}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Weekend inspiration"
          required
          value={name}
        />
      </div>

      <div>
        <label
          className="mb-1.5 block text-sm font-semibold text-muted"
          htmlFor={`${formId}-description`}
        >
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          className="min-h-20 w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-3 text-sm outline-none transition focus:border-[#df3f33] focus:ring-2 focus:ring-[#df3f33]/15"
          id={`${formId}-description`}
          maxLength={180}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What are you collecting?"
          value={description}
        />
      </div>

      {error && (
        <p className="text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          className="min-h-11 rounded-full bg-[#df3f33] px-5 text-sm font-bold text-white transition hover:bg-[#c93228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button
            className="min-h-11 rounded-full px-5 text-sm font-semibold text-muted transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#df3f33]"
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
