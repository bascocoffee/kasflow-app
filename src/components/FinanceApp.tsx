"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { LogOut, Plus, RefreshCw, Wallet } from "lucide-react";
import {
  DEBT_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Debt,
  type SyncStatus,
  type Transaction,
} from "@/types/finance";
import { getSupabaseClient } from "@/lib/supabase";
import { getDaysUntilDue } from "@/lib/format";
import { AuthView } from "./AuthView";
import { BottomNav, type NavTab } from "./BottomNav";
import { DashboardView } from "./DashboardView";
import { DebtsView } from "./DebtsView";
import { EditDebtModal, type UpdateDebtInput } from "./EditDebtModal";
import {
  InstallmentModal,
  type InstallmentInput,
  type UpdateInstallmentInput,
} from "./InstallmentModal";
import {
  QuickAddModal,
  type CategoryConfig,
  type NewDebtInput,
  type NewTransactionInput,
} from "./QuickAddModal";
import { SettingsSyncView } from "./SettingsSyncView";
import { Sidebar } from "./Sidebar";
import { TransactionsView } from "./TransactionsView";

export function FinanceApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddTab, setQuickAddTab] = useState<"expense" | "income" | "debt">(
    "expense"
  );
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [categoriesConfig, setCategoriesConfig] = useState<CategoryConfig>({
    income: [...INCOME_CATEGORIES],
    expense: [...EXPENSE_CATEGORIES],
    debt: [...DEBT_CATEGORIES],
  });
  const [webhookConfigured, setWebhookConfigured] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Check webhook configuration
  useEffect(() => {
    fetch("/api/sync-sheets")
      .then((r) => r.json())
      .then((d) => setWebhookConfigured(Boolean(d?.configured)))
      .catch(() => setWebhookConfigured(false));
  }, []);

  // Check Supabase auth session
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthChecked(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthChecked(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load data from Supabase PostgreSQL
  const loadData = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    setLoadingData(true);
    try {
      const [txRes, debtRes] = await Promise.all([
        supabase
          .from("transactions")
          .select("*")
          .order("date", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("debts")
          .select("*, debt_payments(*)")
          .order("due_date", { ascending: true }),
      ]);

      if (txRes.error) throw txRes.error;
      if (debtRes.error) throw debtRes.error;

      setTransactions((txRes.data as Transaction[]) || []);
      setDebts((debtRes.data as Debt[]) || []);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memuat data dari Supabase."
      );
    } finally {
      setLoadingData(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (user) {
      loadData();
      // Muat kategori kustom dari Supabase Auth user_metadata (atau fallback localStorage)
      const metaCats = user.user_metadata?.custom_categories as
        | Partial<CategoryConfig>
        | undefined;
      if (
        metaCats?.income?.length ||
        metaCats?.expense?.length ||
        metaCats?.debt?.length
      ) {
        setCategoriesConfig({
          income:
            metaCats.income && metaCats.income.length > 0
              ? metaCats.income
              : [...INCOME_CATEGORIES],
          expense:
            metaCats.expense && metaCats.expense.length > 0
              ? metaCats.expense
              : [...EXPENSE_CATEGORIES],
          debt:
            metaCats.debt && metaCats.debt.length > 0
              ? metaCats.debt
              : [...DEBT_CATEGORIES],
        });
      } else {
        try {
          const cached = localStorage.getItem(`kasflow_cats_${user.id}`);
          if (cached) {
            const parsed = JSON.parse(cached) as Partial<CategoryConfig>;
            setCategoriesConfig({
              income:
                parsed.income && parsed.income.length > 0
                  ? parsed.income
                  : [...INCOME_CATEGORIES],
              expense:
                parsed.expense && parsed.expense.length > 0
                  ? parsed.expense
                  : [...EXPENSE_CATEGORIES],
              debt:
                parsed.debt && parsed.debt.length > 0
                  ? parsed.debt
                  : [...DEBT_CATEGORIES],
            });
          }
        } catch {
          // ignore localStorage errors
        }
      }
    }
  }, [user, loadData]);

  // Simpan kategori kustom ke state, localStorage, dan Supabase Auth user_metadata
  async function handleUpdateCategories(next: CategoryConfig) {
    setCategoriesConfig(next);
    if (!user) return;
    try {
      localStorage.setItem(`kasflow_cats_${user.id}`, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.updateUser({
        data: { custom_categories: next },
      });
      if (error) {
        showToast("Kategori tersimpan lokal (gagal sync akun).");
        return;
      }
    }
    showToast("Daftar kategori diperbarui!");
  }

  // Helper: sync single transaction or debt to Google Sheets webhook
  const syncEntityToSheets = useCallback(
    async (
      entity: "transaction" | "debt",
      record: Transaction | Debt
    ): Promise<SyncStatus> => {
      try {
        const res = await fetch("/api/sync-sheets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entity, data: record }),
        });
        const data = await res.json();
        const nextStatus: SyncStatus = data.ok ? "synced" : "failed";
        const syncedAt = data.ok
          ? data.syncedAt || new Date().toISOString()
          : null;

        const supabase = getSupabaseClient();

        if (entity === "transaction") {
          setTransactions((prev) =>
            prev.map((t) =>
              t.id === record.id
                ? { ...t, sync_status: nextStatus, synced_at: syncedAt }
                : t
            )
          );
          await supabase
            ?.from("transactions")
            .update({ sync_status: nextStatus, synced_at: syncedAt })
            .eq("id", record.id);
        } else {
          setDebts((prev) =>
            prev.map((d) =>
              d.id === record.id
                ? { ...d, sync_status: nextStatus, synced_at: syncedAt }
                : d
            )
          );
          await supabase
            ?.from("debts")
            .update({ sync_status: nextStatus, synced_at: syncedAt })
            .eq("id", record.id);
        }

        return nextStatus;
      } catch {
        return "failed";
      }
    },
    []
  );

  // Save new transaction
  async function handleSaveTransaction(input: NewTransactionInput) {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    const { data, error } = await supabase
      .from("transactions")
      .insert({
        user_id: user.id,
        date: input.date,
        type: input.type,
        category: input.category,
        amount: input.amount,
        account: input.account,
        notes: input.notes,
        sync_status: "pending",
      })
      .select()
      .single();

    if (error || !data) {
      showToast(error?.message || "Gagal menyimpan transaksi.");
      return;
    }

    const created = data as Transaction;
    setTransactions((prev) => [created, ...prev]);
    showToast("Transaksi tersimpan di PostgreSQL!");

    const status = await syncEntityToSheets("transaction", created);
    if (status === "synced") {
      showToast("Tersimpan & tersinkron ke Google Sheets!");
    }
  }

  // Save new debt/receivable
  async function handleSaveDebt(input: NewDebtInput) {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    const { data, error } = await supabase
      .from("debts")
      .insert({
        user_id: user.id,
        type: input.type,
        category: input.category,
        person_name: input.person_name,
        initial_amount: input.initial_amount,
        remaining_amount: input.initial_amount,
        total_installments: input.total_installments,
        monthly_installment: input.monthly_installment,
        due_date: input.due_date,
        status: "unpaid",
        notes: input.notes,
        sync_status: "pending",
      })
      .select()
      .single();

    if (error || !data) {
      showToast(error?.message || "Gagal menyimpan hutang/piutang.");
      return;
    }

    const created: Debt = { ...(data as Debt), debt_payments: [] };
    setDebts((prev) => [created, ...prev]);
    showToast("Hutang/Piutang tersimpan!");
    await syncEntityToSheets("debt", created);
  }

  // Update (Edit) existing debt/receivable
  async function handleUpdateDebt(input: UpdateDebtInput) {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    const existing = debts.find((d) => d.id === input.id);
    const totalPaid =
      existing?.debt_payments?.reduce(
        (sum, p) => sum + Number(p.amount_paid),
        0
      ) ?? 0;

    const nextRemaining = Math.max(0, input.initial_amount - totalPaid);
    const nextStatus =
      nextRemaining <= 0 ? "paid" : totalPaid > 0 ? "partial" : "unpaid";

    const { data, error } = await supabase
      .from("debts")
      .update({
        type: input.type,
        category: input.category,
        person_name: input.person_name,
        initial_amount: input.initial_amount,
        remaining_amount: nextRemaining,
        total_installments: input.total_installments,
        monthly_installment: input.monthly_installment,
        due_date: input.due_date,
        status: nextStatus,
        notes: input.notes,
        sync_status: "pending",
      })
      .eq("id", input.id)
      .select("*, debt_payments(*)")
      .single();

    if (error || !data) {
      showToast(error?.message || "Gagal memperbarui hutang/piutang.");
      return;
    }

    const updated = data as Debt;
    setDebts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    showToast("Data hutang/piutang diperbarui!");
    await syncEntityToSheets("debt", updated);
  }

  // Update (Edit) single installment payment
  async function handleUpdateDebtPayment(input: UpdateInstallmentInput) {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    const { error } = await supabase
      .from("debt_payments")
      .update({
        amount_paid: input.amount_paid,
        payment_date: input.payment_date,
        notes: input.notes,
      })
      .eq("id", input.payment_id);

    if (error) {
      showToast(error.message);
      return;
    }

    const { data: refreshed } = await supabase
      .from("debts")
      .select("*, debt_payments(*)")
      .eq("id", input.debt_id)
      .single();

    if (refreshed) {
      const updated = refreshed as Debt;
      setDebts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setSelectedDebt(updated);
      await syncEntityToSheets("debt", updated);
    }
    showToast("Riwayat cicilan diperbarui!");
  }

  // Delete single installment payment
  async function handleDeleteDebtPayment(debtId: string, paymentId: string) {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    const { error } = await supabase
      .from("debt_payments")
      .delete()
      .eq("id", paymentId);

    if (error) {
      showToast(error.message);
      return;
    }

    const { data: refreshed } = await supabase
      .from("debts")
      .select("*, debt_payments(*)")
      .eq("id", debtId)
      .single();

    if (refreshed) {
      const updated = refreshed as Debt;
      setDebts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setSelectedDebt(updated);
      await syncEntityToSheets("debt", updated);
    }
    showToast("Riwayat cicilan dihapus.");
  }

  // Record debt installment (partial or full payment)
  async function handleRecordInstallment(input: InstallmentInput) {
    const targetDebt = debts.find((d) => d.id === input.debt_id);
    if (!targetDebt) return;

    const supabase = getSupabaseClient();
    if (!supabase || !user) return;

    const { error } = await supabase.from("debt_payments").insert({
      debt_id: input.debt_id,
      amount_paid: input.amount_paid,
      payment_date: input.payment_date,
      notes: input.notes,
    });

    if (error) {
      showToast(error.message);
      return;
    }

    // Trigger di PostgreSQL otomatis memperbarui remaining_amount & status.
    const { data: refreshed } = await supabase
      .from("debts")
      .select("*, debt_payments(*)")
      .eq("id", input.debt_id)
      .single();

    if (refreshed) {
      const updated = refreshed as Debt;
      setDebts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      await syncEntityToSheets("debt", updated);
    }

    if (input.recordInCashflow) {
      await handleSaveTransaction({
        date: input.payment_date,
        type: targetDebt.type === "payable" ? "expense" : "income",
        category:
          targetDebt.type === "payable" ? "Bayar Hutang" : "Piutang Dibayar",
        amount: input.amount_paid,
        account: input.account,
        notes: `Cicilan ${targetDebt.person_name}${
          input.notes ? ` - ${input.notes}` : ""
        }`,
      });
    }

    showToast("Pembayaran cicilan tersimpan!");
  }

  // Delete transaction
  async function handleDeleteTransaction(id: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) {
      showToast(error.message);
      return;
    }
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    showToast("Transaksi dihapus.");
  }

  // Delete debt
  async function handleDeleteDebt(id: string) {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("debts").delete().eq("id", id);
    if (error) {
      showToast(error.message);
      return;
    }
    setDebts((prev) => prev.filter((d) => d.id !== id));
    showToast("Catatan hutang/piutang dihapus.");
  }

  // Manual Resync All to Google Sheets
  async function handleResyncAll() {
    setSyncingAll(true);
    try {
      const res = await fetch("/api/sync-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "batch",
          transactions,
          debts,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        showToast(
          data.error ||
            "Webhook Google Sheets belum dikonfigurasi di environment variables."
        );
        return;
      }

      const syncedAt = data.syncedAt || new Date().toISOString();
      setTransactions((prev) =>
        prev.map((t) => ({ ...t, sync_status: "synced", synced_at: syncedAt }))
      );
      setDebts((prev) =>
        prev.map((d) => ({ ...d, sync_status: "synced", synced_at: syncedAt }))
      );

      if (user) {
        const supabase = getSupabaseClient();
        await Promise.all([
          supabase
            ?.from("transactions")
            .update({ sync_status: "synced", synced_at: syncedAt })
            .eq("user_id", user.id),
          supabase
            ?.from("debts")
            .update({ sync_status: "synced", synced_at: syncedAt })
            .eq("user_id", user.id),
        ]);
      }

      showToast("Semua data berhasil di-sync ke Google Sheets!");
    } catch {
      showToast("Gagal menghubungi endpoint Google Sheets.");
    } finally {
      setSyncingAll(false);
    }
  }

  async function handleSignOut() {
    const supabase = getSupabaseClient();
    await supabase?.auth.signOut();
    setUser(null);
    setTransactions([]);
    setDebts([]);
  }

  const pendingSyncCount = useMemo(
    () =>
      transactions.filter((t) => t.sync_status !== "synced").length +
      debts.filter((d) => d.sync_status !== "synced").length,
    [transactions, debts]
  );

  const urgentDebtCount = useMemo(
    () =>
      debts.filter((d) => d.status !== "paid" && getDaysUntilDue(d.due_date) <= 7)
        .length,
    [debts]
  );

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-xs text-slate-400">
        Memuat KasFlow...
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const tabTitles: Record<NavTab, string> = {
    dashboard: "KasFlow",
    transactions: "Mutasi & Laporan",
    debts: "Hutang & Piutang",
    sync: "Sync & Pengaturan",
  };

  return (
    <div className="relative flex min-h-dvh w-full bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onQuickAdd={() => setQuickAddOpen(true)}
        onResyncAll={handleResyncAll}
        onSignOut={handleSignOut}
        syncingAll={syncingAll}
        pendingSyncCount={pendingSyncCount}
        urgentDebtCount={urgentDebtCount}
        userEmail={user.email || ""}
      />

      {/* Right Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md lg:px-8 lg:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-emerald-400 lg:hidden">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold leading-tight text-slate-900 lg:text-lg">
                {tabTitles[activeTab]}
              </h1>
              <p className="text-[10px] font-medium text-slate-500 lg:text-xs">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResyncAll}
              disabled={syncingAll}
              title="Sync Ulang ke Google Sheets"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 lg:text-xs"
            >
              <RefreshCw
                className={`h-3 w-3 text-emerald-600 lg:h-3.5 lg:w-3.5 ${
                  syncingAll ? "animate-spin" : ""
                }`}
              />
              <span>
                {pendingSyncCount > 0 ? `${pendingSyncCount} Sync` : "Synced"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Catat Transaksi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm("Keluar dari akun ini?")) {
                  handleSignOut();
                }
              }}
              title="Keluar Akun"
              aria-label="Keluar Akun"
              className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-100 lg:px-3 lg:text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Mobile Top Tab Navigation + Bottom-Left FAB */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onQuickAdd={() => setQuickAddOpen(true)}
          pendingSyncCount={pendingSyncCount}
          urgentDebtCount={urgentDebtCount}
        />

        {/* Toast Notification */}
        {toast && (
          <div className="fixed left-1/2 top-16 z-50 w-[90%] max-w-[440px] -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-xl lg:left-auto lg:right-8 lg:top-20 lg:translate-x-0 lg:w-auto lg:max-w-sm">
            {toast}
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 lg:px-8 lg:py-6">
          {loadingData ? (
            <div className="py-20 text-center text-xs text-slate-400">
              Mengambil data dari PostgreSQL...
            </div>
          ) : (
            <>
              {activeTab === "dashboard" && (
                <DashboardView
                  transactions={transactions}
                  debts={debts}
                  onSelectDebtForPayment={(d) => setSelectedDebt(d)}
                  onNavigateTransactions={() => setActiveTab("transactions")}
                  onNavigateDebts={() => setActiveTab("debts")}
                />
              )}

              {activeTab === "transactions" && (
                <TransactionsView
                  transactions={transactions}
                  debts={debts}
                  syncingAll={syncingAll}
                  onResyncAll={handleResyncAll}
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}

              {activeTab === "debts" && (
                <DebtsView
                  debts={debts}
                  debtCategories={categoriesConfig.debt}
                  onAddDebt={() => {
                    setQuickAddTab("debt");
                    setQuickAddOpen(true);
                  }}
                  onEditDebt={(d) => setEditingDebt(d)}
                  onSelectDebtForPayment={(d) => setSelectedDebt(d)}
                  onDeleteDebt={handleDeleteDebt}
                />
              )}

              {activeTab === "sync" && (
                <SettingsSyncView
                  userEmail={user.email || ""}
                  webhookConfigured={webhookConfigured}
                  transactions={transactions}
                  debts={debts}
                  syncingAll={syncingAll}
                  onResyncAll={handleResyncAll}
                  onSignOut={handleSignOut}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Quick Add Modal */}
      <QuickAddModal
        open={quickAddOpen}
        initialTab={quickAddTab}
        categoriesConfig={categoriesConfig}
        onUpdateCategories={handleUpdateCategories}
        onClose={() => {
          setQuickAddOpen(false);
          setQuickAddTab("expense");
        }}
        onSaveTransaction={handleSaveTransaction}
        onSaveDebt={handleSaveDebt}
      />

      {/* Edit Debt Modal */}
      <EditDebtModal
        debt={editingDebt}
        debtCategories={categoriesConfig.debt}
        onClose={() => setEditingDebt(null)}
        onSaveEdit={handleUpdateDebt}
      />

      {/* Installment Modal (Cicilan) */}
      <InstallmentModal
        debt={selectedDebt}
        onClose={() => setSelectedDebt(null)}
        onSubmitPayment={handleRecordInstallment}
        onUpdatePayment={handleUpdateDebtPayment}
        onDeletePayment={handleDeleteDebtPayment}
      />
    </div>
  );
}
