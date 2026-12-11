import { format } from 'date-fns';

// postgres returns timestams of the form 2027-01-08 22:59:00+00 
// for UTC timestamps(instead of +00:00) 
// we simply mangle them to standard format here
export const parseClosureTime = (value: string): Date => {
  let iso = value.trim().replace(' ', 'T');

  if (/([+-]\d{2})$/.test(iso)) {
    iso = iso.replace(/([+-]\d{2})$/, '$1:00');
  }

  return new Date(iso);
};

export const formatClosureTime = (value: string): string =>
    format(parseClosureTime(value), 'yyyy MMM dd, HH:mm');
