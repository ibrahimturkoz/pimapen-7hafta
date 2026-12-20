import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Liste yükleniyor" className="flex flex-col gap-4">
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="min-h-touch w-full sm:w-64" />
      <SkeletonText lines={6} />
    </div>
  );
}
