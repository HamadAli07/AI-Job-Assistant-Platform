'use client';

import { useRef, useState } from 'react';
import { Upload, FileText, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { useUiStore } from '@/store/uiStore';
import { getErrorMessage } from '@/lib/errorMessages';
import type { ParsedResume } from '@/types';

interface ResumeUploadProps {
  /**
   * Called with the parsed result after the user reviews & confirms in the
   * preview modal. Parent should patch the form fields accordingly.
   */
  onApply: (parsed: ParsedResume) => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB — keep in sync with server
const ACCEPTED_TYPES = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function ResumeUpload({ onApply }: ResumeUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const showToast = useUiStore((s) => s.showToast);
  const openModal = useUiStore((s) => s.openModal);
  const [isUploading, setIsUploading] = useState(false);
  const [filename, setFilename] = useState<string | null>(null);

  const handleClick = () => inputRef.current?.click();

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset the input so the same file can be selected again after a parse
    if (inputRef.current) inputRef.current.value = '';
    if (!file) return;

    // Client-side validation — fast feedback before round-tripping to the server
    if (file.size > MAX_FILE_SIZE) {
      showToast(getErrorMessage('FILE_TOO_LARGE'), 'error');
      return;
    }

    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.pdf') && !ext.endsWith('.docx')) {
      showToast(getErrorMessage('INVALID_FILE_TYPE'), 'error');
      return;
    }

    setFilename(file.name);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('resume', file);

      const { data } = await api.post<{ data: { parsed: ParsedResume } }>(
        '/user/resume/parse',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );

      const parsed = data.data.parsed;
      const hasAnyData =
        parsed.fullName || parsed.bio || parsed.desiredRole || parsed.location ||
        parsed.linkedinUrl || parsed.portfolioUrl ||
        (parsed.skills?.length ?? 0) > 0 ||
        (parsed.experiences?.length ?? 0) > 0 ||
        (parsed.education?.length ?? 0) > 0;

      if (!hasAnyData) {
        showToast('No data could be extracted from this resume.', 'warning');
        return;
      }

      // Hand off to the preview modal — parent's onApply runs only on confirm
      openModal('resumePreview', { parsed, onApply });
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      showToast(getErrorMessage(code), 'error');
    } finally {
      setIsUploading(false);
      setFilename(null);
    }
  };

  return (
    <div className="rounded-card border border-dashed border-brand/30 bg-info-bg/30 p-4 dark:bg-info-bg/15">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        className="hidden"
        onChange={handleChange}
      />

      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-card bg-info-bg ring-1 ring-brand/20">
          <Sparkles className="h-4 w-4 text-brand" strokeWidth={1.75} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold text-ink">Auto-fill from resume</p>
          <p className="text-caption text-ink-secondary">
            {isUploading
              ? `Parsing "${filename}"…`
              : 'Upload a PDF or DOCX (max 5 MB) to extract your details with AI'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClick}
          disabled={isUploading}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-btn bg-brand px-3.5 text-caption font-semibold text-white shadow-sm transition-all duration-200 hover:bg-brand-accent hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? (
            <>
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Parsing…
            </>
          ) : (
            <>
              {filename ? <FileText className="h-3.5 w-3.5" strokeWidth={2} /> : <Upload className="h-3.5 w-3.5" strokeWidth={2} />}
              Upload resume
            </>
          )}
        </button>
      </div>
    </div>
  );
}
