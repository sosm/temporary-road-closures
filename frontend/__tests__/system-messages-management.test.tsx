import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ManageSystemMessages from '@/app/system-messages/page';
import { systemMessagesApi } from '@/services/systemMessages';

const auth = vi.hoisted(() => ({ isAuthenticated: true, user: { is_moderator: true } }));
vi.mock('@/context/ClosuresContext', () => ({ useClosures: () => ({ state: auth }) }));

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    auth.user.is_moderator = true;
});

it('lets moderators post and edit messages with local expiry times', async () => {
    const item = { id: 1, type: 'info' as const, message: 'Hello', created_at: '2026-01-01T00:00:00Z', end_date: null };
    vi.spyOn(systemMessagesApi, 'manage').mockResolvedValue([item]);
    const create = vi.spyOn(systemMessagesApi, 'create').mockResolvedValue(item);
    const update = vi.spyOn(systemMessagesApi, 'update').mockResolvedValue(item);
    render(<ManageSystemMessages />);
    await screen.findByText('Hello');
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'New message' } });
    fireEvent.change(screen.getByLabelText('End time (optional)'), { target: { value: '2027-01-02T12:30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post message' }));
    await waitFor(() => expect(create).toHaveBeenCalledWith({
        type: 'info', message: 'New message', end_date: new Date('2027-01-02T12:30').toISOString(),
    }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Changed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(update).toHaveBeenCalledWith(1, { type: 'info', message: 'Changed', end_date: null }));
});

it('does not request management data for non-moderators', () => {
    auth.user.is_moderator = false;
    const manage = vi.spyOn(systemMessagesApi, 'manage');
    render(<ManageSystemMessages />);
    expect(screen.getByText('Moderator access is required to manage system messages.')).toBeTruthy();
    expect(manage).not.toHaveBeenCalled();
});
