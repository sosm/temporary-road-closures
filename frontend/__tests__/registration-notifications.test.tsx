import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import RegisterPage from '../app/register/page';
import api, { authApi } from '../services/api';
import { toast } from 'sonner';

const mocks = vi.hoisted(() => ({ register: vi.fn(), login: vi.fn(), push: vi.fn() }));
vi.mock('@/context/ClosuresContext', () => ({
    useClosures: () => ({
        register: mocks.register,
        login: mocks.login,
        state: { loading: false, isAuthenticated: false },
    }),
}));
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: mocks.push }),
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock('sonner', () => ({
    toast: { loading: vi.fn(), dismiss: vi.fn(), success: vi.fn(), error: vi.fn() },
}));

const defaultAdapter = api.defaults.adapter;

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(toast.loading).mockReturnValueOnce('creating').mockReturnValueOnce('login');
});

afterEach(() => {
    cleanup();
    api.defaults.adapter = defaultAdapter;
    localStorage.clear();
});

async function submitRegistration(username = 'Example') {
    render(<RegisterPage />);
    fireEvent.change(screen.getByLabelText(/^full name/i), { target: { value: 'Example User' } });
    fireEvent.change(screen.getByLabelText(/^username/i), { target: { value: username } });
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/^password/i), { target: { value: 'Password1!' } });
    fireEvent.change(screen.getByLabelText(/^confirm password/i), { target: { value: 'Password1!' } });
    const submit = screen.getByRole('button', { name: /create account/i });
    await waitFor(() => expect((submit as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(submit);
}

it('filters unsupported username characters immediately and accepts hyphens', async () => {
    render(<RegisterPage />);
    const username = screen.getByLabelText(/^username/i) as HTMLInputElement;
    fireEvent.change(username, { target: { value: 'Map per-é-🙂' } });
    expect(username.value).toBe('Mapper--');
    expect(screen.getByText(/Unsupported characters removed/)).toBeTruthy();
    expect(screen.queryByText('Username format is valid')).toBeNull();

    fireEvent.change(username, { target: { value: 'Map-per_1' } });
    expect(username.value).toBe('Map-per_1');
    expect(screen.queryByText(/Unsupported characters removed/)).toBeNull();
    expect(screen.getByText('Username format is valid')).toBeTruthy();
    expect(username.maxLength).toBe(30);
});

it('submits the filtered username', async () => {
    mocks.register.mockResolvedValueOnce(undefined);
    mocks.login.mockResolvedValueOnce(undefined);
    await submitRegistration('Map per-é');
    await waitFor(() => expect(mocks.register).toHaveBeenCalledWith(
        expect.objectContaining({ username: 'Mapper-' }),
    ));
    expect(mocks.login).toHaveBeenCalledWith('Mapper-', 'Password1!');
});

it('dismisses the loading notification and never starts login when registration fails', async () => {
    mocks.register.mockRejectedValueOnce(new Error('Username already exists'));
    await submitRegistration();
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.dismiss).toHaveBeenCalledWith('creating');
    expect(toast.loading).not.toHaveBeenCalledWith('Logging you in automatically...');
    expect(mocks.login).not.toHaveBeenCalled();
});

it('clears the login notification and reports a login failure separately', async () => {
    mocks.register.mockResolvedValueOnce(undefined);
    mocks.login.mockRejectedValueOnce(new Error('Unauthorized'));
    await submitRegistration();
    await waitFor(() => expect(toast.dismiss).toHaveBeenCalledWith('login'));
    expect(toast.error).toHaveBeenCalledWith(
        'Account created, but automatic login failed. Please log in manually.',
        expect.any(Object),
    );
});

it('does not report session expiry when a credential request returns 401', async () => {
    const expired = vi.fn();
    window.addEventListener('auth:token-expired', expired);
    api.defaults.adapter = async config => {
        throw { config, response: { status: 401 } };
    };
    try {
        await expect(authApi.login('wrong', 'password')).rejects.toBeTruthy();
        expect(expired).not.toHaveBeenCalled();
    } finally {
        window.removeEventListener('auth:token-expired', expired);
    }
});
