/**
 * ============================================================================
 * KASFLOW — Google Apps Script Webhook (100% Free Tier)
 * ============================================================================
 * Cara pasang:
 * 1. Buka Google Sheets baru (misal: "Laporan Keuangan KasFlow").
 * 2. Klik menu Extensions -> Apps Script.
 * 3. Hapus kode default, tempel seluruh kode ini, lalu simpan (Ctrl+S).
 * 4. (Opsional) Ubah WEBHOOK_SECRET di bawah ini agar sama dengan
 *    GOOGLE_SHEETS_WEBHOOK_SECRET di Vercel/.env.local.
 * 5. Klik Deploy -> New deployment -> pilih jenis "Web app".
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Klik Deploy, izinkan akses, lalu salin Web App URL ke environment variable
 *    GOOGLE_SHEETS_WEBHOOK_URL di .env.local / Vercel.
 */

const WEBHOOK_SECRET = ""; // Opsional: isi dengan string acak, samakan dengan env GOOGLE_SHEETS_WEBHOOK_SECRET

const SHEET_TRANSACTIONS = "Transaksi";
const SHEET_DEBTS = "Hutang_Piutang";

const TX_HEADERS = [
  "ID",
  "Tanggal",
  "Tipe",
  "Kategori",
  "Nominal (Rp)",
  "Akun",
  "Catatan",
  "Dibuat Pada",
  "Terakhir Sync"
];

const DEBT_HEADERS = [
  "ID",
  "Tipe",
  "Kategori",
  "Nama Pihak",
  "Nominal Awal (Rp)",
  "Sisa (Rp)",
  "Total Cicilan (x)",
  "Cicilan/Bulan (Rp)",
  "Sudah Dicicil (x)",
  "Jatuh Tempo",
  "Status",
  "Catatan",
  "Dibuat Pada",
  "Terakhir Sync"
];

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#0f172a");
    headerRange.setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function upsertRows(sheet, rows) {
  if (!rows || rows.length === 0) return 0;

  const lastRow = sheet.getLastRow();
  const idToRowIndex = {};

  if (lastRow > 1) {
    const existingIds = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < existingIds.length; i++) {
      const id = String(existingIds[i][0] || "");
      if (id) idToRowIndex[id] = i + 2;
    }
  }

  let count = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const id = String(row[0]);
    if (idToRowIndex[id]) {
      sheet.getRange(idToRowIndex[id], 1, 1, row.length).setValues([row]);
    } else {
      sheet.appendRow(row);
      idToRowIndex[id] = sheet.getLastRow();
    }
    count++;
  }
  return count;
}

function formatTransactionRow(tx, syncedAt) {
  return [
    tx.id,
    tx.date,
    tx.type === "income" ? "Pemasukan" : "Pengeluaran",
    tx.category,
    Number(tx.amount),
    tx.account === "cash" ? "Tunai" : tx.account === "bank" ? "Bank" : "E-Wallet",
    tx.notes || "",
    tx.created_at || "",
    syncedAt
  ];
}

function formatDebtRow(debt, syncedAt) {
  const statusMap = {
    unpaid: "Belum Lunas",
    partial: "Cicilan",
    paid: "Lunas"
  };
  const paidCount = Array.isArray(debt.debt_payments)
    ? debt.debt_payments.length
    : 0;
  return [
    debt.id,
    debt.type === "payable" ? "Hutang Saya" : "Piutang",
    debt.category || "Pribadi",
    debt.person_name,
    Number(debt.initial_amount),
    Number(debt.remaining_amount),
    debt.total_installments || "",
    debt.monthly_installment ? Number(debt.monthly_installment) : "",
    paidCount,
    debt.due_date,
    statusMap[debt.status] || debt.status,
    debt.notes || "",
    debt.created_at || "",
    syncedAt
  ];
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");

    if (WEBHOOK_SECRET && payload.secret !== WEBHOOK_SECRET) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "Unauthorized secret" })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const syncedAt = new Date().toISOString();
    let syncedTransactions = 0;
    let syncedDebts = 0;

    if (payload.entity === "transaction" && payload.data) {
      const sheet = getOrCreateSheet(SHEET_TRANSACTIONS, TX_HEADERS);
      syncedTransactions = upsertRows(sheet, [formatTransactionRow(payload.data, syncedAt)]);
    } else if (payload.entity === "debt" && payload.data) {
      const sheet = getOrCreateSheet(SHEET_DEBTS, DEBT_HEADERS);
      syncedDebts = upsertRows(sheet, [formatDebtRow(payload.data, syncedAt)]);
    } else if (payload.entity === "batch") {
      if (Array.isArray(payload.transactions) && payload.transactions.length > 0) {
        const txSheet = getOrCreateSheet(SHEET_TRANSACTIONS, TX_HEADERS);
        const txRows = payload.transactions.map(function (tx) {
          return formatTransactionRow(tx, syncedAt);
        });
        syncedTransactions = upsertRows(txSheet, txRows);
      }
      if (Array.isArray(payload.debts) && payload.debts.length > 0) {
        const debtSheet = getOrCreateSheet(SHEET_DEBTS, DEBT_HEADERS);
        const debtRows = payload.debts.map(function (d) {
          return formatDebtRow(d, syncedAt);
        });
        syncedDebts = upsertRows(debtSheet, debtRows);
      }
    }

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        syncedAt: syncedAt,
        syncedTransactions: syncedTransactions,
        syncedDebts: syncedDebts
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: "KasFlow Google Sheets Sync" })
  ).setMimeType(ContentService.MimeType.JSON);
}
