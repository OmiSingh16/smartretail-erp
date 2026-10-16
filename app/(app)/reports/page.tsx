import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Package,
  Users,
  Truck,
  ArrowRight,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ClayCard } from "@/components/shared/clay-card";

const REPORTS = [
  {
    href: "/reports/sales",
    icon: TrendingUp,
    title: "Sales Report",
    description: "Revenue, invoices and outstanding receivables.",
  },
  {
    href: "/reports/purchases",
    icon: TrendingDown,
    title: "Purchase Report",
    description: "Payables, purchases and supplier spend.",
  },
  {
    href: "/reports/profit",
    icon: BarChart3,
    title: "Profit Report",
    description: "Gross profit, COGS and per-product margins.",
  },
  {
    href: "/reports/inventory",
    icon: Package,
    title: "Inventory Report",
    description: "Stock value, low stock and out of stock.",
  },
  {
    href: "/reports/customers",
    icon: Users,
    title: "Customer Report",
    description: "Top customers and outstanding balances.",
  },
  {
    href: "/reports/suppliers",
    icon: Truck,
    title: "Supplier Report",
    description: "Payables and supplier purchase history.",
  },
];

export default function ReportsPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Reports"
        description="Business insights, exports and printable statements."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map((r) => {
          const Icon = r.icon;
          return (
            <Link key={r.href} href={r.href} className="block group">
              <ClayCard
                hover
                className="flex flex-col gap-4 h-full transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="h-11 w-11 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                </div>

                <div>
                  <div className="text-sm font-semibold text-foreground mb-1">
                    {r.title}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {r.description}
                  </p>
                </div>
              </ClayCard>
            </Link>
          );
        })}
      </div>
    </div>
  );
}