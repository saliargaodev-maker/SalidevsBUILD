import { ChangeEvent, useRef, useState } from 'react';
import { ExternalLink, ImagePlus, Loader2 } from 'lucide-react';
import { MediaFolder, uploadImageToStorage } from '../../lib/mediaUpload';
import { SmartImage } from '../ui/SmartImage';

interface ImageUploadFieldProps {
  folder: MediaFolder;
  value: string;
  onChange: (url: string) => void;
  onUploadComplete?: (url: string) => void | Promise<void>;
  label?: string;
  previewAlt?: string;
  compact?: boolean;
}

const STORAGE_CONSOLE_URL =
  'https://console.firebase.google.com/project/gen-lang-client-0539714666/storage';

export function ImageUploadField({
  folder,
  value,
  onChange,
  onUploadComplete,
  label = 'Picture',
  previewAlt = 'Uploaded preview',
  compact = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setProgress(0);
    setError(null);
    try {
      const url = await uploadImageToStorage(file, folder, setProgress);
      onChange(url);
      if (onUploadComplete) {
        await onUploadComplete(url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {!compact && (
        <label className="block text-xs font-semibold text-[#14191F]">{label}</label>
      )}

      <div className="flex items-start gap-3">
        <div
          className={`${
            compact ? 'w-16 h-12' : 'w-24 h-18'
          } shrink-0 border border-[#DDD5C7] bg-[#F5F2EC] overflow-hidden`}
        >
          <SmartImage
            src={value}
            alt={previewAlt}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => void handleFileChange(e)}
            className="sr-only"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{uploading ? `Uploading ${progress}%` : 'Upload Picture'}</span>
          </button>

          {!compact && (
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              maxLength={500}
              placeholder="Or paste an image URL"
              className="w-full px-3 py-1.5 border border-[#DDD5C7] text-xs focus:outline-none focus:border-[#0E5A7A]"
            />
          )}
        </div>
      </div>

      {uploading && (
        <div className="w-full h-1.5 bg-[#E9E3D7] overflow-hidden">
          <div
            className="h-full bg-[#0E5A7A] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-3 py-2 bg-red-50 border border-red-200 text-xs text-red-900 space-y-1"
        >
          <p>{error}</p>
          <a
            href={STORAGE_CONSOLE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold underline hover:text-red-700"
          >
            <span>Open Firebase Storage Console</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}

interface ItemPhotoButtonProps {
  folder: MediaFolder;
  onUploaded: (url: string) => Promise<void>;
  label?: string;
}

export function ItemPhotoButton({
  folder,
  onUploaded,
  label = 'Upload Photo',
}: ItemPhotoButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setProgress(0);
    setError(null);
    try {
      const url = await uploadImageToStorage(file, folder, setProgress);
      await onUploaded(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => void handleFileChange(e)}
        className="sr-only"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#DDD5C7] hover:border-[#0E5A7A] hover:text-[#0E5A7A] bg-white text-[#14191F] text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>{busy ? `${progress}%` : label}</span>
      </button>
      {error && (
        <p role="alert" className="text-[11px] text-red-800 max-w-xs leading-snug">
          {error}
        </p>
      )}
    </div>
  );
}

