"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Debt, DebtType } from "@/types/finance";
import { DEBT_CATEGORIES } from "@/types/finance";
import { formatIDR } from "@/lib/format";

export interface UpdateDebtInput {
  id: string;
  type: DebtType;
  category: string;
  person_name: string;
  initial_amount: number;
  total_installments: number | null;
  monthly_installment: number | null;
  due_date: string;
  notes: string;
}

interface EditDebtModalProps {
  debt: Debt | null;
  debtCategories: string[];
  onClose: () => void;
  onSaveEdit: (input: UpdateDebtInput) => Promise<void>;
}

export function EditDebtModal({
  debt,
  debtCategories,
  onClose,
  onSaveEdit,
}: EditDebtModalProps) {
  const [type, setType] = useState<DebtType>("payable");
  const [category, setCategory] = useState<string>(DEBT_CATEGORIES[0]);
  const [personName, setPersonName] = useState("");
  const [initialAmount, setInitialAmount] = useState("");
  const [totalInstallments, setTotalInstallments] = useState("");
  const [monthlyInstallment, setMonthlyInstallment] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (debt) {
      setType(debt.type);
      setCategory(debt.category || "Pribadi");
      setPersonName(debt.person_name);
      setInitialAmount(String(debt.initial_amount));
      setTotalInstallments(
        debt.total_installments ? String(debt.total_installments) : ""
      );
      setMonthlyInstallment(
        debt.monthly_installment ? String(debt.monthly_installment) : ""
      );
      setDueDate(debt.due_date);
      setNotes(debt.notes || "");
    }
  }, [debt]);

  if (!debt) return null;

  const alreadyPaid = Math.max(0, debt.initial_amount - debt.remaining_amount);

  function autoCalcMonthly() {
    const amt = Number(initialAmount.replace(/\D/g, ""));
    const tenor = Number(totalInstallments.replace(/\D/g, ""));
    if (amt > 0 && tenor > 0) {
      setMonthlyInstallment(String(Math.ceil(amt / tenor)));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!debt) return;
    const amt = Number(initialAmount.replace(/\D/g, ""));
    if (!amt || amt <= 0 || !personName.trim()) return;

    const tenorNum = Number(totalInstallments.replace(/\D/g, ""));
    const monthlyNum = Number(monthlyInstallment.replace(/\D/g, ""));

    setSubmitting(true);
    try {
      await onSaveEdit({
        id: debt.id,
        type,
        category: category || "Pribadi",
        person_name: personName.trim(),
        initial_amount: amt,
        total_installments: tenorNum > 0 ? tenorNum : null,
        monthly_installment: monthlyNum > 0 ? monthlyNum : null,
        due_date: dueDate,
        notes: notes.trim(),
      });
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
            <h2 className="text-base font-bold text-slate-900">
              Edit Hutang / Piutang
            </h2>
            <p className="text-xs text-slate-500">
              Sisa tagihan akan otomatis disesuaikan dengan cicilan terbayar (
              {formatIDR(alreadyPaid)})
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType("payable")}
              className={`rounded-xl border py-2.5 text-xs font-semibold ${
                type === "payable"
                  ? "border-rose-500 bg-rose-50 text-rose-700"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              Hutang Saya (Payable)
            </button>
            <button
              type="button"
              onClick={() => setType("receivable")}
              className={`rounded-xl border py-2.5 text-xs font-semibold ${
                type === "receivable"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              Piutang (Receivable)
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Kategori Hutang / Piutang
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(debtCategories.includes(category)
                ? debtCategories
                : [...debtCategories, category]
              ).map((cat) => (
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

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Total Nominal Awal (Rp)
            </label>
            <input
              type="number"
              inputMode="numeric"
              required
              min={1}
              value={initialAmount}
              onChange={(e) => setInitialAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-lg font-bold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2">
            <div className="grid grid-cols-2 gap-3">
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
                  onChange={(e) => setTotalInstallments(e.target.value)}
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
                  onChange={(e) => setMonthlyInstallment(e.target.value)}
                  placeholder="Nominal bulanan"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            {totalInstallments && initialAmount && (
              <button
                type="button"
                onClick={autoCalcMonthly}
                className="text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                Hitung otomatis cicilan/bulan (Total ÷ {totalInstallments})
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Catatan
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keterangan tambahan..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>
      </div>
    </div>
  );
}
