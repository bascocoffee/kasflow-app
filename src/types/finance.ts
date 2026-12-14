export type TransactionType = "income" | "expense";
export type AccountType = "cash" | "bank" | "ewallet";
export type DebtType = "payable" | "receivable";
export type DebtStatus = "unpaid" | "partial" | "paid";
export type SyncStatus = "pending" | "synced" | "failed";

export interface Transaction {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  amount: number;
  account: AccountType;
  notes: string;
  sync_status: SyncStatus;
  synced_at?: string | null;
  created_at: string;
}

export interface DebtPayment {
  id: string;
  debt_id: string;
  amount_paid: number;
  payment_date: string; // YYYY-MM-DD
  notes: string;
  created_at: string;
}

export interface Debt {
  id: string;
  user_id: string;
  type: DebtType;
  category?: string | null;
  person_name: string;
  initial_amount: number;
  remaining_amount: number;
  total_installments?: number | null;
  monthly_installment?: number | null;
  due_date: string; // YYYY-MM-DD
  status: DebtStatus;
  notes: string;
  sync_status: SyncStatus;
  synced_at?: string | null;
  created_at: string;
  debt_payments?: DebtPayment[];
}

export const INCOME_CATEGORIES = [
  "Gaji",
  "Freelance",
  "Bisnis",
  "Bonus",
  "Investasi",
  "Piutang Dibayar",
  "Lainnya",
] as const;

export const EXPENSE_CATEGORIES = [
  "Makan & Minum",
  "Transportasi",
  "Tagihan & Utilitas",
  "Belanja",
  "Kesehatan",
  "Hiburan",
  "Bayar Hutang",
  "Lainnya",
] as const;

export const DEBT_CATEGORIES = [
  "Pribadi",
  "Cafe",
  "Bisnis",
  "Keluarga",
  "Bank / Leasing",
  "Supplier",
  "Lainnya",
] as const;

export const ACCOUNT_LABELS: Record<AccountType, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
};
