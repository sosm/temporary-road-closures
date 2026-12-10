"use client";

import React, { useEffect, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { ClosureVoteSummary } from '@/services/api';
import { VOTE_UPDATED } from '@/components/Map/ClosureVoting';

export default function ClosureVoteTally({ closureId, upvotes, downvotes }: {
    closureId: number;
    upvotes?: number;
    downvotes?: number;
}) {
    const [updated, setUpdated] = useState<ClosureVoteSummary | null>(null);

    useEffect(() => {
        const onVote = (event: Event) => {
            const result = (event as CustomEvent<ClosureVoteSummary>).detail;
            if (result.closure_id === closureId) setUpdated(result);
        };
        window.addEventListener(VOTE_UPDATED, onVote);
        return () => window.removeEventListener(VOTE_UPDATED, onVote);
    }, [closureId]);

    const up = updated?.upvotes ?? upvotes;
    const down = updated?.downvotes ?? downvotes;
    return (
        <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-label="Vote tally">
            <span className="flex items-center gap-1"><ThumbsUp className="h-3 w-3" /> Confirmed: {up ?? '—'}</span>
            <span className="flex items-center gap-1"><ThumbsDown className="h-3 w-3" /> Disputed: {down ?? '—'}</span>
        </div>
    );
}
