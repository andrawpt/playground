import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FileText, FileUp, X } from "lucide-react";

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

interface PdfDropzoneProps {
  id: string;
  label: string;
  flagLabel?: string;
  helperText: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  onError?: (message: string | null) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PdfDropzone({
  id,
  label,
  flagLabel,
  helperText,
  file,
  onFileChange,
  onError,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndSelect = (candidate: File | null) => {
    if (!candidate) return;
    const isPdf =
      candidate.type === "application/pdf" ||
      candidate.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      onError?.("Only PDF files (.pdf) are supported.");
      return;
    }
    if (candidate.size > MAX_PDF_BYTES) {
      onError?.("PDF file exceeds the 5 MB size limit.");
      return;
    }

    onError?.(null);
    onFileChange(candidate);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    validateAndSelect(selected);
    e.target.value = "";
  };

  const handleDragOver = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndSelect(dropped);
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="flex items-center gap-2 font-mono text-xs text-ink-subtle">
        <span className="text-[#b8502e] dark:text-[#e89572]" aria-hidden="true">$</span>
        {flagLabel ? (
          <>
            <span className="text-[#2c5aa0] dark:text-[#82b1ee]">{flagLabel}</span>
            <span className="text-ink-subtle">{label}</span>
          </>
        ) : (
          <span className="text-ink-muted">{label}</span>
        )}
      </label>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleInputChange}
        className="sr-only"
      />

      {file ? (
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-divider bg-canvas px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-4 w-4 shrink-0 text-[#2b7252] dark:text-[#7ac49a]" strokeWidth={1.75} aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-medium text-[#2b7252] dark:text-[#7ac49a]">
                {file.name}
              </p>
              <p className="font-mono text-xs tabular-nums text-ink-subtle">
                pdf · {formatFileSize(file.size)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-[6px] border border-divider bg-surface-muted px-2 py-1 font-mono text-xs text-ink-muted transition-colors hover:text-ink cursor-pointer"
            >
              replace
            </button>
            <button
              type="button"
              onClick={() => {
                onFileChange(null);
                onError?.(null);
              }}
              aria-label={`Remove ${file.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed px-4 py-4 text-center transition-colors ${
            isDragging
              ? "border-[#2b7252] bg-surface-muted/70 dark:border-[#7ac49a]"
              : "border-divider bg-canvas/70 hover:border-ink-subtle hover:bg-canvas"
          }`}
        >
          <FileUp className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-mono text-xs text-ink">
              drop .pdf here or <span className="text-[#2c5aa0] dark:text-[#82b1ee] underline underline-offset-3">browse</span>
            </p>
            <p className="font-mono text-xs text-ink-subtle">{helperText}</p>
          </div>
        </label>
      )}
    </div>
  );
}
