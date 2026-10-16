"use client";

import { Search, Bell, LogOut } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MobileSidebar } from "./mobile-sidebar";
import { logoutAction } from "@/app/auth/actions";

export function Topbar() {
  const [loggingOut, setLoggingOut] = useState(false);
  const [, startTransition] = useTransition();

  const handleLogout = () => {
    setLoggingOut(true);
    startTransition(async () => {
      try {
        await logoutAction();
      } catch (err) {
        const digest = (err as { digest?: string })?.digest;
        if (
          typeof digest === "string" &&
          digest.startsWith("NEXT_REDIRECT")
        ) {
          return;
        }
        toast.error("Could not log out");
        setLoggingOut(false);
      }
    });
  };

  return (
    <header className="clay m-4 rounded-2xl px-4 py-3 flex items-center gap-3">
      {/* Mobile hamburger */}
      <MobileSidebar />

      {/* Search */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
        <Input
          placeholder="Search anything..."
          className="clay-subtle pl-9 h-10 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Notifications */}
        <button
          type="button"
          className="relative h-10 w-10 rounded-xl clay-subtle flex items-center justify-center hover:bg-white/[0.06] transition"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4 text-muted-foreground" />
          <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-primary glow-gold-sm" />
        </button>

        {/* Avatar (hidden name on mobile) */}
        <div className="flex items-center gap-3 md:pl-3 md:border-l md:border-white/10">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold border border-primary/30">
              AD
            </AvatarFallback>
          </Avatar>
          <div className="hidden md:block">
            <div className="text-sm font-medium">Admin</div>
            <div className="text-xs text-muted-foreground">Owner</div>
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Log out"
          className="h-10 px-3 rounded-xl clay-subtle flex items-center gap-2 hover:bg-destructive/10 hover:text-destructive transition-colors text-sm font-medium disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden md:inline">
            {loggingOut ? "..." : "Logout"}
          </span>
        </button>
      </div>
    </header>
  );
}