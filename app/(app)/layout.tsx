import { Suspense } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

function SidebarFallback() {
  return (
    <aside className="clay hidden md:flex w-64 shrink-0 flex-col rounded-2xl m-4 mr-0 p-4">
      <div className="h-9 w-9 rounded-xl bg-primary/20 border border-primary/30" />
    </aside>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar />
      </Suspense>
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto  px-4 pb-4 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}