"use client";

import { useMemo, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  ACCOUNT_LABELS,
  type Debt,
  type Transaction,
  type TransactionType,
} from "@/types/finance";
import {
  exportReportToExcel,
  exportTransactionsToCSV,
  formatIDR,
  formatShortDate,
} from "@/lib/format";
import { SyncBadge } from "./SyncBadge";

interface TransactionsViewProps {
  transactions: Transaction[];
  debts: Debt[];
  syncingAll: boolean;
  onResyncAll: () => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
}

export function TransactionsView({
  transactions,
  debts,
  syncingAll,
  onResyncAll,
  onDeleteTransaction,
}: TransactionsViewProps) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        tx.category.toLowerCase().includes(q) ||
        tx.notes.toLowerCase().includes(q) ||
        ACCOUNT_LABELS[tx.account].toLowerCase().includes(q)
      );
    });
  }, [transactions, query, typeFilter]);

  const pendingCount = transactions.filter(
    (t) => t.sync_status !== "synced"
  ).length;

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Sync & Export Action Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs md:flex-row md:items-center md:justify-between lg:p-4">
        <button
          type="button"
          onClick={onResyncAll}
          disabled={syncingAll}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 md:w-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${syncingAll ? "animate-spin" : ""}`}
          />
          <span>
            {syncingAll
              ? "Menyinkronkan ke Google Sheets..."
              : `Sync Ulang ke Google Sheets${
                  pendingCount > 0 ? ` (${pendingCount} tertunda)` : ""
                }`}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2 md:flex">
          <button
            type="button"
            onClick={() => exportTransactionsToCSV(transactions)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportToExcel(transactions, debts)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kategori, catatan, atau akun..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-xs text-slate-900 outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/70 p-1 text-xs font-semibold md:w-72">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "income", label: "Pemasukan" },
              { id: "expense", label: "Pengeluaran" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypeFilter(item.id)}
              className={`rounded-lg py-1.5 transition-all ${
                typeFilter === item.id
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-400">
          Tidak ada transaksi yang cocok.
        </div>
      ) : (
        <>
          {/* Mobile Card List (< md) */}
          <div className="space-y-2 md:hidden">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900">
                      {tx.category}
                    </span>
                    <SyncBadge status={tx.sync_status} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {formatShortDate(tx.date)} • {ACCOUNT_LABELS[tx.account]}
                  </p>
                  {tx.notes && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {tx.notes}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-xs font-bold ${
                      tx.type === "income"
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatIDR(tx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTransaction(tx.id)}
                    aria-label="Hapus transaksi"
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Data Table (>= md) */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Kategori &amp; Catatan</th>
                  <th className="px-4 py-3">Akun</th>
                  <th className="px-4 py-3">Status Sync</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-600">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{tx.category}</p>
                      {tx.notes && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {tx.notes}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">
                        {ACCOUNT_LABELS[tx.account]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <SyncBadge status={tx.sync_status} />
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right text-sm font-bold ${
                        tx.type === "income"
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatIDR(tx.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx.id)}
                        aria-label="Hapus transaksi"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
