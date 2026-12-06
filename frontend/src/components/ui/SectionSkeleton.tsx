"use client";

import React from "react";

export function SectionSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-4 rounded-2xl bg-white border border-slate-200">
      <div className="h-5 w-40 rounded-lg bg-slate-200 animate-pulse" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
      ))}
    </div>
  );
}
