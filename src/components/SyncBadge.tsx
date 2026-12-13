"use client";

import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { SyncStatus } from "@/types/finance";

interface SyncBadgeProps {
  status: SyncStatus;
  compact?: boolean;
}

export function SyncBadge({ status, compact = false }: SyncBadgeProps) {
  if (status === "synced") {
    return (
      <span
        title="Tersinkron ke Google Sheets"
        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200/70"
      >
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        {!compact && <span>Sheets</span>}
      </span>
    );
  }

  if (status === "failed") {
    return (
      <span
        title="Gagal sinkron ke Google Sheets"
        className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700 border border-rose-200/70"
      >
        <AlertCircle className="h-3 w-3 shrink-0" />
        {!compact && <span>Gagal Sync</span>}
      </span>
    );
  }

  return (
    <span
      title="Menunggu sinkronisasi ke Google Sheets"
      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200/70"
    >
      <Clock className="h-3 w-3 shrink-0" />
      {!compact && <span>Pending</span>}
    </span>
  );
}
