import { NextRequest, NextResponse } from "next/server";

const WEBHOOK_URL = process.env.GOOGLE_SHEETS_WEBHOOK_URL ?? "";
const WEBHOOK_SECRET = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET ?? "";

function isWebhookConfigured(): boolean {
  return Boolean(
    WEBHOOK_URL &&
      WEBHOOK_URL.startsWith("https://") &&
      !WEBHOOK_URL.includes("YOUR_SCRIPT_ID")
  );
}

/**
 * GET /api/sync-sheets
 * Mengecek apakah webhook Google Apps Script sudah dikonfigurasi di server.
 */
export async function GET() {
  return NextResponse.json({
    configured: isWebhookConfigured(),
  });
}

/**
 * POST /api/sync-sheets
 * Meneruskan data transaksi, hutang/piutang, atau batch resync ke Google Apps Script.
 * Body yang didukung:
 * - { entity: "transaction", data: Transaction }
 * - { entity: "debt", data: Debt }
 * - { entity: "batch", transactions: Transaction[], debts: Debt[] }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!isWebhookConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          configured: false,
          error:
            "GOOGLE_SHEETS_WEBHOOK_URL belum dikonfigurasi di environment variables.",
        },
        { status: 503 }
      );
    }

    const payload = {
      ...body,
      secret: WEBHOOK_SECRET,
    };

    const response = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      redirect: "follow",
    });

    const text = await response.text();
    let parsed: { ok?: boolean; error?: string; syncedAt?: string } = {};

    try {
      parsed = JSON.parse(text);
    } catch {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: "Respons dari Google Apps Script bukan JSON valid.",
        },
        { status: 502 }
      );
    }

    if (!response.ok || parsed.ok === false) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: parsed.error || `HTTP ${response.status} dari Google Sheets`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      syncedAt: parsed.syncedAt || new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        configured: isWebhookConfigured(),
        error:
          error instanceof Error
            ? error.message
            : "Gagal menghubungi Google Sheets webhook.",
      },
      { status: 500 }
    );
  }
}
