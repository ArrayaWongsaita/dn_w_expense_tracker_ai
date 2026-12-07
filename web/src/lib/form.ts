import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

// Shown when calling a Server Action fails outright: the action itself never
// throws, so the Next.js server was unreachable or crashed.
export const CONNECTION_ERROR = 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง';

export interface ServerErrors<T extends FieldValues> {
  fieldErrors: Partial<Record<Path<T>, string>>;
  formError?: string;
}

// Shows the errors a Server Action returned: each field error on its field,
// and formError as a root error, which RHF clears on the next submit.
export function setServerErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  { fieldErrors, formError }: ServerErrors<T>,
): void {
  const entries = Object.entries(fieldErrors) as Array<
    [Path<T>, string | undefined]
  >;

  for (const [name, message] of entries) {
    if (message) {
      setError(name, { type: 'server', message });
    }
  }

  if (formError) {
    setError('root.server', { message: formError });
  }
}
