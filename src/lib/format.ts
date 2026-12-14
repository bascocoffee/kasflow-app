import * as XLSX from "xlsx";
import { ACCOUNT_LABELS, type Debt, type Transaction } from "@/types/finance";

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactIDR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}Rp${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}Rp${(abs / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)}rb`;
  return `${sign}Rp${abs}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return "-";
  const date = new Date(`${dateStr}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDaysUntilDue(dueDateStr: string): number {
  const today = new Date(`${getTodayISO()}T00:00:00`);
  const due = new Date(`${dueDateStr}T00:00:00`);
  return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function exportTransactionsToCSV(transactions: Transaction[]): void {
  const headers = [
    "ID",
    "Tanggal",
    "Tipe",
    "Kategori",
    "Nominal",
    "Akun",
    "Catatan",
    "Status Sync",
  ];
  const rows = transactions.map((tx) => [
    tx.id,
    tx.date,
    tx.type === "income" ? "Pemasukan" : "Pengeluaran",
    tx.category,
    tx.amount,
    ACCOUNT_LABELS[tx.account],
    `"${(tx.notes || "").replace(/"/g, '""')}"`,
    tx.sync_status,
  ]);

  const csvContent =
    "\uFEFF" +
    [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `kasflow-transaksi-${getTodayISO()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportReportToExcel(
  transactions: Transaction[],
  debts: Debt[]
): void {
  const wb = XLSX.utils.book_new();

  const txData = transactions.map((tx) => ({
    ID: tx.id,
    Tanggal: tx.date,
    Tipe: tx.type === "income" ? "Pemasukan" : "Pengeluaran",
    Kategori: tx.category,
    "Nominal (Rp)": Number(tx.amount),
    Akun: ACCOUNT_LABELS[tx.account],
    Catatan: tx.notes || "",
    "Status Sync": tx.sync_status,
  }));

  const debtData = debts.map((d) => ({
    ID: d.id,
    Tipe: d.type === "payable" ? "Hutang Saya" : "Piutang",
    Kategori: d.category || "Pribadi",
    "Nama Pihak": d.person_name,
    "Nominal Awal (Rp)": Number(d.initial_amount),
    "Sisa (Rp)": Number(d.remaining_amount),
    "Total Cicilan (x)": d.total_installments ?? "-",
    "Cicilan/Bulan (Rp)": d.monthly_installment
      ? Number(d.monthly_installment)
      : "-",
    "Sudah Dicicil (x)": d.debt_payments?.length || 0,
    "Jatuh Tempo": d.due_date,
    Status:
      d.status === "paid"
        ? "Lunas"
        : d.status === "partial"
        ? "Cicilan"
        : "Belum Lunas",
    Catatan: d.notes || "",
    "Status Sync": d.sync_status,
  }));

  const wsTx = XLSX.utils.json_to_sheet(txData);
  const wsDebt = XLSX.utils.json_to_sheet(debtData);

  XLSX.utils.book_append_sheet(wb, wsTx, "Transaksi");
  XLSX.utils.book_append_sheet(wb, wsDebt, "Hutang_Piutang");

  XLSX.writeFile(wb, `kasflow-laporan-${getTodayISO()}.xlsx`);
}
