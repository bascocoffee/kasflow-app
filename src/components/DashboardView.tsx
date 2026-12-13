"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  ChevronRight,
  Smartphone,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ACCOUNT_LABELS,
  type AccountType,
  type Debt,
  type Transaction,
} from "@/types/finance";
import {
  formatCompactIDR,
  formatIDR,
  formatShortDate,
  getDaysUntilDue,
} from "@/lib/format";
import { SyncBadge } from "./SyncBadge";

interface DashboardViewProps {
  transactions: Transaction[];
  debts: Debt[];
  onSelectDebtForPayment: (debt: Debt) => void;
  onNavigateTransactions: () => void;
  onNavigateDebts: () => void;
}

export function DashboardView({
  transactions,
  debts,
  onSelectDebtForPayment,
  onNavigateTransactions,
  onNavigateDebts,
}: DashboardViewProps) {
  const { netBalance, accountBalances, monthlyIncome, monthlyExpense } =
    useMemo(() => {
      const now = new Date();
      const currentYM = `${now.getFullYear()}-${String(
        now.getMonth() + 1
      ).padStart(2, "0")}`;

      let balance = 0;
      let mIncome = 0;
      let mExpense = 0;
      const byAccount: Record<AccountType, number> = {
        cash: 0,
        bank: 0,
        ewallet: 0,
      };

      for (const tx of transactions) {
        const amt = Number(tx.amount);
        const signed = tx.type === "income" ? amt : -amt;
        balance += signed;
        byAccount[tx.account] = (byAccount[tx.account] || 0) + signed;

        if (tx.date.startsWith(currentYM)) {
          if (tx.type === "income") mIncome += amt;
          else mExpense += amt;
        }
      }

      return {
        netBalance: balance,
        accountBalances: byAccount,
        monthlyIncome: mIncome,
        monthlyExpense: mExpense,
      };
    }, [transactions]);

  // 6-month cashflow chart data
  const chartData = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; income: number; expense: number }[] =
      [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}`;
      const label = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(
        d
      );
      months.push({ key, label, income: 0, expense: 0 });
    }

    for (const tx of transactions) {
      const ym = tx.date.slice(0, 7);
      const bucket = months.find((m) => m.key === ym);
      if (bucket) {
        if (tx.type === "income") bucket.income += Number(tx.amount);
        else bucket.expense += Number(tx.amount);
      }
    }

    return months;
  }, [transactions]);

  // Debts due within 7 days (or already overdue) and not paid
  const urgentDebts = useMemo(() => {
    return debts
      .filter((d) => d.status !== "paid" && getDaysUntilDue(d.due_date) <= 7)
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [debts]);

  const recentTransactions = transactions.slice(0, 5);

  return (
    <div className="space-y-5 pb-24 lg:pb-8">
      {/* Top Row: Net Balance + Monthly Summary & Urgent Alerts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Hero Net Balance Card */}
        <section className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-5 text-white shadow-lg shadow-slate-900/15 lg:col-span-5 lg:p-6">
          <div>
            <p className="text-xs font-medium text-slate-300 lg:text-sm">
              Saldo Bersih (Net Balance)
            </p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight lg:text-4xl">
              {formatIDR(netBalance)}
            </h2>
          </div>

          {/* Account Breakdown */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-white/10 p-2.5 backdrop-blur-xs lg:p-3">
              <div className="flex items-center gap-1 text-[10px] text-slate-300 lg:text-xs">
                <Banknote className="h-3 w-3 text-emerald-400" />
                <span>Tunai</span>
              </div>
              <p className="mt-1 truncate text-xs font-bold lg:text-sm">
                {formatCompactIDR(accountBalances.cash)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-2.5 backdrop-blur-xs lg:p-3">
              <div className="flex items-center gap-1 text-[10px] text-slate-300 lg:text-xs">
                <Building2 className="h-3 w-3 text-sky-400" />
                <span>Bank</span>
              </div>
              <p className="mt-1 truncate text-xs font-bold lg:text-sm">
                {formatCompactIDR(accountBalances.bank)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-2.5 backdrop-blur-xs lg:p-3">
              <div className="flex items-center gap-1 text-[10px] text-slate-300 lg:text-xs">
                <Smartphone className="h-3 w-3 text-violet-400" />
                <span>E-Wallet</span>
              </div>
              <p className="mt-1 truncate text-xs font-bold lg:text-sm">
                {formatCompactIDR(accountBalances.ewallet)}
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Monthly Cashflow + 7-Day Due Date Alert */}
        <div className="space-y-4 lg:col-span-7">
          {/* Monthly Cashflow Cards */}
          <section className="grid grid-cols-2 gap-3 lg:gap-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs lg:p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 lg:h-9 lg:w-9">
                  <ArrowDownLeft className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-slate-500 lg:text-sm">
                  Masuk Bulan Ini
                </span>
              </div>
              <p className="mt-2.5 text-base font-bold text-emerald-600 lg:text-2xl">
                {formatIDR(monthlyIncome)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs lg:p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 lg:h-9 lg:w-9">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-slate-500 lg:text-sm">
                  Keluar Bulan Ini
                </span>
              </div>
              <p className="mt-2.5 text-base font-bold text-rose-600 lg:text-2xl">
                {formatIDR(monthlyExpense)}
              </p>
            </div>
          </section>

          {/* 7-Day Due Date Alert */}
          {urgentDebts.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wide">
                    Jatuh Tempo ≤ 7 Hari ({urgentDebts.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onNavigateDebts}
                  className="text-xs font-semibold text-amber-800 hover:underline"
                >
                  Semua
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {urgentDebts.map((debt) => {
                  const days = getDaysUntilDue(debt.due_date);
                  const badgeText =
                    days < 0
                      ? `Telat ${Math.abs(days)} hari`
                      : days === 0
                      ? "Hari ini"
                      : `${days} hari lagi`;

                  return (
                    <div
                      key={debt.id}
                      className="flex items-center justify-between rounded-xl border border-amber-100 bg-white p-3 shadow-2xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-slate-900">
                            {debt.person_name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              days <= 0
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {badgeText}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {debt.type === "payable" ? "Hutang Saya" : "Piutang"}{" "}
                          • Sisa{" "}
                          <strong className="text-slate-800">
                            {formatIDR(debt.remaining_amount)}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectDebtForPayment(debt)}
                        className="ml-2 shrink-0 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                      >
                        Cicil
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom Row: Cashflow Chart + Recent Transactions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recharts 6-Month Cashflow Chart */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-7 lg:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 lg:text-base">
                Tren Arus Kas (6 Bulan)
              </h3>
              <p className="text-[11px] text-slate-500 lg:text-xs">
                Perbandingan pemasukan &amp; pengeluaran
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-semibold lg:text-xs">
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Masuk
              </span>
              <span className="flex items-center gap-1 text-rose-600">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Keluar
              </span>
            </div>
          </div>
          <div className="h-48 w-full lg:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
              >
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) =>
                    v === 0 ? "0" : `${Math.round(Number(v) / 1000000)}jt`
                  }
                  tick={{ fontSize: 10, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => formatIDR(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="income"
                  name="Pemasukan"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="expense"
                  name="Pengeluaran"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Recent Transactions */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-5 lg:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 lg:text-base">
              Transaksi Terbaru
            </h3>
            <button
              type="button"
              onClick={onNavigateTransactions}
              className="flex items-center gap-0.5 text-xs font-semibold text-emerald-600 hover:underline"
            >
              <span>Lihat Semua</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Belum ada transaksi. Tekan tombol + untuk mulai mencatat.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 lg:py-3"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-bold text-slate-900 lg:text-sm">
                        {tx.category}
                      </p>
                      <SyncBadge status={tx.sync_status} compact />
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {formatShortDate(tx.date)} • {ACCOUNT_LABELS[tx.account]}
                      {tx.notes ? ` • ${tx.notes}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold lg:text-sm ${
                      tx.type === "income"
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatIDR(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
