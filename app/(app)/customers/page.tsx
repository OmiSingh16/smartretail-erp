import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { CustomersList } from "./customers-list";
import { CustomersListSkeleton } from "./customers-list-skeleton";

export default function CustomersPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Customers"
        description="Manage your customer list, contacts and outstanding balances."
      />

      <Suspense fallback={<CustomersListSkeleton />}>
        <CustomersList />
      </Suspense>
    </div>
  );
}