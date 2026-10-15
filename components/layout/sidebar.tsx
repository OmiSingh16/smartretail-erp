"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  Warehouse,
  Users,
  Truck,
  BarChart3,
  Settings,
  FolderTree,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "POS Billing", href: "/pos", icon: ShoppingCart },
  { label: "Sales", href: "/sales", icon: Receipt },
  { label: "Products", href: "/products", icon: Package },
  { label: "Categories", href: "/categories", icon: FolderTree },
  { label: "Inventory", href: "/inventory", icon: Warehouse },
  { label: "Purchases", href: "/purchases", icon: ClipboardList },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Suppliers", href: "/suppliers", icon: Truck },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="clay hidden md:flex w-64 shrink-0 flex-col rounded-2xl m-4 mr-0 p-4">
      {/* Brand */}
      <div className="flex items-center gap-3 px-3 py-4 mb-4">
        <div className="h-9 w-9 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center glow-gold-sm">
          <span className="text-primary font-semibold text-sm">SR</span>
        </div>
        <div>
          <div className="text-sm font-semibold text-foreground">
            SmartRetail
          </div>
          <div className="text-xs text-muted-foreground">ERP · V1</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
                active
                  ? "clay-pressed text-foreground font-medium"
                  : "text-muted-foreground hover:bg-white/[0.03] hover:text-foreground border border-transparent"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-primary" : "text-current"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 pt-4 border-t border-white/5 text-xs text-muted-foreground">
        v0.1.0 · Phase 5
      </div>
    </aside>
  );
}