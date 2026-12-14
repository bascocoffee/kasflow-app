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

/**
 * Mobile Navigation:
 * - Top Tab Bar (di bawah header) agar tidak tertimpa badge "Powered by Netlify" di pojok kanan bawah.
 * - Floating Action Button (+) ditempatkan di pojok kiri bawah agar tetap mudah dijangkau jempol.
 */
export function BottomNav({
  activeTab,
  onTabChange,
  onQuickAdd,
  pendingSyncCount,
  urgentDebtCount,
}: BottomNavProps) {
  const tabs: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: "rose" | "amber";
  }[] = [
    { id: "dashboard", label: "Beranda", icon: LayoutDashboard },
    { id: "transactions", label: "Mutasi", icon: ArrowLeftRight },
    {
      id: "debts",
      label: "Hutang",
      icon: HandCoins,
      badge: urgentDebtCount,
      badgeTone: "rose",
    },
    {
      id: "sync",
      label: "Sync",
      icon: CloudCog,
      badge: pendingSyncCount,
      badgeTone: "amber",
    },
  ];

  return (
    <>
      {/* Mobile Top Tab Navigation */}
      <nav className="sticky top-[57px] z-30 border-b border-slate-200/80 bg-white/95 px-2 py-1.5 backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-4 gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white ${
                      tab.badgeTone === "rose" ? "bg-rose-500" : "bg-amber-500"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Floating Action Button (+) di pojok KIRI bawah (aman dari badge pojok kanan bawah) */}
      <button
        type="button"
        onClick={onQuickAdd}
        aria-label="Catat Cepat"
        className="fixed bottom-5 left-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/35 ring-4 ring-white transition-transform hover:bg-emerald-700 active:scale-95 lg:hidden"
      >
        <Plus className="h-7 w-7 stroke-[2.5]" />
      </button>
    </>
  );
}
