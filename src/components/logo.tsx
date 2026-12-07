import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'text-5xl font-bold tracking-tight text-primary',
        className,
      )}
    >
      Expense Tracker
    </span>
  );
}
