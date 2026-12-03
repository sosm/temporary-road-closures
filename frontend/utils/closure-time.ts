import { format } from 'date-fns';

export const parseClosureTime = (value: string): Date =>
    new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`);

export const formatClosureTime = (value: string): string =>
    format(parseClosureTime(value), 'MMM dd, HH:mm');
