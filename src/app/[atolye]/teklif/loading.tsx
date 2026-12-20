import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Teklif ekranı yükleniyor" className="flex flex-col gap-4">
      <Skeleton className="h-8 w-1/2" />
      <SkeletonText />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
