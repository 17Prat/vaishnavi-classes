"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StatCards } from "@/components/dashboard/StatCards";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { DashboardSummary } from "@/types";
import { ShieldAlert, ArrowRight } from "lucide-react";

export function AdminSummarySection({ refreshKey = 0 }: { refreshKey?: number }) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch("/dashboard/summary")
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse p-4" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {summary && (summary.pending_verifications_count ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold">
                {summary.pending_verifications_count} Pending UPI Verification(s)
              </p>
              <p className="text-xs text-amber-800">
                Verify UTR numbers to issue official receipts.
              </p>
            </div>
          </div>
          <Link href="/admin/payments">
            <Button size="sm" variant="outline" className="border-amber-300 text-amber-900 hover:bg-amber-100 gap-1">
              Verify Now <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      )}
      <StatCards summary={summary} />
    </div>
  );
}
