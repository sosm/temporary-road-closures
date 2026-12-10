"use client";

import React, { useEffect, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useClosures } from '@/context/ClosuresContext';
import { Closure, ClosureVoteSummary, closuresApi } from '@/services/api';
import { Button } from '@/components/ui/button';

export const VOTE_UPDATED = 'closure-vote-updated';

export default function ClosureVoting({ closure }: { closure: Closure }) {
    const { state: { isAuthenticated, user } } = useClosures();
    return <VotingControls key={`${closure.id}:${isAuthenticated ? user?.id : 'anonymous'}`}
        closure={closure} isAuthenticated={isAuthenticated} userId={user?.id} />;
}

function VotingControls({ closure, isAuthenticated, userId }: {
    closure: Closure;
    isAuthenticated: boolean;
    userId: number | undefined;
}) {
    const [summary, setSummary] = useState<ClosureVoteSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        let updated = false;
        const update = (event: Event) => {
            const result = (event as CustomEvent<ClosureVoteSummary>).detail;
            if (result.closure_id === closure.id) {
                updated = true;
                setSummary(result);
            }
        };
        window.addEventListener(VOTE_UPDATED, update);
        closuresApi.getVoteSummary(closure.id).then(result => {
            if (active && !updated) {
                window.dispatchEvent(new CustomEvent(VOTE_UPDATED, { detail: result }));
            }
        }).catch(() => {
            if (active && !updated) setError('Could not load votes.');
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => {
            active = false;
            window.removeEventListener(VOTE_UPDATED, update);
        };
    }, [closure.id]);

    const vote = async (value: 1 | -1) => {
        setSaving(true);
        setError(null);
        try {
            const result = await closuresApi.castVote(closure.id, value);
            window.dispatchEvent(new CustomEvent(VOTE_UPDATED, { detail: result }));
        } catch (err) {
            console.error('Failed to vote on closure:', err);
            setError('Could not save your vote. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const ownClosure = isAuthenticated && userId === closure.submitter_id;
    return (
        <div className="mt-3 border-t border-border/50 pt-2" onClick={event => event.stopPropagation()}>
            <div className="text-xs font-semibold">Is this closure correct?</div>
            {loading ? <p className="text-xs">Loading votes...</p> : summary && (
                <div className="mt-1 flex gap-2">
                    <Button type="button" size="sm" variant={summary.user_vote === 1 ? 'default' : 'outline'}
                        aria-label="Confirm closure" aria-pressed={summary.user_vote === 1}
                        disabled={!isAuthenticated || ownClosure || saving || summary.user_vote === 1}
                        onClick={() => void vote(1)}>
                        <ThumbsUp /> Confirm
                    </Button>
                    <Button type="button" size="sm" variant={summary.user_vote === -1 ? 'default' : 'outline'}
                        aria-label="Dispute closure" aria-pressed={summary.user_vote === -1}
                        disabled={!isAuthenticated || ownClosure || saving || summary.user_vote === -1}
                        onClick={() => void vote(-1)}>
                        <ThumbsDown /> Dispute
                    </Button>
                </div>
            )}
            {!isAuthenticated && <p className="mt-1 text-xs">Log in to vote.</p>}
            {ownClosure && <p className="mt-1 text-xs">You cannot vote on your own closure.</p>}
            {error && <p role="alert" className="mt-1 text-xs text-destructive">{error}</p>}
        </div>
    );
}
