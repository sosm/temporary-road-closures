import api from './api';

export interface SystemMessage {
    id: number;
    type: 'info' | 'operational';
    message: string;
    created_at: string;
    end_date: string | null;
}

export type SystemMessageInput = Pick<SystemMessage, 'type' | 'message' | 'end_date'>;

export const systemMessagesApi = {
    active: async () => (await api.get<SystemMessage[]>('/api/v1/system-messages')).data,
    manage: async () => (await api.get<SystemMessage[]>('/api/v1/system-messages/manage')).data,
    create: async (data: SystemMessageInput) => (await api.post<SystemMessage>('/api/v1/system-messages', data)).data,
    update: async (id: number, data: SystemMessageInput) => (await api.put<SystemMessage>(`/api/v1/system-messages/${id}`, data)).data,
    remove: async (id: number) => { await api.delete(`/api/v1/system-messages/${id}`); },
};
