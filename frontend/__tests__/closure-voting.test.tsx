import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ClosureVoting from '@/components/Map/ClosureVoting';
import ClosureVoteTally from '@/components/Map/ClosureVoteTally';
import { Closure, closuresApi } from '@/services/api';

const auth = vi.hoisted(() => ({ isAuthenticated: true, user: { id: 1 } }));
vi.mock('@/context/ClosuresContext', () => ({ useClosures: () => ({ state: auth }) }));

const closure = { id: 12, submitter_id: 99 } as Closure;

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    auth.isAuthenticated = true;
    auth.user.id = 1;
});

it('shows existing vote and updates both displays when changing it', async () => {
    vi.spyOn(closuresApi, 'getVoteSummary').mockResolvedValue({
        closure_id: 12, upvotes: 1, downvotes: 0, user_vote: 1,
    });
    const castVote = vi.spyOn(closuresApi, 'castVote').mockResolvedValue({
        closure_id: 12, upvotes: 0, downvotes: 1, user_vote: -1,
    });
    render(<><ClosureVoteTally closureId={12} upvotes={0} downvotes={0} /><ClosureVoting closure={closure} /><ClosureVoting closure={closure} /></>);
    const confirms = await screen.findAllByRole('button', { name: 'Confirm closure' });
    await screen.findByText('Confirmed: 1');
    expect(confirms[0].getAttribute('aria-pressed')).toBe('true');
    expect((confirms[0] as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getAllByRole('button', { name: 'Dispute closure' })[0] as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getAllByRole('button', { name: 'Dispute closure' })[0]);
    await waitFor(() => expect(castVote).toHaveBeenCalledWith(12, -1));
    await screen.findByText('Disputed: 1');
    const disputes = screen.getAllByRole('button', { name: 'Dispute closure' });
    expect(disputes).toHaveLength(2);
    expect(disputes[1].getAttribute('aria-pressed')).toBe('true');
    expect((disputes[1] as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getAllByRole('button', { name: 'Confirm closure' })[1] as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByRole('button', { name: /remove|retract/i })).toBeNull();
});

it('prevents anonymous and own-closure voting', async () => {
    vi.spyOn(closuresApi, 'getVoteSummary').mockResolvedValue({
        closure_id: 12, upvotes: 0, downvotes: 0, user_vote: null,
    });
    auth.isAuthenticated = false;
    const { rerender } = render(<ClosureVoting closure={closure} />);
    expect(await screen.findByText('Log in to vote.')).toBeTruthy();
    expect((await screen.findByRole('button', { name: 'Confirm closure' }) as HTMLButtonElement).disabled).toBe(true);
    auth.isAuthenticated = true;
    auth.user.id = 99;
    rerender(<ClosureVoting closure={closure} />);
    expect(await screen.findByText('You cannot vote on your own closure.')).toBeTruthy();
    expect((await screen.findByRole('button', { name: 'Confirm closure' }) as HTMLButtonElement).disabled).toBe(true);
});

it('reports a failed vote without changing counts', async () => {
    vi.spyOn(closuresApi, 'getVoteSummary').mockResolvedValue({
        closure_id: 12, upvotes: 2, downvotes: 0, user_vote: null,
    });
    vi.spyOn(closuresApi, 'castVote').mockRejectedValue(new Error('offline'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ClosureVoting closure={closure} />);
    const confirm = await screen.findByRole('button', { name: 'Confirm closure' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(false);
    expect((screen.getByRole('button', { name: 'Dispute closure' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(confirm);
    await screen.findByRole('alert');
    expect(screen.getByText('Could not save your vote. Please try again.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Confirm closure' }).getAttribute('aria-pressed')).toBe('false');
});

it('shows supplied counts without fetching a vote summary', () => {
    const getSummary = vi.spyOn(closuresApi, 'getVoteSummary');
    render(<><ClosureVoteTally closureId={1} upvotes={4} downvotes={2} /><ClosureVoteTally closureId={2} upvotes={0} downvotes={0} /></>);
    expect(screen.getByText('Confirmed: 4')).toBeTruthy();
    expect(screen.getByText('Disputed: 2')).toBeTruthy();
    expect(screen.getByText('Confirmed: 0')).toBeTruthy();
    expect(getSummary).not.toHaveBeenCalled();
});

it('keeps the supplied tally visible if the vote summary fails to load', async () => {
    vi.spyOn(closuresApi, 'getVoteSummary').mockRejectedValue(new Error('offline'));
    render(<><ClosureVoteTally closureId={12} upvotes={3} downvotes={1} /><ClosureVoting closure={closure} /></>);
    expect(await screen.findByText('Could not load votes.')).toBeTruthy();
    expect(screen.getByText('Confirmed: 3')).toBeTruthy();
    expect(screen.getByText('Disputed: 1')).toBeTruthy();
});
