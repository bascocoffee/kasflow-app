"use client";

import {
  ArrowLeftRight,
  CloudCog,
  HandCoins,
  LayoutDashboard,
  Plus,
} from "lucide-react";

export type NavTab = "dashboard" | "transactions" | "debts" | "sync";

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onQuickAdd: () => void;
  pendingSyncCount: number;
  urgentDebtCount: number;
}

export function BottomNav({
  activeTab,
  onTabChange,
  onQuickAdd,
  pendingSyncCount,
  urgentDebtCount,
}: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden">
      <div className="relative mx-auto grid max-w-[540px] grid-cols-5 items-center px-2 pb-2 pt-1.5">
        <button
          type="button"
          onClick={() => onTabChange("dashboard")}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
            activeTab === "dashboard"
              ? "text-emerald-600"
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("transactions")}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
            activeTab === "transactions"
              ? "text-emerald-600"
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <ArrowLeftRight className="h-5 w-5" />
          <span>Mutasi</span>
        </button>

        {/* Center Floating Action Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label="Catat Cepat"
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/35 ring-4 ring-white transition-transform active:scale-95 hover:bg-emerald-700"
          >
            <Plus className="h-7 w-7 stroke-[2.5]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onTabChange("debts")}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
            activeTab === "debts"
              ? "text-emerald-600"
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <div className="relative">
            <HandCoins className="h-5 w-5" />
            {urgentDebtCount > 0 && (
              <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {urgentDebtCount}
              </span>
            )}
          </div>
          <span>Hutang</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("sync")}
          className={`relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
            activeTab === "sync"
              ? "text-emerald-600"
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <div className="relative">
            <CloudCog className="h-5 w-5" />
            {pendingSyncCount > 0 && (
              <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white">
                {pendingSyncCount}
              </span>
            )}
          </div>
          <span>Sync</span>
        </button>
      </div>
    </nav>
  );
}
