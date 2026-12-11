import React, { useState } from 'react';
import { Upload, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface FileUploaderProps {
  bucket:
    | 'museum-media'
    | 'journal-pdfs'
    | 'journal-covers'
    | 'tourism-media'
    | 'user-avatars';
  accept: string;
  label?: string;
  onUploaded: (url: string, meta?: { id: string; filePath: string }) => void;
}

export function FileUploader({ bucket, accept, label, onUploaded }: FileUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [doneName, setDoneName] = useState<string | null>(null);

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
      toast.success('File uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-sand-300 bg-sand-50/70 px-4 py-3 text-xs font-medium text-emeraldHeritage-800 transition hover:border-goldAccent-500 hover:bg-sand-100/70">
      {doneName ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
      ) : (
        <Upload className="h-4 w-4 text-goldAccent-600" />
      )}
      <span>
        {uploading ? 'Uploading...' : doneName || label || 'Upload file'}
      </span>
      <input type="file" accept={accept} className="hidden" onChange={handleChange} disabled={uploading} />
    </label>
  );
}
