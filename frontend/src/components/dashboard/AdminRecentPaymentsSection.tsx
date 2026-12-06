"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch, getReceiptPdfUrl } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Payment } from "@/types";
import { Receipt, ArrowRight, Download } from "lucide-react";

export function AdminRecentPaymentsSection({ refreshKey = 0 }: { refreshKey?: number }) {
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch("/payments?limit=6")
      .then((res) => {
        if (active && Array.isArray(res)) setRecentPayments(res.slice(0, 6));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <Receipt className="h-5 w-5 text-indigo-600" />
          Recent Fee Payments
        </CardTitle>
        <Link href="/admin/payments">
          <Button variant="ghost" size="sm" className="gap-1 text-indigo-600">
            View All <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : recentPayments.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            No payments recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentPayments.map((p: any) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {p.student_profiles?.users?.full_name || p.student_name || "Student"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(p.payment_date)} • {(p.payment_method || "cash").toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-slate-900">
                    {formatCurrency(Number(p.amount || 0))}
                  </span>
                  <Badge variant={p.status === "completed" ? "success" : "warning"}>
                    {p.status}
                  </Badge>
                  {p.receipt_number && (
                    <a href={getReceiptPdfUrl(p.receipt_number)} target="_blank" rel="noreferrer">
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Download className="h-4 w-4" />
                      </Button>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
