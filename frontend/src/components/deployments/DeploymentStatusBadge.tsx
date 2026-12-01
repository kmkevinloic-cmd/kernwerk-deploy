import { clsx } from 'clsx';

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING:              { label: 'Pending',          className: 'bg-stone-800 text-stone-300' },
  AWAITING_APPROVAL:   { label: 'Awaiting approval', className: 'bg-amber-950 text-amber-300' },
  IN_PROGRESS:         { label: 'In progress',       className: 'bg-blue-950 text-blue-300' },
  COMPLETED:           { label: 'Completed',         className: 'bg-emerald-950 text-emerald-300' },
  PARTIALLY_COMPLETED: { label: 'Partial',           className: 'bg-orange-950 text-orange-300' },
  FAILED:              { label: 'Failed',             className: 'bg-red-950 text-red-300' },
  ROLLED_BACK:         { label: 'Rolled back',       className: 'bg-violet-950 text-violet-300' },
  CANCELLED:           { label: 'Cancelled',         className: 'bg-stone-800 text-stone-500' },
};

export function DeploymentStatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, className: 'bg-stone-800 text-stone-300' };
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', cfg.className)}>
      {cfg.label}
    </span>
  );
}

const TARGET_STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING:     { label: 'Pending',     className: 'bg-stone-800 text-stone-400' },
  IN_PROGRESS: { label: 'Deploying',  className: 'bg-blue-950 text-blue-300' },
  SUCCESS:     { label: 'Success',    className: 'bg-emerald-950 text-emerald-300' },
  FAILED:      { label: 'Failed',     className: 'bg-red-950 text-red-300' },
  SKIPPED:     { label: 'Skipped',    className: 'bg-stone-800 text-stone-500' },
  ROLLED_BACK: { label: 'Rolled back', className: 'bg-violet-950 text-violet-300' },
};

export function TargetStatusBadge({ status }: { status: string }) {
  const cfg = TARGET_STATUS_CONFIG[status] ?? { label: status, className: 'bg-stone-800 text-stone-300' };
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', cfg.className)}>
      {cfg.label}
    </span>
  );
}
