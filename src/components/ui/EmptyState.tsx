import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#E5E7EB] bg-[#F8FAFC]/60 px-6 py-14 text-center dark:border-white/[0.1] dark:bg-[#121216]">
      {icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#667085] dark:border-white/[0.1] dark:bg-[#18181E] dark:text-[#A1A1AA]">
          {icon}
        </div>
      )}
      <h2 className="text-base font-medium text-[#111827] dark:text-[#F4F4F5]">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-[#667085] dark:text-[#A1A1AA]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
