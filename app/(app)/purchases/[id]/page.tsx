import { Suspense } from "react";
import { PurchaseData } from "./purchase-data";
import { PurchaseDetailSkeleton } from "./purchase-detail-skeleton";

// This route reads dynamic params + auth + DB.
// Opt out of instant-navigation validation.
export const instant = false;

export default async function PurchaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<PurchaseDetailSkeleton />}>
      <PurchaseData id={id} />
    </Suspense>
  );
}