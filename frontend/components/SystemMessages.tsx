"use client";

import React, { useEffect, useState } from 'react';
import { SystemMessage, systemMessagesApi } from '@/services/systemMessages';

export default function SystemMessages() {
    const [messages, setMessages] = useState<SystemMessage[] | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let mounted = true;
        systemMessagesApi.active().then((data) => {
            if (mounted) setMessages(data);
        }).catch((err) => {
            console.error('Failed to load system messages', err);
            if (mounted) setError(true);
        });
        return () => { mounted = false; };
    }, []);

    return (
        <section aria-label="System messages">
            <h2 className="text-lg font-semibold text-gray-900">System messages</h2>
            {error ? <p role="status" className="mt-2 text-sm text-gray-600">System messages are currently unavailable.</p> :
                messages === null ? <p className="mt-2 text-sm text-gray-600">Loading messages...</p> :
                    messages.length === 0 ? <p className="mt-2 text-sm text-gray-600">No current messages.</p> :
                        <div className="mt-3 space-y-3">
                            {messages.map((message) => (
                                <article key={message.id} className={`rounded-lg p-4 ${message.type === 'operational' ? 'bg-amber-50 text-amber-900' : 'bg-blue-50 text-blue-900'}`}>
                                    <p className="text-sm font-semibold">{message.type === 'operational' ? 'Operational' : 'Information'}</p>
                                    <p className="mt-1 whitespace-pre-wrap break-words">{message.message}</p>
                                    <p className="mt-2 text-xs">Posted {new Date(message.created_at).toLocaleString()}</p>
                               </article>
                            ))}
                        </div>}
        </section>
    );
}
