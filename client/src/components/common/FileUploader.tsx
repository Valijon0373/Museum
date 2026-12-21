import React, { useState } from 'react';
import { Upload, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/utils';

interface FileUploaderProps {
  bucket:
    | 'museum-media'
    | 'journal-pdfs'
    | 'journal-covers'
    | 'tourism-media'
    | 'user-avatars';
  accept: string;
  label?: string;
  previewUrl?: string | null;
  onUploaded: (url: string, meta?: { id: string; filePath: string }) => void;
}

export function FileUploader({
  bucket,
  accept,
  label,
  previewUrl,
  onUploaded,
}: FileUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [doneName, setDoneName] = useState<string | null>(null);
  const isImage = accept.includes('image');

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post<{ id: string; url: string; filePath: string }>(
        `/storage/upload/${bucket}`,
        fd
      );
      setDoneName(file.name);
      onUploaded(res.url, { id: res.id, filePath: res.filePath });
      toast.success('Fayl yuklandi');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Fayl yuklashda xatolik');
    } finally {
      setUploading(false);
    }
  };

  return (
    <label className="group flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-sand-300 bg-sand-50/50 px-4 py-3.5 text-sm transition hover:border-emeraldHeritage-500 hover:bg-emeraldHeritage-50/40">
      {isImage && previewUrl ? (
        <img
          src={resolveMediaUrl(previewUrl)}
          alt="Oldindan ko‘rish"
          className="h-14 w-20 shrink-0 rounded-xl border border-sand-200 object-cover"
        />
      ) : (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emeraldHeritage-700 shadow-sm ring-1 ring-sand-200 transition group-hover:ring-emeraldHeritage-300">
          {doneName ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : isImage ? (
            <ImageIcon className="h-5 w-5 text-emeraldHeritage-600" />
          ) : (
            <Upload className="h-5 w-5 text-emeraldHeritage-600" />
          )}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-emeraldHeritage-900">
          {uploading ? 'Yuklanmoqda...' : doneName || label || 'Fayl yuklash'}
        </p>
        <p className="text-xs text-ink-subtle">
          {isImage
            ? 'PNG, JPG yoki WEBP formatidagi rasmni tanlang'
            : 'Kompyuterdan fayl tanlash uchun bosing'}
        </p>
      </div>
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleChange}
        disabled={uploading}
      />
    </label>
  );
}
