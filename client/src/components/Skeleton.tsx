// Skeleton loading placeholders shown while page data is being fetched.
// Base block: pulsing grey rectangle sized via className.
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 ${className}`} />;
}

// A feed post card: avatar + name row, text lines, image block.
export function PostSkeleton() {
  return (
    <div className="rounded-2xl border bg-white p-3">
      <div className="mb-3 flex items-center gap-2">
        <Skeleton className="h-8 w-8 rounded-full" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="mb-2 h-3 w-3/4" />
      <Skeleton className="mb-3 h-3 w-1/2" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}

// A task row: icon + two text lines + action button.
export function TaskSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-white p-3">
      <Skeleton className="h-9 w-9 rounded-xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-2.5 w-1/3" />
      </div>
      <Skeleton className="h-8 w-16 rounded-xl" />
    </div>
  );
}

// A list row: avatar + text (leaderboard, search, notifications).
export function RowSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-white px-3 py-2">
      <Skeleton className="h-9 w-9 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-2.5 w-1/4" />
      </div>
    </div>
  );
}

// Profile header: big avatar, name lines, stat grid.
export function ProfileSkeleton() {
  return (
    <div className="p-4">
      <div className="flex items-center gap-4">
        <Skeleton className="h-20 w-20 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 rounded-2xl border bg-white p-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="mx-auto h-4 w-10" />
            <Skeleton className="mx-auto h-2.5 w-12" />
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Skeleton className="h-9 flex-1 rounded-xl" />
        <Skeleton className="h-9 flex-1 rounded-xl" />
      </div>
      <div className="mt-6 space-y-3">
        <PostSkeleton />
      </div>
    </div>
  );
}
