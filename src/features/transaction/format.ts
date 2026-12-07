import type { Transaction } from './types';

const amountFormat = new Intl.NumberFormat('th-TH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// e.g. "30,000.00". th-TH groups with commas and uses a dot for decimals.
export function formatAmount(amount: number): string {
  return amountFormat.format(amount);
}

// The amount with the sign of its kind, e.g. "+30,000.00" or "-60.00".
export function formatSignedAmount({
  type,
  amount,
}: Pick<Transaction, 'type' | 'amount'>): string {
  const sign = type === 'INCOME' ? '+' : '-';

  return `${sign}${formatAmount(amount)}`;
}

const dateFormat = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  // The API sends a day, not an instant: read it as UTC midnight so the date
  // doesn't move back a day for users west of UTC.
  timeZone: 'UTC',
});

// e.g. "7 ธ.ค. 2569": th-TH counts years in the Buddhist era.
export function formatDate(transactionDate: string): string {
  return dateFormat.format(new Date(`${transactionDate}T00:00:00Z`));
}
