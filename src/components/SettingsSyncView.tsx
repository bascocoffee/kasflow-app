"use client";

import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  Sheet,
  XCircle,
} from "lucide-react";
import type { Debt, Transaction } from "@/types/finance";
import { exportReportToExcel, exportTransactionsToCSV } from "@/lib/format";

interface SettingsSyncViewProps {
  userEmail: string;
  webhookConfigured: boolean;
  transactions: Transaction[];
  debts: Debt[];
  syncingAll: boolean;
  onResyncAll: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsSyncView({
  userEmail,
  webhookConfigured,
  transactions,
  debts,
  syncingAll,
  onResyncAll,
  onSignOut,
}: SettingsSyncViewProps) {
  const syncedTx = transactions.filter((t) => t.sync_status === "synced").length;
  const pendingTx = transactions.length - syncedTx;
  const syncedDebts = debts.filter((d) => d.sync_status === "synced").length;
  const pendingDebts = debts.length - syncedDebts;

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Architecture Status Card */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3">
        <h2 className="text-sm font-bold text-slate-900">
          Status Arsitektur Hybrid
        </h2>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                PostgreSQL (Supabase)
              </p>
              <p className="text-[11px] text-slate-500">
                Terhubung • {userEmail}
              </p>
            </div>
          </div>
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2.5">
            <Sheet className="h-5 w-5 text-sky-600" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Google Sheets Webhook
              </p>
              <p className="text-[11px] text-slate-500">
                {webhookConfigured
                  ? "Aktif (Real-time Auto Sync)"
                  : "Belum diatur di GOOGLE_SHEETS_WEBHOOK_URL"}
              </p>
            </div>
          </div>
          {webhookConfigured ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <XCircle className="h-4 w-4 text-amber-500" />
          )}
        </div>
      </section>

      {/* Sync Metrics & Manual Resync */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900">
          Sinkronisasi Spreadsheet
        </h3>
        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="rounded-xl bg-emerald-50 p-3">
            <p className="text-xl font-extrabold text-emerald-700">
              {syncedTx + syncedDebts}
            </p>
            <p className="text-[11px] font-medium text-emerald-800">
              Data Tersinkron
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3">
            <p className="text-xl font-extrabold text-amber-700">
              {pendingTx + pendingDebts}
            </p>
            <p className="text-[11px] font-medium text-amber-800">
              Pending / Gagal
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResyncAll}
          disabled={syncingAll}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${syncingAll ? "animate-spin" : ""}`}
          />
          <span>
            {syncingAll
              ? "Menyinkronkan..."
              : "Sync Ulang ke Google Sheets"}
          </span>
        </button>
      </section>

      {/* Export Section */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2.5 lg:col-span-2">
        <h3 className="text-sm font-bold text-slate-900">
          Export Laporan Manual
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => exportTransactionsToCSV(transactions)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            <span>Export Transaksi (.CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportToExcel(transactions, debts)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export Lengkap Transaksi &amp; Hutang (.XLSX)</span>
          </button>
        </div>
      </section>
      </div>

      {/* Account / Logout (shown on mobile; desktop also has it in sidebar) */}
      <button
        type="button"
        onClick={onSignOut}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3 text-xs font-bold text-rose-600 hover:bg-rose-50 lg:max-w-xs"
      >
        <LogOut className="h-4 w-4" />
        <span>Keluar Akun</span>
      </button>
    </div>
  );
}
