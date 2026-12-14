"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  History,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import {
  ACCOUNT_LABELS,
  type AccountType,
  type Debt,
} from "@/types/finance";
import { formatIDR, formatShortDate, getTodayISO } from "@/lib/format";

export interface InstallmentInput {
  debt_id: string;
  amount_paid: number;
  payment_date: string;
  notes: string;
  recordInCashflow: boolean;
  account: AccountType;
}

export interface UpdateInstallmentInput {
  debt_id: string;
  payment_id: string;
  amount_paid: number;
  payment_date: string;
  notes: string;
}

interface InstallmentModalProps {
  debt: Debt | null;
  onClose: () => void;
  onSubmitPayment: (input: InstallmentInput) => Promise<void>;
  onUpdatePayment: (input: UpdateInstallmentInput) => Promise<void>;
  onDeletePayment: (debtId: string, paymentId: string) => Promise<void>;
}

export function InstallmentModal({
  debt,
  onClose,
  onSubmitPayment,
  onUpdatePayment,
  onDeletePayment,
}: InstallmentModalProps) {
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [notes, setNotes] = useState("");
  const [recordInCashflow, setRecordInCashflow] = useState(true);
  const [account, setAccount] = useState<AccountType>("bank");
  const [submitting, setSubmitting] = useState(false);

  // Inline edit state untuk riwayat cicilan
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Urutkan riwayat kronologis agar Cicilan #1 = paling awal, lalu tampilkan terbaru di atas
  const orderedPayments = useMemo(() => {
    const list = [...(debt?.debt_payments || [])];
    list.sort((a, b) => {
      const cmp = a.payment_date.localeCompare(b.payment_date);
      if (cmp !== 0) return cmp;
      return a.created_at.localeCompare(b.created_at);
    });
    return list.map((p, idx) => ({ ...p, sequence: idx + 1 })).reverse();
  }, [debt?.debt_payments]);

  if (!debt) return null;

  const paidSoFar = Math.max(0, debt.initial_amount - debt.remaining_amount);
  const progressPct = Math.min(
    100,
    Math.round((paidSoFar / debt.initial_amount) * 100)
  );
  const paidCount = debt.debt_payments?.length || 0;
  const monthlyTarget = debt.monthly_installment
    ? Number(debt.monthly_installment)
    : 0;

  // Hitung riwayat cicilan yang kurang dari cicilan per bulan (cicilan_perbulan - pembayaran)
  const underpaidItems =
    monthlyTarget > 0
      ? orderedPayments
          .map((p) => ({
            ...p,
            shortfall: Math.max(0, monthlyTarget - Number(p.amount_paid)),
          }))
          .filter((p) => p.shortfall > 0)
      : [];

  const totalShortfall = underpaidItems.reduce(
    (sum, item) => sum + item.shortfall,
    0
  );

  // Live check nominal yang sedang diketik user
  const typedAmount = Number(amountPaid.replace(/\D/g, "")) || 0;
  const liveShortfall =
    monthlyTarget > 0 &&
    typedAmount > 0 &&
    typedAmount < monthlyTarget &&
    typedAmount < debt.remaining_amount
      ? monthlyTarget - typedAmount
      : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!debt) return;
    const val = Number(amountPaid.replace(/\D/g, ""));
    if (!val || val <= 0) return;

    const cappedAmount = Math.min(val, debt.remaining_amount);
    setSubmitting(true);
    try {
      await onSubmitPayment({
        debt_id: debt.id,
        amount_paid: cappedAmount,
        payment_date: paymentDate,
        notes: notes.trim(),
        recordInCashflow,
        account,
      });
      setAmountPaid("");
      setNotes("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  function startEditPayment(p: {
    id: string;
    amount_paid: number;
    payment_date: string;
    notes: string;
  }) {
    setEditingPaymentId(p.id);
    setEditAmount(String(p.amount_paid));
    setEditDate(p.payment_date);
    setEditNotes(p.notes || "");
  }

  async function handleSaveEditPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!debt || !editingPaymentId) return;
    const val = Number(editAmount.replace(/\D/g, ""));
    if (!val || val <= 0) return;

    setSavingEdit(true);
    try {
      await onUpdatePayment({
        debt_id: debt.id,
        payment_id: editingPaymentId,
        amount_paid: val,
        payment_date: editDate,
        notes: editNotes.trim(),
      });
      setEditingPaymentId(null);
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-[480px] rounded-t-3xl bg-white p-5 pb-7 shadow-2xl max-h-[92dvh] overflow-y-auto sm:max-w-lg sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                debt.type === "payable"
                  ? "bg-rose-100 text-rose-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {debt.type === "payable" ? "Bayar Hutang" : "Terima Piutang"}
            </span>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              {debt.person_name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Summary */}
        <div className="mb-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Sisa Tagihan</span>
            <span>
              {debt.total_installments
                ? `Cicilan ${paidCount}/${debt.total_installments}x (${progressPct}%)`
                : `Sudah dicicil ${paidCount}x (${progressPct}%)`}
            </span>
          </div>
          <p className="mt-0.5 text-xl font-extrabold text-slate-900">
            {formatIDR(debt.remaining_amount)}
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-1 text-[11px] text-slate-500">
            <span>Awal: {formatIDR(debt.initial_amount)}</span>
            {debt.monthly_installment && (
              <span>Per bln: {formatIDR(debt.monthly_installment)}</span>
            )}
            <span>Jatuh tempo: {formatShortDate(debt.due_date)}</span>
          </div>
        </div>

        {/* Notifikasi Kekurangan dari Riwayat Cicilan */}
        {debt.status !== "paid" && totalShortfall > 0 && (
          <div className="mb-4 flex items-start justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">
                  Kekurangan Cicilan: {formatIDR(totalShortfall)}
                </p>
                <p className="mt-0.5 text-[11px] text-amber-800">
                  {underpaidItems.length} pembayaran masih di bawah cicilan
                  bulanan ({formatIDR(monthlyTarget)}).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setAmountPaid(
                  String(Math.min(totalShortfall, debt.remaining_amount))
                )
              }
              className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
            >
              Isi Kurangnya
            </button>
          </div>
        )}

        {debt.status !== "paid" ? (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                <label className="text-xs font-semibold text-slate-700">
                  Nominal Cicilan ke-{paidCount + 1} (Rp)
                </label>
                <div className="flex gap-1.5">
                  {debt.monthly_installment && (
                    <button
                      type="button"
                      onClick={() =>
                        setAmountPaid(
                          String(
                            Math.min(
                              debt.monthly_installment!,
                              debt.remaining_amount
                            )
                          )
                        )
                      }
                      className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-200"
                    >
                      1 Bln
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setAmountPaid(
                        String(Math.ceil(debt.remaining_amount / 2))
                      )
                    }
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmountPaid(String(debt.remaining_amount))}
                    className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-200"
                  >
                    Lunasi Semua
                  </button>
                </div>
              </div>
              <input
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={debt.remaining_amount}
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder={`Maks. ${debt.remaining_amount}`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-lg font-bold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
              />
              {liveShortfall > 0 && (
                <p className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 border border-amber-200/80">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    Kurang {formatIDR(liveShortfall)} dari cicilan per bulan (
                    {formatIDR(monthlyTarget)})
                  </span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal Bayar
                </label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={`Cicilan ke-${paidCount + 1}`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Auto-record to cashflow */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={recordInCashflow}
                  onChange={(e) => setRecordInCashflow(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span>
                  Catat otomatis ke Arus Kas (
                  {debt.type === "payable" ? "Pengeluaran" : "Pemasukan"})
                </span>
              </label>

              {recordInCashflow && (
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {(["cash", "bank", "ewallet"] as AccountType[]).map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => setAccount(acc)}
                      className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                        account === acc
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {ACCOUNT_LABELS[acc]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? "Memproses..." : "Simpan Pembayaran Cicilan"}
            </button>
          </form>
        ) : (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 py-3 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            <span>Tagihan ini sudah LUNAS ({paidCount}x cicilan)</span>
          </div>
        )}

        {/* Payment History */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <History className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Riwayat Cicilan ({paidCount}
              {debt.total_installments ? ` / ${debt.total_installments}` : ""}x)
            </span>
          </div>
          {orderedPayments.length === 0 ? (
            <p className="text-xs text-slate-400">
              Belum ada pembayaran cicilan tercatat.
            </p>
          ) : (
            <div className="space-y-2">
              {orderedPayments.map((p) =>
                editingPaymentId === p.id ? (
                  <form
                    key={p.id}
                    onSubmit={handleSaveEditPayment}
                    className="space-y-2 rounded-xl border border-emerald-300 bg-emerald-50/40 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">
                        Edit Cicilan #{p.sequence}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingPaymentId(null)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">
                          Nominal (Rp)
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          required
                          min={1}
                          value={editAmount}
                          onChange={(e) => setEditAmount(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">
                          Tanggal Bayar
                        </label>
                        <input
                          type="date"
                          required
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">
                        Catatan
                      </label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Catatan cicilan..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="flex justify-end gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setEditingPaymentId(null)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingEdit}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <Check className="h-3 w-3" />
                        <span>{savingEdit ? "Menyimpan..." : "Simpan"}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-semibold text-slate-800">
                          Cicilan #{p.sequence} •{" "}
                          {formatShortDate(p.payment_date)}
                        </p>
                        {monthlyTarget > 0 &&
                          Number(p.amount_paid) < monthlyTarget && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              Kurang{" "}
                              {formatIDR(monthlyTarget - Number(p.amount_paid))}
                            </span>
                          )}
                      </div>
                      {p.notes && (
                        <p className="truncate text-[11px] text-slate-500">
                          {p.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="mr-1 font-bold text-emerald-600">
                        +{formatIDR(p.amount_paid)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditPayment(p)}
                        title="Edit cicilan"
                        aria-label="Edit cicilan"
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm("Hapus catatan cicilan ini?")) {
                            onDeletePayment(debt.id, p.id);
                          }
                        }}
                        title="Hapus cicilan"
                        aria-label="Hapus cicilan"
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
