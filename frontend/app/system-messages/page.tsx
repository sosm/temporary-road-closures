"use client";

import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useClosures } from '@/context/ClosuresContext';
import { SystemMessage, SystemMessageInput, systemMessagesApi } from '@/services/systemMessages';

function localDateTime(value: string | null): string {
    if (!value) return '';
    const date = new Date(value);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 19);
}

export default function ManageSystemMessages() {
    const { state } = useClosures();
    const isModerator = state.isAuthenticated && state.user?.is_moderator;
    const [messages, setMessages] = useState<SystemMessage[] | null>(null);
    const [editing, setEditing] = useState<number | null>(null);
    const [type, setType] = useState<SystemMessageInput['type']>('info');
    const [message, setMessage] = useState('');
    const [endDate, setEndDate] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            setMessages(await systemMessagesApi.manage());
            setError('');
        } catch (err) {
            console.error('Failed to load messages for management', err);
            setError('Could not load messages. Please try again.');
        }
    }, []);

    useEffect(() => {
        if (!isModerator) return;
        let mounted = true;
        systemMessagesApi.manage().then((data) => {
            if (mounted) {
                setMessages(data);
                setError('');
            }
        }).catch((err) => {
            console.error('Failed to load messages for management', err);
            if (mounted) setError('Could not load messages. Please try again.');
        });
        return () => { mounted = false; };
    }, [isModerator]);

    const clearForm = () => {
        setEditing(null);
        setType('info');
        setMessage('');
        setEndDate('');
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (!message.trim()) {
            setError('Enter a message.');
            return;
        }
        setBusy(true);
        try {
            const data: SystemMessageInput = {
                type,
                message: message.trim(),
                end_date: endDate ? new Date(endDate).toISOString() : null,
            };
            if (editing === null) await systemMessagesApi.create(data);
            else await systemMessagesApi.update(editing, data);
            clearForm();
            await load();
        } catch (err) {
            console.error('Failed to save system message', err);
            setError('Could not save the message. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const remove = async (id: number) => {
        if (!window.confirm('Delete this system message?')) return;
        setBusy(true);
        try {
            await systemMessagesApi.remove(id);
            if (editing === id) clearForm();
            await load();
        } catch (err) {
            console.error('Failed to delete system message', err);
            setError('Could not delete the message. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    if (!isModerator) {
        return <div className="p-6">Moderator access is required to manage system messages.</div>;
    }

    return (
        <div className="mx-auto max-w-3xl space-y-6 p-6 pb-24">
            <Link href="/dashboard" className="text-sm text-blue-700 underline">Back to dashboard</Link>
            <h1 className="text-3xl font-bold">Manage system messages</h1>
            <p className="text-sm text-gray-600">Messages are shown immediately. An optional end time hides the message automatically. Times are in your local timezone; messages are plain text.</p>
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <form onSubmit={submit} className="space-y-4 rounded-lg border p-5">
                <h2 className="font-semibold">{editing === null ? 'New message' : 'Edit message'}</h2>
                <label className="block text-sm font-medium">Type
                    <select className="mt-1 block w-full rounded border p-2" value={type} onChange={(e) => setType(e.target.value as SystemMessageInput['type'])}>
                        <option value="info">Information</option>
                        <option value="operational">Operational</option>
                    </select>
                </label>
                <label className="block text-sm font-medium">Message
                    <textarea className="mt-1 block w-full rounded border p-2" rows={4} maxLength={5000} required value={message} onChange={(e) => setMessage(e.target.value)} />
                </label>
                <label className="block text-sm font-medium">End time (optional)
                    <input className="mt-1 block w-full rounded border p-2" type="datetime-local" step="1" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </label>
                <div className="flex gap-3">
                    <button disabled={busy} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50" type="submit">{editing === null ? 'Post message' : 'Save changes'}</button>
                    {editing !== null && <button type="button" onClick={clearForm} className="rounded border px-4 py-2">Cancel</button>}
                </div>
            </form>
            <section className="space-y-3">
                <h2 className="text-xl font-semibold">All messages</h2>
                {messages === null ? <p>{error ? 'Messages unavailable.' : 'Loading messages...'}</p> : messages.length === 0 ? <p>No messages yet.</p> : messages.map((item) => (
                    <article key={item.id} className="rounded-lg border p-4">
                        <p className="text-sm font-semibold">{item.type === 'operational' ? 'Operational' : 'Information'}</p>
                        <p className="mt-1 whitespace-pre-wrap break-words">{item.message}</p>
                        <p className="mt-2 text-sm text-gray-600">Posted {new Date(item.created_at).toLocaleString()}{item.end_date ? ` · Ends ${new Date(item.end_date).toLocaleString()}` : ' · No end time'}</p>
                        <div className="mt-3 flex gap-4 text-sm">
                            <button type="button" disabled={busy} className="text-blue-700 underline" onClick={() => { setEditing(item.id); setType(item.type); setMessage(item.message); setEndDate(localDateTime(item.end_date)); setError(''); }}>Edit</button>
                            <button type="button" disabled={busy} className="text-red-700 underline" onClick={() => void remove(item.id)}>Delete</button>
                        </div>
                    </article>
                ))}
            </section>
        </div>
    );
}
