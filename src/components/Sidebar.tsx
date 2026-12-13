"use client";

import {
  ArrowLeftRight,
  CloudCog,
  HandCoins,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";
import type { NavTab } from "./BottomNav";

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onQuickAdd: () => void;
  onResyncAll: () => void;
  onSignOut: () => void;
  syncingAll: boolean;
  pendingSyncCount: number;
  urgentDebtCount: number;
  userEmail: string;
}

export function Sidebar({
  activeTab,
  onTabChange,
  onQuickAdd,
  onResyncAll,
  onSignOut,
  syncingAll,
  pendingSyncCount,
  urgentDebtCount,
  userEmail,
}: SidebarProps) {
  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: "rose" | "amber";
  }[] = [
    { id: "dashboard", label: "Beranda", icon: LayoutDashboard },
    { id: "transactions", label: "Mutasi & Laporan", icon: ArrowLeftRight },
    {
      id: "debts",
      label: "Hutang & Piutang",
      icon: HandCoins,
      badge: urgentDebtCount,
      badgeTone: "rose",
    },
    {
      id: "sync",
      label: "Sync & Pengaturan",
      icon: CloudCog,
      badge: pendingSyncCount,
      badgeTone: "amber",
    },
  ];

  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white lg:sticky lg:top-0 lg:h-dvh">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-sm">
          <Wallet className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-extrabold tracking-tight text-slate-900">
            KasFlow
          </h1>
          <p className="truncate text-[11px] font-medium text-slate-500">
            {userEmail}
          </p>
        </div>
      </div>

      {/* Primary Quick Add CTA */}
      <div className="px-4 pt-5 pb-3">
        <button
          type="button"
          onClick={onQuickAdd}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Catat Cepat</span>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 px-3 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    item.badgeTone === "rose"
                      ? "bg-rose-500 text-white"
                      : "bg-amber-500 text-white"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Sync & Logout */}
      <div className="space-y-2 border-t border-slate-100 p-4">
        <button
          type="button"
          onClick={onResyncAll}
          disabled={syncingAll}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-emerald-600 ${
              syncingAll ? "animate-spin" : ""
            }`}
          />
          <span>
            {syncingAll
              ? "Menyinkronkan..."
              : pendingSyncCount > 0
              ? `Sync ${pendingSyncCount} Tertunda`
              : "Sheets Tersinkron"}
          </span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </aside>
  );
}
