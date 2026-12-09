import { config } from './config.js';

/** Datele sunt salvate în UTC ('YYYY-MM-DD HH:MM:SS'); le afișăm în ora Moldovei. */
export function formatDateTime(utc) {
    if (!utc) return '';
    const d = new Date(String(utc).replace(' ', 'T') + 'Z');
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('ro-RO', {
            timeZone: config.timezone,
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        })
            .formatToParts(d)
            .map((p) => [p.type, p.value])
    );
    return `${parts.day}.${parts.month}.${parts.year} ${parts.hour}:${parts.minute}`;
}
