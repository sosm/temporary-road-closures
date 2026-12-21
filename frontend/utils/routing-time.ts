import { format } from 'date-fns';
import { parseClosureTime } from '@/utils/closure-time';

type ClosureWindow = { start_time: string; end_time?: string | null };

const ONE_HOUR_MS = 60 * 60 * 1000;

// A time inside the closure, used by the "Test routing" button: the middle of
// the window, or one hour after the start when the closure has no end.
// The start itself is avoided because the routing time input drops seconds.
export const closureTestTime = (closure: ClosureWindow): Date => {
    const start = parseClosureTime(closure.start_time).getTime();
    const end = closure.end_time ? parseClosureTime(closure.end_time).getTime() : NaN;
    return new Date(Number.isFinite(end) ? start + (end - start) / 2 : start + ONE_HOUR_MS);
};

export const routingTestUrl = (closure: ClosureWindow): string =>
    `/closure-aware-routing?at=${encodeURIComponent(closureTestTime(closure).toISOString())}`;

// ISO time (e.g. from the URL) -> local "yyyy-MM-ddTHH:mm" for a
// datetime-local input; '' when missing or invalid.
export const toDateTimeLocal = (iso: string | null | undefined): string => {
    if (!iso) return '';
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : format(date, "yyyy-MM-dd'T'HH:mm");
};

// datetime-local value -> ISO time for the API; undefined means "now".
export const fromDateTimeLocal = (value: string): string | undefined => {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

// Same window check as the backend: start <= at < end (no end = open-ended).
export const isClosureActiveAt = (closure: ClosureWindow, at: Date): boolean => {
    const start = parseClosureTime(closure.start_time);
    if (start > at) return false;
    return !closure.end_time || parseClosureTime(closure.end_time) > at;
};
