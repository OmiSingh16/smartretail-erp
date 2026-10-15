import Link from "next/link";
import { Plus, Truck } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ClayCard } from "@/components/shared/clay-card";
import { EmptyState } from "@/components/shared/empty-state";

export default function PurchasesPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Purchases"
        description="Record and review purchases from your suppliers."
        actions={
          <Link
            href="/purchases/new"
            className="glow-gold-sm inline-flex items-center justify-center rounded-lg bg-primary px-4 h-9 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            New purchase
          </Link>
        }
      />

      <ClayCard className="py-6">
        <EmptyState
          icon={Truck}
          title="Purchase history coming soon"
          description="Purchase list will be built in the next session. For now, use the button above to add a new purchase."
          action={
            <Link
              href="/purchases/new"
              className="glow-gold-sm inline-flex items-center justify-center rounded-lg bg-primary px-4 h-9 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              New purchase
            </Link>
          }
        />
      </ClayCard>
    </div>
  );
}