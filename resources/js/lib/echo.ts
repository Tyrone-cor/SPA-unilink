import { configureEcho, echo } from '@laravel/echo-react';

// Configure Echo instance for Laravel Reverb
configureEcho({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: import.meta.env.VITE_REVERB_HOST ?? 'localhost',
    wsPort: Number(import.meta.env.VITE_REVERB_PORT) || 8080,
    wssPort: Number(import.meta.env.VITE_REVERB_PORT) || 8080,
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: '/broadcasting/auth',
    authorizer: (channel: { name: string }) => ({
        authorize: (socketId: string, callback: (error: boolean, data: unknown) => void) => {
            // Skip auth for empty or invalid channels
            if (!channel.name || channel.name === 'private-' || channel.name === 'presence-') {
                callback(true, null);
                return;
            }
            
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            
            // Use URLSearchParams for form-urlencoded format (required by Laravel)
            const formData = new URLSearchParams();
            formData.append('socket_id', socketId);
            formData.append('channel_name', channel.name);
            
            fetch('/broadcasting/auth', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                credentials: 'include',
                body: formData.toString(),
            })
                .then(async response => {
                    if (!response.ok) {
                        throw new Error('Unauthorized');
                    }
                    return response.json();
                })
                .then(data => {
                    callback(false, data);
                })
                .catch(() => {
                    callback(true, null);
                });
        },
    }),
});

/**
 * Get the current socket ID for broadcasting.
 * Used to exclude the current user from receiving their own broadcasts (toOthers).
 */
export function getSocketId(): string | undefined {
    try {
        return echo().socketId();
    } catch {
        return undefined;
    }
}