"use client";

import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Trash2 } from "lucide-react";
import type { Debt } from "@/types/finance";
import { formatIDR, formatShortDate, getDaysUntilDue } from "@/lib/format";
import { SyncBadge } from "./SyncBadge";

interface DebtsViewProps {
  debts: Debt[];
  onSelectDebtForPayment: (debt: Debt) => void;
  onDeleteDebt: (id: string) => Promise<void>;
}

export function DebtsView({
  debts,
  onSelectDebtForPayment,
  onDeleteDebt,
}: DebtsViewProps) {
  const [activeTab, setActiveTab] = useState<"payable" | "receivable" | "paid">(
    "payable"
  );

  const { totalPayable, totalReceivable } = useMemo(() => {
    let payable = 0;
    let receivable = 0;
    for (const d of debts) {
      if (d.status === "paid") continue;
      if (d.type === "payable") payable += Number(d.remaining_amount);
      else receivable += Number(d.remaining_amount);
    }
    return { totalPayable: payable, totalReceivable: receivable };
  }, [debts]);

  const filtered = useMemo(() => {
    return debts
      .filter((d) => {
        if (activeTab === "paid") return d.status === "paid";
        return d.type === activeTab && d.status !== "paid";
      })
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [debts, activeTab]);

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Summary Header Cards */}
      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        <div className="rounded-2xl border border-rose-200/70 bg-rose-50/70 p-3.5 lg:p-5">
          <p className="text-[11px] font-semibold text-rose-700 lg:text-xs">
            Total Sisa Hutang Saya
          </p>
          <p className="mt-1 text-base font-extrabold text-rose-900 lg:text-2xl">
            {formatIDR(totalPayable)}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-3.5 lg:p-5">
          <p className="text-[11px] font-semibold text-emerald-700 lg:text-xs">
            Total Sisa Piutang
          </p>
          <p className="mt-1 text-base font-extrabold text-emerald-900 lg:text-2xl">
            {formatIDR(totalReceivable)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/70 p-1 text-xs font-semibold md:max-w-md">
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

      {/* Debt Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-xs text-slate-400">
            Belum ada data pada kategori ini.
          </div>
        ) : (
          filtered.map((debt) => {
            const paid = debt.initial_amount - debt.remaining_amount;
            const pct = Math.min(
              100,
              Math.round((paid / debt.initial_amount) * 100)
            );
            const days = getDaysUntilDue(debt.due_date);

            return (
              <div
                key={debt.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold text-slate-900">
                        {debt.person_name}
                      </h3>
                      <SyncBadge status={debt.sync_status} compact />
                    </div>
                    {debt.notes && (
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {debt.notes}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteDebt(debt.id)}
                    aria-label="Hapus catatan hutang"
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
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

                <div className="mt-3 flex items-center justify-between">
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
