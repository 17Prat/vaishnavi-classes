"use client";

import React, { useEffect, useState } from "react";
import { Charts } from "@/components/dashboard/Charts";
import { apiFetch } from "@/lib/api";

export function AdminChartsSection({ refreshKey = 0 }: { refreshKey?: number }) {
  const [chartsData, setChartsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch("/dashboard/charts")
      .then((res) => {
        if (active) setChartsData(res);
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        <div className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  return <Charts chartsData={chartsData} />;
}
