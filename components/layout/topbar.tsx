"use client";

import { Search, Bell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function Topbar() {
  return (
    <header className="clay m-4 rounded-2xl px-4 py-3 flex items-center gap-4">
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
        <button className="relative h-10 w-10 rounded-xl clay-subtle flex items-center justify-center hover:bg-white/[0.06] transition">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-primary glow-gold-sm" />
        </button>

        <div className="flex items-center gap-3 pl-3 border-l border-white/10">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold border border-primary/30">
              AD
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:block">
            <div className="text-sm font-medium">Admin</div>
            <div className="text-xs text-muted-foreground">Owner</div>
          </div>
        </div>
      </div>
    </header>
  );
}