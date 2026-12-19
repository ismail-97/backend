import { z } from 'zod';

/** An airport wall-clock time, `YYYY-MM-DDTHH:mm`, carried as a UTC Date so it never shifts. */
export const localTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Expected YYYY-MM-DDTHH:mm')
  .refine((s) => {
    const d = new Date(`${s}Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s); // rejects 31 February
  }, 'Not a real date and time')
  .transform((s) => new Date(`${s}Z`));

export const formatLocalTime = (d: Date): string => d.toISOString().slice(0, 16);
