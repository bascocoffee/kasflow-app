"use client";

import { useEffect, useState } from "react";
import { Check, Pencil, Plus, RotateCcw, X } from "lucide-react";
import {
  ACCOUNT_LABELS,
  DEBT_CATEGORIES,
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
  category: string;
  person_name: string;
  initial_amount: number;
  total_installments: number | null;
  monthly_installment: number | null;
  due_date: string;
  notes: string;
}

export interface CategoryConfig {
  income: string[];
  expense: string[];
  debt: string[];
}

interface QuickAddModalProps {
  open: boolean;
  initialTab?: "expense" | "income" | "debt";
  categoriesConfig: CategoryConfig;
  onUpdateCategories: (next: CategoryConfig) => Promise<void>;
  onClose: () => void;
  onSaveTransaction: (input: NewTransactionInput) => Promise<void>;
  onSaveDebt: (input: NewDebtInput) => Promise<void>;
}

const QUICK_AMOUNTS = [10000, 50000, 100000, 500000];

export function QuickAddModal({
  open,
  initialTab = "expense",
  categoriesConfig,
  onUpdateCategories,
  onClose,
  onSaveTransaction,
  onSaveDebt,
}: QuickAddModalProps) {
  const [tab, setTab] = useState<"expense" | "income" | "debt">(initialTab);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState<string>(
    categoriesConfig.expense[0] || EXPENSE_CATEGORIES[0]
  );
  const [account, setAccount] = useState<AccountType>("ewallet");
  const [notes, setNotes] = useState("");

  // Category manage/add/edit state
  const [managingCategories, setManagingCategories] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCatIndex, setEditingCatIndex] = useState<number | null>(null);
  const [editingCatValue, setEditingCatValue] = useState("");

  // Debt-specific fields
  const [debtType, setDebtType] = useState<DebtType>("payable");
  const [debtCategory, setDebtCategory] = useState<string>(
    categoriesConfig.debt[0] || DEBT_CATEGORIES[0]
  );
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
      if (initialTab === "income") {
        setCategory(categoriesConfig.income[0] || INCOME_CATEGORIES[0]);
      } else if (initialTab === "expense") {
        setCategory(categoriesConfig.expense[0] || EXPENSE_CATEGORIES[0]);
      } else {
        setDebtCategory(categoriesConfig.debt[0] || DEBT_CATEGORIES[0]);
      }
      setManagingCategories(false);
      setAddingCategory(false);
      setEditingCatIndex(null);
    }
  }, [open, initialTab, categoriesConfig]);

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

  const activeType: "income" | "expense" | "debt" = tab;
  const categories = categoriesConfig[activeType];
  const selectedCategory = tab === "debt" ? debtCategory : category;
  const setSelectedCategory = (val: string) => {
    if (tab === "debt") setDebtCategory(val);
    else setCategory(val);
  };

  function handleTabSwitch(nextTab: "expense" | "income" | "debt") {
    setTab(nextTab);
    setManagingCategories(false);
    setAddingCategory(false);
    setEditingCatIndex(null);
    if (nextTab === "income") {
      setCategory(categoriesConfig.income[0] || INCOME_CATEGORIES[0]);
    } else if (nextTab === "expense") {
      setCategory(categoriesConfig.expense[0] || EXPENSE_CATEGORIES[0]);
    } else {
      setDebtCategory(categoriesConfig.debt[0] || DEBT_CATEGORIES[0]);
    }
  }

  async function handleAddCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setSelectedCategory(
        categories.find((c) => c.toLowerCase() === trimmed.toLowerCase()) ||
          trimmed
      );
      setNewCategoryName("");
      setAddingCategory(false);
      return;
    }
    const updatedList = [...categories, trimmed];
    await onUpdateCategories({
      ...categoriesConfig,
      [activeType]: updatedList,
    });
    setSelectedCategory(trimmed);
    setNewCategoryName("");
    setAddingCategory(false);
  }

  async function handleSaveRenameCategory(idx: number) {
    const trimmed = editingCatValue.trim();
    if (!trimmed) {
      setEditingCatIndex(null);
      return;
    }
    const oldName = categories[idx];
    const updatedList = categories.map((c, i) => (i === idx ? trimmed : c));
    await onUpdateCategories({
      ...categoriesConfig,
      [activeType]: updatedList,
    });
    if (selectedCategory === oldName) {
      setSelectedCategory(trimmed);
    }
    setEditingCatIndex(null);
  }

  async function handleDeleteCategory(idx: number) {
    if (categories.length <= 1) return;
    const removed = categories[idx];
    const updatedList = categories.filter((_, i) => i !== idx);
    await onUpdateCategories({
      ...categoriesConfig,
      [activeType]: updatedList,
    });
    if (selectedCategory === removed) {
      setSelectedCategory(updatedList[0]);
    }
  }

  async function handleResetCategories() {
    const defaults =
      activeType === "income"
        ? [...INCOME_CATEGORIES]
        : activeType === "expense"
        ? [...EXPENSE_CATEGORIES]
        : [...DEBT_CATEGORIES];
    await onUpdateCategories({
      ...categoriesConfig,
      [activeType]: defaults,
    });
    setSelectedCategory(defaults[0]);
    setEditingCatIndex(null);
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
          category: debtCategory || "Pribadi",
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

              {/* Kategori Hutang / Piutang (Pribadi, Cafe, Bisnis, dll) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    Kategori Hutang / Piutang
                  </label>
                  <div className="flex items-center gap-2">
                    {managingCategories && (
                      <button
                        type="button"
                        onClick={handleResetCategories}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setManagingCategories((v) => !v);
                        setEditingCatIndex(null);
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                        managingCategories
                          ? "bg-emerald-100 text-emerald-700"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{managingCategories ? "Selesai" : "Edit"}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat, idx) =>
                    editingCatIndex === idx ? (
                      <div
                        key={`debt-edit-${idx}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-400 bg-white px-2 py-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingCatValue}
                          onChange={(e) => setEditingCatValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveRenameCategory(idx);
                            } else if (e.key === "Escape") {
                              setEditingCatIndex(null);
                            }
                          }}
                          className="w-28 text-xs font-medium text-slate-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRenameCategory(idx)}
                          className="rounded-md bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                          aria-label="Simpan nama kategori"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                      </div>
                    ) : managingCategories ? (
                      <div
                        key={cat}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <span>{cat}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatIndex(idx);
                            setEditingCatValue(cat);
                          }}
                          aria-label={`Edit ${cat}`}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-800"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        {categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(idx)}
                            aria-label={`Hapus ${cat}`}
                            className="rounded p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setDebtCategory(cat)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                          debtCategory === cat
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}

                  {!addingCategory && (
                    <button
                      type="button"
                      onClick={() => setAddingCategory(true)}
                      className="inline-flex items-center gap-1 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Tambah</span>
                    </button>
                  )}
                </div>

                {addingCategory && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCategory();
                        } else if (e.key === "Escape") {
                          setAddingCategory(false);
                          setNewCategoryName("");
                        }
                      }}
                      placeholder="cth. Cafe, Pribadi, Operasional..."
                      className="flex-1 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCategory(false);
                        setNewCategoryName("");
                      }}
                      className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                    >
                      Batal
                    </button>
                  </div>
                )}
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
              {/* Category Chips (Editable & Addable) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    Kategori
                  </label>
                  <div className="flex items-center gap-2">
                    {managingCategories && (
                      <button
                        type="button"
                        onClick={handleResetCategories}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setManagingCategories((v) => !v);
                        setEditingCatIndex(null);
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                        managingCategories
                          ? "bg-emerald-100 text-emerald-700"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{managingCategories ? "Selesai" : "Edit"}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat, idx) =>
                    editingCatIndex === idx ? (
                      <div
                        key={`edit-${idx}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-400 bg-white px-2 py-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingCatValue}
                          onChange={(e) => setEditingCatValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveRenameCategory(idx);
                            } else if (e.key === "Escape") {
                              setEditingCatIndex(null);
                            }
                          }}
                          className="w-28 text-xs font-medium text-slate-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRenameCategory(idx)}
                          className="rounded-md bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                          aria-label="Simpan nama kategori"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                      </div>
                    ) : managingCategories ? (
                      <div
                        key={cat}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <span>{cat}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatIndex(idx);
                            setEditingCatValue(cat);
                          }}
                          aria-label={`Edit ${cat}`}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-800"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        {categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(idx)}
                            aria-label={`Hapus ${cat}`}
                            className="rounded p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ) : (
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
                    )
                  )}

                  {/* Chip + Tambah Kategori */}
                  {!addingCategory && (
                    <button
                      type="button"
                      onClick={() => setAddingCategory(true)}
                      className="inline-flex items-center gap-1 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Tambah</span>
                    </button>
                  )}
                </div>

                {/* Inline Input Tambah Kategori Baru */}
                {addingCategory && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCategory();
                        } else if (e.key === "Escape") {
                          setAddingCategory(false);
                          setNewCategoryName("");
                        }
                      }}
                      placeholder="Nama kategori baru..."
                      className="flex-1 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCategory(false);
                        setNewCategoryName("");
                      }}
                      className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                    >
                      Batal
                    </button>
                  </div>
                )}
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
