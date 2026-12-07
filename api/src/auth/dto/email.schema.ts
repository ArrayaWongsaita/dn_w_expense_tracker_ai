import { z } from 'zod';

export const emailSchema = z
  .string('Email is required and must be a string')
  .trim()
  .toLowerCase()
  .pipe(
    z
      .email('Email must be a valid email address')
      .max(254, 'Email must be at most 254 characters'),
  );
