import { Suspense } from "react";
import { InvoiceData } from "./invoice-data";
import { InvoiceSkeleton } from "./invoice-skeleton";

// This route reads dynamic params + auth + DB.
export const instant = false;

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<InvoiceSkeleton />}>
      <InvoiceData id={id} />
    </Suspense>
  );
}