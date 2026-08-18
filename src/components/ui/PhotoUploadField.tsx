'use client';

import { useCallback, useRef, useState } from 'react';
import { Camera, Loader2, X, MapPin, AlertTriangle } from 'lucide-react';
import { getDashboardApiService } from '@/lib/services';
import { resolveMediaSrc, type UploadedMedia } from '@/lib/services/dashboard-api.service';
import { downscaleForUpload } from '@/lib/media/downscale-image';

const ALLOWED = ['image/jpeg', 'image/png'];

interface Props {
  /** Current stored value — a storage key (new) or a legacy absolute URL. */
  value?: string;
  /** Called with the new storage key on success, or '' when cleared. */
  onChange: (key: string) => void;
  kind: 'PROFILE_PICTURE' | 'FARM_PHOTO';
  label?: string;
  /** Full upload result — farm photos use this for the server-extracted EXIF GPS. */
  onUploaded?: (media: UploadedMedia) => void;
  variant?: 'avatar' | 'wide';
  disabled?: boolean;
  /**
   * Open the device camera rather than the photo library. Used for farm photos, whose EXIF GPS is
   * what locates the plot — a picture chosen from the gallery was taken somewhere else, so its
   * coordinates would place the farm wherever the phone happened to be that day.
   *
   * A hint, not a guarantee: desktop browsers ignore `capture` and show a file picker, and it is a
   * UI default rather than a restriction. Treat the resulting coordinates as a claim to check
   * against the live position, not as proof of where the photographer stood.
   */
  cameraOnly?: boolean;
}

/**
 * Click/drag photo upload. Validates type+size client-side, uploads to /files, and reports the
 * storage key (never a raw URL — the server serves the bytes). For farm photos the upload result
 * carries the authoritative EXIF GPS, surfaced via [onUploaded] so the map can verify the location.
 */
export function PhotoUploadField({ value, onChange, kind, label, onUploaded, variant = 'wide', disabled, cameraOnly }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Local blob preview shown immediately on select, before/while the upload lands.
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [gps, setGps] = useState<boolean | null>(null);

  const preview = localPreview ?? resolveMediaSrc(value);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    if (!ALLOWED.includes(file.type)) {
      setError('Only JPEG or PNG images are allowed.');
      return;
    }
    const blobUrl = URL.createObjectURL(file);
    setLocalPreview(blobUrl);
    setBusy(true);
    try {
      // Shrunk here rather than rejected: uploads pass through a Vercel function, which refuses a
      // body over ~4.5 MB at the edge — before our proxy runs and long before the backend sees it,
      // so there is no server-side limit that could be raised instead. A phone camera clears that
      // routinely. downscaleForUpload leaves anything already small enough untouched, and carries
      // the original EXIF across when it does resize, so a farm photo keeps the GPS fix that
      // locates the plot.
      const { file: toUpload } = await downscaleForUpload(file);
      const media = await getDashboardApiService().uploadMedia(toUpload, kind);
      onChange(media.key);
      onUploaded?.(media);
      if (kind === 'FARM_PHOTO') setGps(media.hasGps);
    } catch (e: any) {
      setError(e?.message ?? 'Upload failed. Please try again.');
      setLocalPreview(null);
      URL.revokeObjectURL(blobUrl);
    } finally {
      setBusy(false);
    }
  }, [kind, onChange, onUploaded]);

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = ''; // allow re-selecting the same file
  };

  const clear = () => {
    setLocalPreview(null);
    setGps(null);
    setError(null);
    onChange('');
  };

  const isAvatar = variant === 'avatar';

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-content uppercase tracking-wider">{label}</label>}
      <div
        onDragOver={(e) => { e.preventDefault(); }}
        onDrop={(e) => { e.preventDefault(); if (!disabled && !busy) { const file = e.dataTransfer.files?.[0]; if (file) void handleFile(file); } }}
        className={`relative flex items-center justify-center overflow-hidden border border-dashed border-line bg-subtle/40 transition-colors hover:border-primary/50 ${isAvatar ? 'h-24 w-24 rounded-full' : 'h-40 w-full rounded-xl'} ${disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer'}`}
        onClick={() => !busy && inputRef.current?.click()}
        role="button"
        aria-label={`Upload ${label ?? 'photo'}`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={label ?? 'photo'} className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-1 text-muted">
            <Camera className="h-6 w-6" />
            {!isAvatar && <span className="text-xs font-medium">Click or drag a JPEG/PNG</span>}
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-app/50 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        {preview && !busy && !disabled && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); clear(); }}
            className="absolute right-1.5 top-1.5 rounded-full bg-app/80 p-1 text-content shadow hover:bg-critical hover:text-white transition-colors"
            aria-label="Remove photo"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        // "environment" asks for the rear camera — the one pointing at the field, not the user.
        {...(cameraOnly ? { capture: 'environment' as const } : {})}
        className="hidden"
        onChange={onPick}
        disabled={disabled}
      />

      {error && <p className="flex items-center gap-1 text-xs font-medium text-critical"><AlertTriangle className="h-3.5 w-3.5" /> {error}</p>}
      {kind === 'FARM_PHOTO' && gps === false && !error && (
        <p className="flex items-center gap-1 text-xs font-medium text-warning"><MapPin className="h-3.5 w-3.5" /> No GPS in this photo — location can’t be verified.</p>
      )}
    </div>
  );
}
