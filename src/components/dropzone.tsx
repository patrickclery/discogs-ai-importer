'use client';

import { ImageUp } from 'lucide-react';
import { type FileRejection, useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { ACCEPTED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from '@/lib/scan-types';
import { cn } from '@/lib/utils';

/** react-dropzone wrapper for shelf photos (UI-SPEC /upload item 3, D-12). */
export function Dropzone({
  disabled = false,
  onDrop,
}: {
  disabled?: boolean;
  onDrop: (accepted: File[], rejections: FileRejection[]) => void;
}) {
  const { getRootProps, getInputProps, open, isDragAccept, isDragReject } =
    useDropzone({
      accept: ACCEPTED_UPLOAD_TYPES,
      multiple: true,
      maxSize: MAX_UPLOAD_BYTES,
      disabled,
      onDrop: (accepted, rejections) => onDrop(accepted, rejections),
    });

  const reject = !disabled && isDragReject;
  const accept = !disabled && isDragAccept && !reject;

  let heading = 'Drop shelf photos here';
  if (accept) heading = 'Release to upload';
  if (reject) heading = 'Only photos can be uploaded here';

  return (
    <div
      {...getRootProps({
        role: 'group',
        'aria-label': 'Upload shelf photos',
        // CLI not ready (UI E12): dimmed, announced as disabled, drops ignored.
        'aria-disabled': disabled ? 'true' : undefined,
        className: cn(
          'flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input p-6 text-center transition-colors duration-200',
          accept && 'tile-accent',
          reject && 'tile-violet',
          !accept && !reject && 'bg-card',
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        ),
      })}
    >
      <input {...getInputProps()} />
      <div
        className={cn(
          'flex size-12 items-center justify-center rounded-md bg-muted',
          // tile-accent turns muted-foreground to ink; keep the well off the dark page palette.
          accept && 'bg-transparent',
        )}
      >
        <ImageUp aria-hidden="true" className="size-6 text-muted-foreground" />
      </div>
      <p className="text-heading font-extrabold">{heading}</p>
      <p className="text-xs text-muted-foreground">
        JPEG, PNG, WebP or HEIC, up to 64 MB each
      </p>
      <Button
        type="button"
        size="lg"
        variant={reject ? 'secondary' : 'default'}
        className="mt-2"
        disabled={disabled}
        onClick={(event) => {
          // The root also opens the picker on click; open it once.
          event.stopPropagation();
          open();
        }}
      >
        Choose photos
      </Button>
    </div>
  );
}
