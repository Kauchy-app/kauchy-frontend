/**
 * Base URL for WebSockets.
 * Uses NEXT_PUBLIC_WS_URL when set; otherwise derives it from NEXT_PUBLIC_API_URL
 * (https://x -> wss://x), since the Django/Channels server serves both.
 */
export function getWsBase(): string {
    const explicit = process.env.NEXT_PUBLIC_WS_URL?.trim();
    if (explicit) return explicit.replace(/\/+$/, '');
    const api = process.env.NEXT_PUBLIC_API_URL?.trim();
    if (api) return api.replace(/^http/, 'ws').replace(/\/+$/, '');
    return 'ws://localhost:8000';
}
