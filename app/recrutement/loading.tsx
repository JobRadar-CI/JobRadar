import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div
      className="flex flex-col gap-4"
      aria-busy="true"
      aria-label="Chargement"
    >
      <Skeleton className="block h-8 w-2/3" />
      <Skeleton className="block h-24 w-full" />
      <Skeleton className="block h-40 w-full" />
    </div>
  );
}
