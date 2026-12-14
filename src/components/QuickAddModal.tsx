"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  ACCOUNT_LABELS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type AccountType,
  type DebtType,
  type TransactionType,
} from "@/types/finance";
import { getTodayISO } from "@/lib/format";

export interface NewTransactionInput {
  date: string;
  type: TransactionType;
  category: string;
  amount: number;
  account: AccountType;
  notes: string;
}

export interface NewDebtInput {
  type: DebtType;
  person_name: string;
  initial_amount: number;
  total_installments: number | null;
  monthly_installment: number | null;
  due_date: string;
  notes: string;
}

interface QuickAddModalProps {
  open: boolean;
  initialTab?: "expense" | "income" | "debt";
  onClose: () => void;
  onSaveTransaction: (input: NewTransactionInput) => Promise<void>;
  onSaveDebt: (input: NewDebtInput) => Promise<void>;
}

const QUICK_AMOUNTS = [10000, 50000, 100000, 500000];

export function QuickAddModal({
  open,
  initialTab = "expense",
  onClose,
  onSaveTransaction,
  onSaveDebt,
}: QuickAddModalProps) {
  const [tab, setTab] = useState<"expense" | "income" | "debt">(initialTab);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [account, setAccount] = useState<AccountType>("ewallet");
  const [notes, setNotes] = useState("");

  // Debt-specific fields
  const [debtType, setDebtType] = useState<DebtType>("payable");
  const [personName, setPersonName] = useState("");
  const [totalInstallments, setTotalInstallments] = useState("");
  const [monthlyInstallment, setMonthlyInstallment] = useState("");
  const [monthlyEditedManually, setMonthlyEditedManually] = useState(false);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      if (initialTab === "income") setCategory(INCOME_CATEGORIES[0]);
      else if (initialTab === "expense") setCategory(EXPENSE_CATEGORIES[0]);
    }
  }, [open, initialTab]);

  // Auto-hitung cicilan per bulan jika nominal & total cicilan diisi
  useEffect(() => {
    if (tab !== "debt" || monthlyEditedManually) return;
    const amt = Number(amount.replace(/\D/g, ""));
    const tenor = Number(totalInstallments.replace(/\D/g, ""));
    if (amt > 0 && tenor > 0) {
      setMonthlyInstallment(String(Math.ceil(amt / tenor)));
    } else if (!tenor) {
      setMonthlyInstallment("");
    }
  }, [amount, totalInstallments, tab, monthlyEditedManually]);

  if (!open) return null;

  const categories =
    tab === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTabSwitch(nextTab: "expense" | "income" | "debt") {
    setTab(nextTab);
    if (nextTab === "income") {
      setCategory(INCOME_CATEGORIES[0]);
    } else if (nextTab === "expense") {
      setCategory(EXPENSE_CATEGORIES[0]);
    }
  }

  function addQuickAmount(delta: number) {
    const current = Number(amount.replace(/\D/g, "")) || 0;
    setAmount(String(current + delta));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/\D/g, ""));
    if (!numericAmount || numericAmount <= 0) return;

    setSubmitting(true);
    try {
      if (tab === "debt") {
        if (!personName.trim()) return;
        const tenorNum = Number(totalInstallments.replace(/\D/g, ""));
        const monthlyNum = Number(monthlyInstallment.replace(/\D/g, ""));
        await onSaveDebt({
          type: debtType,
          person_name: personName.trim(),
          initial_amount: numericAmount,
          total_installments: tenorNum > 0 ? tenorNum : null,
          monthly_installment: monthlyNum > 0 ? monthlyNum : null,
          due_date: dueDate,
          notes: notes.trim(),
        });
      } else {
        await onSaveTransaction({
          date,
          type: tab,
          category,
          amount: numericAmount,
          account,
          notes: notes.trim(),
        });
      }
      setAmount("");
      setNotes("");
      setPersonName("");
      setTotalInstallments("");
      setMonthlyInstallment("");
      setMonthlyEditedManually(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-[480px] rounded-t-3xl bg-white p-5 pb-7 shadow-2xl max-h-[92dvh] overflow-y-auto sm:max-w-lg sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Catat Cepat</h2>
            <p className="text-xs text-slate-500">
              Simpan ke PostgreSQL &amp; auto-sync ke Google Sheets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3-way Type Switcher */}
        <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => handleTabSwitch("expense")}
            className={`rounded-xl py-2 transition-all ${
              tab === "expense"
                ? "bg-rose-600 text-white shadow-xs"
                : "text-slate-600"
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("income")}
            className={`rounded-xl py-2 transition-all ${
              tab === "income"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600"
            }`}
          >
            Pemasukan
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("debt")}
            className={`rounded-xl py-2 transition-all ${
              tab === "debt"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600"
            }`}
          >
            Hutang/Piutang
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nominal Input */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              {tab === "debt" ? "Total Nominal Hutang / Piutang (Rp)" : "Nominal (Rp)"}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400">
                Rp
              </span>
              <input
                type="number"
                inputMode="numeric"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-xl font-bold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => addQuickAmount(val)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  +{val / 1000}rb
                </button>
              ))}
            </div>
          </div>

          {tab === "debt" ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDebtType("payable")}
                  className={`rounded-xl border py-2.5 text-xs font-semibold ${
                    debtType === "payable"
                      ? "border-rose-500 bg-rose-50 text-rose-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  Hutang Saya (Payable)
                </button>
                <button
                  type="button"
                  onClick={() => setDebtType("receivable")}
                  className={`rounded-xl border py-2.5 text-xs font-semibold ${
                    debtType === "receivable"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  Piutang (Receivable)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nama Pihak
                  </label>
                  <input
                    type="text"
                    required
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    placeholder="cth. Budi / Bank / Leasing"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Total Cicilan (Tenor) & Cicilan per Bulan */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Total Cicilan (Kali/Bulan)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={360}
                    value={totalInstallments}
                    onChange={(e) => {
                      setTotalInstallments(e.target.value);
                      setMonthlyEditedManually(false);
                    }}
                    placeholder="cth. 12"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Cicilan / Bulan (Rp)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={monthlyInstallment}
                    onChange={(e) => {
                      setMonthlyInstallment(e.target.value);
                      setMonthlyEditedManually(true);
                    }}
                    placeholder="Otomatis / manual"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Category Chips */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Kategori
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                        category === cat
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Account + Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Akun
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(["cash", "bank", "ewallet"] as AccountType[]).map(
                      (acc) => (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => setAccount(acc)}
                          className={`rounded-xl border py-2 text-[11px] font-semibold ${
                            account === acc
                              ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 text-slate-600"
                          }`}
                        >
                          {ACCOUNT_LABELS[acc]}
                        </button>
                      )
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
            </>
          )}

          {/* Notes */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tambahkan keterangan singkat..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting
              ? "Menyimpan..."
              : tab === "debt"
              ? "Simpan Hutang / Piutang"
              : "Simpan Transaksi"}
          </button>
        </form>
      </div>
    </div>
  );
}
