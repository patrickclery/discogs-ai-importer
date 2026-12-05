import { Skeleton } from '@/components/ui/skeleton';

export default function SettingsLoading() {
  return (
    <div className="max-w-2xl">
      <div className="flex flex-col gap-4">
        <span aria-hidden="true" className="block h-[6px] w-12 bg-primary" />
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="mt-8 flex flex-col gap-6">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    </div>
  );
}
