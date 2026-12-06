"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminSummarySection } from "@/components/dashboard/AdminSummarySection";
import { AdminChartsSection } from "@/components/dashboard/AdminChartsSection";
import { AdminRecentPaymentsSection } from "@/components/dashboard/AdminRecentPaymentsSection";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { RecordPaymentModal } from "@/components/payments/RecordPaymentModal";
import { CreditCard, UserPlus } from "lucide-react";

export default function AdminDashboardPage() {
  const [showPayModal, setShowPayModal] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleOpenPayModal = async () => {
    setShowPayModal(true);
    if (students.length === 0) {
      try {
        const studs = await apiFetch("/students");
        if (Array.isArray(studs)) setStudents(studs);
      } catch {
        // Ignore
      }
    }
  };

  return (
    <DashboardLayout allowedRoles={["admin"]}>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-indigo-700 via-indigo-600 to-purple-700 rounded-2xl p-5 sm:p-6 text-white shadow-lg shadow-indigo-100">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Admin Financial Overview
            </h2>
            <p className="text-indigo-100 text-xs sm:text-sm mt-1 font-medium">
              Live collection metrics, pending verifications, and institutional fee ledgers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={handleOpenPayModal}
              className="bg-white text-indigo-700 hover:bg-indigo-50 font-semibold shadow-sm gap-2 text-sm px-4 py-2"
            >
              <CreditCard className="h-4 w-4" /> Collect Fee
            </Button>
            <Link href="/admin/students">
              <Button
                variant="outline"
                className="bg-indigo-800/40 border-indigo-300/40 text-white hover:bg-indigo-800/70 text-sm font-semibold px-4 py-2 gap-2"
              >
                <UserPlus className="h-4 w-4" /> Add Student
              </Button>
            </Link>
          </div>
        </div>

        {/* Modular Child Sections with Independent Loading States */}
        <AdminSummarySection refreshKey={refreshKey} />
        <AdminChartsSection refreshKey={refreshKey} />
        <AdminRecentPaymentsSection refreshKey={refreshKey} />
      </div>

      {showPayModal && (
        <RecordPaymentModal
          open={showPayModal}
          onOpenChange={setShowPayModal}
          students={students}
          onSuccess={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </DashboardLayout>
  );
}
