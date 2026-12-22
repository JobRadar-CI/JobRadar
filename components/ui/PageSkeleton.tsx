import { Skeleton } from "./Skeleton";

/** Loading placeholder of a screen: a title and a few cards. */
export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex flex-col gap-4 px-4 pt-6"
    >
      <span className="sr-only">Chargement…</span>
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
