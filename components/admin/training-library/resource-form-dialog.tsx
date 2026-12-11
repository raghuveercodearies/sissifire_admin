"use client";

import {
    useState,
    type FormEvent,
} from "react";

import {
    X,
    UploadCloud,
    FileText,
    Image as ImageIcon,
    Video,
    Loader2,
    Info,
} from "lucide-react";

import toast from "react-hot-toast";

import {
    createTrainingResource,
    updateTrainingResource,
    type TrainingResource,
} from "@/lib/admin-training-library";

interface ResourceFormDialogProps {
    resource?: TrainingResource | null;
    onClose: () => void;
    onSuccess: () => void | Promise<void>;
}

const MAX_FILE_SIZE = 200 * 1024 * 1024;

const ALLOWED_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/quicktime",
    "video/webm",
];

const inputClass =
    "w-full rounded-xl border border-white/10 " +
    "bg-black/10 px-3 py-2.5 text-sm " +
    "text-foreground outline-none transition " +
    "placeholder:text-copy-muted focus:border-brand/50";

function formatFileSize(bytes: number) {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ResourceFormDialog({
    resource,
    onClose,
    onSuccess,
}: ResourceFormDialogProps) {
    const isEditing = Boolean(resource);

    const [title, setTitle] = useState(
        resource?.title ?? "",
    );

    const [description, setDescription] = useState(
        resource?.description ?? "",
    );

    const [price, setPrice] = useState(
        resource ? String(resource.price) : "",
    );

    const [file, setFile] = useState<File | null>(null);

    const [submitting, setSubmitting] = useState(false);

    const [dragging, setDragging] = useState(false);

    function handleFile(selectedFile?: File) {
        if (!selectedFile) return;

        if (!ALLOWED_TYPES.includes(selectedFile.type)) {
            toast.error("Unsupported file type");
            return;
        }

        if (selectedFile.size > MAX_FILE_SIZE) {
            toast.error("File size must not exceed 200 MB");
            return;
        }

        if (selectedFile.size === 0) {
            toast.error("The selected file is empty");
            return;
        }

        setFile(selectedFile);
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (submitting) return;

        if (!title.trim()) {
            toast.error("Resource title is required");
            return;
        }

        const amount = Number(price);

        if (
            !/^\d+(\.\d{1,2})?$/.test(price.trim()) ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            toast.error("Enter a valid price in GBP");
            return;
        }

        if (!isEditing && !file) {
            toast.error("Please select a training file");
            return;
        }

        try {
            setSubmitting(true);

            if (resource) {
                await updateTrainingResource(
                    resource.resource_id,
                    {
                        title: title.trim(),
                        description: description.trim(),
                        price: amount.toFixed(2),
                    },
                );

                toast.success(
                    "Training resource updated successfully",
                );
            } else {
                await createTrainingResource({
                    title: title.trim(),
                    description: description.trim(),
                    price: amount.toFixed(2),
                    file: file!,
                });

                toast.success(
                    "Training resource uploaded successfully",
                );
            }

            onClose();
            await onSuccess();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to save training resource",
            );
        } finally {
            setSubmitting(false);
        }
    }

    const FileIcon = file?.type.startsWith("image/")
        ? ImageIcon
        : file?.type.startsWith("video/")
            ? Video
            : FileText;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="resource-dialog-title"
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#100c17] shadow-2xl"
            >
                {/* Header */}
                <div className="flex items-start justify-between border-b border-white/[0.07] p-6">
                    <div>
                        <h2
                            id="resource-dialog-title"
                            className="font-title text-lg font-semibold text-foreground"
                        >
                            {isEditing
                                ? "Edit Training Resource"
                                : "Add Training Resource"}
                        </h2>

                        <p className="mt-1 text-xs text-copy-muted">
                            {isEditing
                                ? "Update resource information and pricing."
                                : "Upload premium learning material for users."}
                        </p>
                    </div>

                    <button
                        type="button"
                        disabled={submitting}
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="rounded-lg p-2 text-copy-muted transition hover:bg-white/[0.05] hover:text-foreground disabled:opacity-40"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5 p-6"
                >
                    {/* Title */}
                    <div className="space-y-2">
                        <label
                            htmlFor="resource-title"
                            className="text-sm font-medium text-copy-soft"
                        >
                            Resource title *
                        </label>

                        <input
                            id="resource-title"
                            value={title}
                            onChange={(event) =>
                                setTitle(event.target.value)
                            }
                            placeholder="e.g. Beginner Training Guide"
                            maxLength={200}
                            required
                            disabled={submitting}
                            className={inputClass}
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <label
                            htmlFor="resource-description"
                            className="text-sm font-medium text-copy-soft"
                        >
                            Description
                        </label>

                        <textarea
                            id="resource-description"
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            placeholder="Describe this training material..."
                            rows={4}
                            disabled={submitting}
                            className={`${inputClass} resize-none`}
                        />
                    </div>

                    {/* Price */}
                    <div className="space-y-2">
                        <label
                            htmlFor="resource-price"
                            className="text-sm font-medium text-copy-soft"
                        >
                            Price (GBP) *
                        </label>

                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-brand-soft">
                                £
                            </span>

                            <input
                                id="resource-price"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={price}
                                onChange={(event) =>
                                    setPrice(event.target.value)
                                }
                                placeholder="9.99"
                                required
                                disabled={submitting}
                                className={`${inputClass} pl-8`}
                            />
                        </div>

                        <p className="text-xs text-copy-muted">
                            Users will make a one-time payment
                            to unlock this resource.
                        </p>
                    </div>

                    {/* File Upload */}
                    {!isEditing && (
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-copy-soft">
                                Training file *
                            </p>

                            {!file ? (
                                <label
                                    onDragOver={(event) => {
                                        event.preventDefault();

                                        if (!submitting) {
                                            setDragging(true);
                                        }
                                    }}
                                    onDragLeave={() =>
                                        setDragging(false)
                                    }
                                    onDrop={(event) => {
                                        event.preventDefault();
                                        setDragging(false);

                                        if (!submitting) {
                                            handleFile(
                                                event.dataTransfer.files[0],
                                            );
                                        }
                                    }}
                                    className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-8 text-center transition ${dragging
                                            ? "border-brand bg-brand/10"
                                            : "border-white/15 bg-white/[0.02] hover:border-brand/40 hover:bg-brand/[0.04]"
                                        }`}
                                >
                                    <UploadCloud className="size-9 text-brand-soft" />

                                    <p className="mt-3 text-sm font-medium text-foreground">
                                        Click to upload or drag and drop
                                    </p>

                                    <p className="mt-2 text-xs text-copy-muted">
                                        PDF, JPG, PNG, WEBP, MP4,
                                        MOV, WEBM
                                    </p>

                                    <p className="mt-1 text-xs text-copy-muted">
                                        Maximum file size: 200 MB
                                    </p>

                                    <input
                                        type="file"
                                        accept={ALLOWED_TYPES.join(",")}
                                        disabled={submitting}
                                        onChange={(event) =>
                                            handleFile(
                                                event.target.files?.[0],
                                            )
                                        }
                                        className="sr-only"
                                    />
                                </label>
                            ) : (
                                <div className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand/[0.05] p-4">
                                    <div className="rounded-xl bg-brand/10 p-3">
                                        <FileIcon className="size-5 text-brand-soft" />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-foreground">
                                            {file.name}
                                        </p>

                                        <p className="mt-1 text-xs text-copy-muted">
                                            {formatFileSize(file.size)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={() => setFile(null)}
                                        aria-label="Remove selected file"
                                        className="rounded-lg p-2 text-copy-muted hover:text-red-400"
                                    >
                                        <X className="size-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Existing file */}
                    {isEditing && resource && (
                        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-4">
                            <FileText className="size-5 text-brand-soft" />

                            <div className="min-w-0">
                                <p className="truncate text-sm text-foreground">
                                    {resource.filename}
                                </p>

                                <p className="mt-1 text-xs text-copy-muted">
                                    Existing file will remain unchanged.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Preview Information */}
                    {!isEditing && (
                        <div className="flex items-start gap-3 rounded-xl border border-brand/15 bg-brand/[0.05] p-4">
                            <Info className="mt-0.5 size-4 shrink-0 text-brand-soft" />

                            <div>
                                <p className="text-xs font-medium text-brand-soft">
                                    Automatic preview generation
                                </p>

                                <p className="mt-1 text-xs leading-relaxed text-copy-muted">
                                    A limited preview will be generated
                                    by the backend. Users must purchase
                                    the resource to unlock full access.
                                </p>
                            </div>
                        </div>
                    )}

                    {submitting && (
                        <div className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand/[0.05] p-4">
                            <Loader2 className="size-5 animate-spin text-brand-soft" />

                            <p className="text-xs text-copy-soft">
                                {isEditing
                                    ? "Saving changes..."
                                    : "Uploading file and generating preview. Please do not close this page."}
                            </p>
                        </div>
                    )}

                    {/* Footer */}
                    <div className="flex justify-end gap-3 border-t border-white/[0.07] pt-5">
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={onClose}
                            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-copy-soft transition hover:bg-white/[0.05] disabled:opacity-40"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {submitting && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            {submitting
                                ? "Please wait..."
                                : isEditing
                                    ? "Save Changes"
                                    : "Upload Resource"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}