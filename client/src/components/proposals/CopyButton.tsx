'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { capture } from '@/lib/posthog';

interface Props {
  proposalId: string;
  text:       string;
  jobId?:     string;
  jobTitle?:  string;
  tone?:      string;
  wordCount?: number;
}

export function CopyButton({ proposalId, text, jobId, jobTitle, tone, wordCount }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);

    // Record the copy event server-side — fire and forget
    api.post(`/proposals/${proposalId}/copy`).catch(() => {});

    // PostHog event
    capture('proposal_copied', {
      proposal_id: proposalId,
      job_id:      jobId,
      job_title:   jobTitle,
      tone,
      word_count:  wordCount,
    });

    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button variant="outline" size="sm" onClick={handleCopy}>
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
          Copied!
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
          Copy
        </>
      )}
    </Button>
  );
}
