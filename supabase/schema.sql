-- ============================================================================
-- KASFLOW — Skema Database PostgreSQL (Supabase) + Row Level Security (RLS)
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Aktifkan ekstensi UUID jika belum aktif
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- TABEL 1: transactions (Pencatatan Arus Kas)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  account TEXT NOT NULL CHECK (account IN ('cash', 'bank', 'ewallet')),
  notes TEXT DEFAULT '',
  -- Kolom status sinkronisasi Google Sheets
  sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'failed')),
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABEL 2: debts (Manajemen Hutang & Piutang)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('payable', 'receivable')), -- payable = hutang saya, receivable = piutang (orang berhutang ke saya)
  category TEXT NOT NULL DEFAULT 'Pribadi',
  person_name TEXT NOT NULL,
  initial_amount NUMERIC(15, 2) NOT NULL CHECK (initial_amount > 0),
  remaining_amount NUMERIC(15, 2) NOT NULL CHECK (remaining_amount >= 0),
  total_installments INTEGER DEFAULT NULL CHECK (total_installments IS NULL OR total_installments > 0),
  monthly_installment NUMERIC(15, 2) DEFAULT NULL CHECK (monthly_installment IS NULL OR monthly_installment > 0),
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid')),
  notes TEXT DEFAULT '',
  -- Kolom status sinkronisasi Google Sheets
  sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'failed')),
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT remaining_lte_initial CHECK (remaining_amount <= initial_amount)
);

-- ============================================================================
-- TABEL 3: debt_payments (Riwayat Cicilan / Pelunasan Bertahap)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.debt_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_id UUID NOT NULL REFERENCES public.debts(id) ON DELETE CASCADE,
  amount_paid NUMERIC(15, 2) NOT NULL CHECK (amount_paid > 0),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES (Untuk performa query cepat di mobile dashboard)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_transactions_user_date
  ON public.transactions (user_id, date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_sync_status
  ON public.transactions (user_id, sync_status);

CREATE INDEX IF NOT EXISTS idx_debts_user_due_date
  ON public.debts (user_id, due_date ASC);

CREATE INDEX IF NOT EXISTS idx_debts_user_status
  ON public.debts (user_id, status);

CREATE INDEX IF NOT EXISTS idx_debt_payments_debt_id
  ON public.debt_payments (debt_id, payment_date DESC);

-- ============================================================================
-- TRIGGER OTOMATIS: Recalculate remaining_amount & status saat ada cicilan
-- ============================================================================
CREATE OR REPLACE FUNCTION public.recalculate_debt_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_debt_id UUID;
  v_initial NUMERIC(15, 2);
  v_total_paid NUMERIC(15, 2);
  v_remaining NUMERIC(15, 2);
  v_status TEXT;
BEGIN
  v_debt_id := COALESCE(NEW.debt_id, OLD.debt_id);

  SELECT initial_amount INTO v_initial
  FROM public.debts
  WHERE id = v_debt_id;

  IF v_initial IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(SUM(amount_paid), 0) INTO v_total_paid
  FROM public.debt_payments
  WHERE debt_id = v_debt_id;

  v_remaining := GREATEST(v_initial - v_total_paid, 0);

  IF v_remaining <= 0 THEN
    v_status := 'paid';
  ELSIF v_total_paid > 0 THEN
    v_status := 'partial';
  ELSE
    v_status := 'unpaid';
  END IF;

  UPDATE public.debts
  SET
    remaining_amount = v_remaining,
    status = v_status,
    sync_status = 'pending'
  WHERE id = v_debt_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_recalculate_debt_balance ON public.debt_payments;
CREATE TRIGGER trg_recalculate_debt_balance
AFTER INSERT OR UPDATE OR DELETE ON public.debt_payments
FOR EACH ROW
EXECUTE FUNCTION public.recalculate_debt_balance();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Setiap user HANYA bisa melihat, menambah, mengubah, dan menghapus datanya sendiri
-- ============================================================================
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debt_payments ENABLE ROW LEVEL SECURITY;

-- Policies untuk transactions
DROP POLICY IF EXISTS "Users can view own transactions" ON public.transactions;
CREATE POLICY "Users can view own transactions"
  ON public.transactions FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own transactions" ON public.transactions;
CREATE POLICY "Users can insert own transactions"
  ON public.transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own transactions" ON public.transactions;
CREATE POLICY "Users can update own transactions"
  ON public.transactions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own transactions" ON public.transactions;
CREATE POLICY "Users can delete own transactions"
  ON public.transactions FOR DELETE
  USING (auth.uid() = user_id);

-- Policies untuk debts
DROP POLICY IF EXISTS "Users can view own debts" ON public.debts;
CREATE POLICY "Users can view own debts"
  ON public.debts FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own debts" ON public.debts;
CREATE POLICY "Users can insert own debts"
  ON public.debts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own debts" ON public.debts;
CREATE POLICY "Users can update own debts"
  ON public.debts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own debts" ON public.debts;
CREATE POLICY "Users can delete own debts"
  ON public.debts FOR DELETE
  USING (auth.uid() = user_id);

-- Policies untuk debt_payments (verifikasi kepemilikan melalui tabel induk debts)
DROP POLICY IF EXISTS "Users can view own debt payments" ON public.debt_payments;
CREATE POLICY "Users can view own debt payments"
  ON public.debt_payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.debts d
      WHERE d.id = debt_payments.debt_id AND d.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert own debt payments" ON public.debt_payments;
CREATE POLICY "Users can insert own debt payments"
  ON public.debt_payments FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.debts d
      WHERE d.id = debt_payments.debt_id AND d.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update own debt payments" ON public.debt_payments;
CREATE POLICY "Users can update own debt payments"
  ON public.debt_payments FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.debts d
      WHERE d.id = debt_payments.debt_id AND d.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.debts d
      WHERE d.id = debt_payments.debt_id AND d.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete own debt payments" ON public.debt_payments;
CREATE POLICY "Users can delete own debt payments"
  ON public.debt_payments FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.debts d
      WHERE d.id = debt_payments.debt_id AND d.user_id = auth.uid()
    )
  );

-- ============================================================================
-- GRANT PRIVILEGES (Wajib agar role authenticated bisa akses tabel via RLS)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.debts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.debt_payments TO authenticated;

-- Reload schema cache PostgREST Supabase
NOTIFY pgrst, 'reload schema';
