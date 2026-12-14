"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Pencil,
  Plus,
  Repeat,
  Tag,
  Trash2,
} from "lucide-react";
import type { Debt } from "@/types/finance";
import { formatIDR, formatShortDate, getDaysUntilDue } from "@/lib/format";
import { SyncBadge } from "./SyncBadge";

interface DebtsViewProps {
  debts: Debt[];
  debtCategories: string[];
  onAddDebt: () => void;
  onEditDebt: (debt: Debt) => void;
  onSelectDebtForPayment: (debt: Debt) => void;
  onDeleteDebt: (id: string) => Promise<void>;
}

export function DebtsView({
  debts,
  debtCategories,
  onAddDebt,
  onEditDebt,
  onSelectDebtForPayment,
  onDeleteDebt,
}: DebtsViewProps) {
  const [activeTab, setActiveTab] = useState<"payable" | "receivable" | "paid">(
    "payable"
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Gabungkan kategori konfigurasi + kategori yang sudah ada di data hutang
  const availableCategories = useMemo(() => {
    const set = new Set<string>(debtCategories);
    for (const d of debts) {
      if (d.category) set.add(d.category);
    }
    return Array.from(set);
  }, [debtCategories, debts]);

  const categoryFilteredDebts = useMemo(() => {
    if (categoryFilter === "all") return debts;
    return debts.filter((d) => (d.category || "Pribadi") === categoryFilter);
  }, [debts, categoryFilter]);

  const { totalPayable, totalReceivable, totalMonthlyPayable } = useMemo(() => {
    let payable = 0;
    let receivable = 0;
    let monthlyPayable = 0;

    for (const d of categoryFilteredDebts) {
      if (d.status === "paid") continue;
      if (d.type === "payable") {
        payable += Number(d.remaining_amount);
        if (d.monthly_installment) {
          monthlyPayable += Number(d.monthly_installment);
        }
      } else {
        receivable += Number(d.remaining_amount);
      }
    }
    return {
      totalPayable: payable,
      totalReceivable: receivable,
      totalMonthlyPayable: monthlyPayable,
    };
  }, [categoryFilteredDebts]);

  const filtered = useMemo(() => {
    return categoryFilteredDebts
      .filter((d) => {
        if (activeTab === "paid") return d.status === "paid";
        return d.type === activeTab && d.status !== "paid";
      })
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [categoryFilteredDebts, activeTab]);

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Summary Header Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4">
        <div className="rounded-2xl border border-rose-200/70 bg-rose-50/70 p-3.5 lg:p-5">
          <p className="text-[11px] font-semibold text-rose-700 lg:text-xs">
            Total Sisa Hutang{" "}
            {categoryFilter !== "all" ? `(${categoryFilter})` : "Saya"}
          </p>
          <p className="mt-1 text-base font-extrabold text-rose-900 lg:text-2xl">
            {formatIDR(totalPayable)}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-3.5 lg:p-5">
          <p className="text-[11px] font-semibold text-emerald-700 lg:text-xs">
            Total Sisa Piutang{" "}
            {categoryFilter !== "all" ? `(${categoryFilter})` : ""}
          </p>
          <p className="mt-1 text-base font-extrabold text-emerald-900 lg:text-2xl">
            {formatIDR(totalReceivable)}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs md:col-span-1 lg:p-5">
          <p className="text-[11px] font-semibold text-slate-500 lg:text-xs">
            Estimasi Cicilan / Bulan{" "}
            {categoryFilter !== "all" ? `(${categoryFilter})` : ""}
          </p>
          <p className="mt-1 text-base font-extrabold text-slate-900 lg:text-2xl">
            {formatIDR(totalMonthlyPayable)}
          </p>
        </div>
      </div>

      {/* Category Filter Pills (Semua, Pribadi, Cafe, dll) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
            categoryFilter === "all"
              ? "bg-slate-900 text-white shadow-2xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          <span>Semua Kategori</span>
        </button>
        {availableCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              categoryFilter === cat
                ? "bg-emerald-600 text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Tag className="h-3 w-3" />
            <span>{cat}</span>
          </button>
        ))}
      </div>

      {/* Tabs + Tambah Button */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/70 p-1 text-xs font-semibold sm:w-80">
          <button
            type="button"
            onClick={() => setActiveTab("payable")}
            className={`rounded-lg py-1.5 transition-all ${
              activeTab === "payable"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            Hutang Saya
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("receivable")}
            className={`rounded-lg py-1.5 transition-all ${
              activeTab === "receivable"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            Piutang
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("paid")}
            className={`rounded-lg py-1.5 transition-all ${
              activeTab === "paid"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            Lunas
          </button>
        </div>

        <button
          type="button"
          onClick={onAddDebt}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Tambah Hutang / Piutang</span>
        </button>
      </div>

      {/* Debt Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-xs text-slate-400">
            Belum ada data pada kategori ini. Klik &quot;Tambah Hutang / Piutang&quot; untuk mulai mencatat.
          </div>
        ) : (
          filtered.map((debt) => {
            const paid = Math.max(0, debt.initial_amount - debt.remaining_amount);
            const pct = Math.min(
              100,
              Math.round((paid / debt.initial_amount) * 100)
            );
            const days = getDaysUntilDue(debt.due_date);
            const paidCount = debt.debt_payments?.length || 0;
            const monthlyTarget = debt.monthly_installment
              ? Number(debt.monthly_installment)
              : 0;
            const shortfallTotal =
              monthlyTarget > 0 && debt.status !== "paid"
                ? (debt.debt_payments || []).reduce((sum, p) => {
                    const diff = monthlyTarget - Number(p.amount_paid);
                    return diff > 0 ? sum + diff : sum;
                  }, 0)
                : 0;

            return (
              <div
                key={debt.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {debt.person_name}
                        </h3>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200/80">
                          <Tag className="h-2.5 w-2.5 text-slate-500" />
                          {debt.category || "Pribadi"}
                        </span>
                        <SyncBadge status={debt.sync_status} compact />
                      </div>
                      {debt.notes && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {debt.notes}
                        </p>
                      )}
                    </div>

                    {/* Edit & Delete CRUD Actions */}
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditDebt(debt)}
                        aria-label="Edit hutang"
                        title="Edit hutang/piutang"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Hapus catatan ${debt.person_name} beserta riwayat cicilannya?`
                            )
                          ) {
                            onDeleteDebt(debt.id);
                          }
                        }}
                        aria-label="Hapus catatan hutang"
                        title="Hapus hutang/piutang"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">
                        Sisa Tagihan
                      </p>
                      <p className="text-lg font-extrabold text-slate-900">
                        {formatIDR(debt.remaining_amount)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400">Nominal Awal</p>
                      <p className="text-xs font-semibold text-slate-600">
                        {formatIDR(debt.initial_amount)}
                      </p>
                    </div>
                  </div>

                  {/* Info Total Cicilan, Cicilan/Bulan, dan Sudah Dicicil Berapa Kali */}
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                    <div>
                      <p className="text-[10px] text-slate-400">Cicilan / Bulan</p>
                      <p className="font-bold text-slate-800">
                        {debt.monthly_installment
                          ? formatIDR(debt.monthly_installment)
                          : "-"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400">Total Cicilan</p>
                      <p className="font-bold text-slate-800">
                        {debt.total_installments
                          ? `${debt.total_installments}x`
                          : "Fleksibel"}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between border-t border-slate-200/70 pt-1.5">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Repeat className="h-3 w-3 text-emerald-600" />
                        {debt.total_installments
                          ? `Sudah dicicil ${paidCount} dari ${debt.total_installments} kali`
                          : `Sudah dicicil ${paidCount} kali`}
                      </span>
                      <span className="font-semibold text-emerald-700">
                        {pct}%
                      </span>
                    </div>
                    {shortfallTotal > 0 && (
                      <div className="col-span-2 flex items-center gap-1.5 rounded-lg bg-amber-100/80 px-2 py-1 text-[10px] font-bold text-amber-900">
                        <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" />
                        <span>
                          Kurang bayar cicilan: {formatIDR(shortfallTotal)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        debt.status === "paid"
                          ? "bg-emerald-500"
                          : debt.type === "payable"
                          ? "bg-rose-500"
                          : "bg-sky-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    {debt.status === "paid" ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Lunas
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          days <= 7 ? "text-amber-700" : "text-slate-500"
                        }`}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        {formatShortDate(debt.due_date)}
                        {days < 0
                          ? ` (Telat ${Math.abs(days)}h)`
                          : days <= 7
                          ? ` (${days === 0 ? "Hari ini" : `${days}h lagi`})`
                          : ""}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDebtForPayment(debt)}
                    className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {debt.status === "paid" ? "Riwayat" : "Catat Cicilan"}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
