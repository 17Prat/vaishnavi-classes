"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { apiFetch } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { Student, Batch, FeePlan } from "@/types";
import { RecordPaymentModal } from "@/components/payments/RecordPaymentModal";
import { WhatsAppModal } from "@/components/reminders/WhatsAppModal";
import { CredentialsWhatsAppModal, StudentCredentialTarget } from "@/components/students/CredentialsWhatsAppModal";
import { getCredentialsWhatsAppUrl, openWhatsAppChat } from "@/config/whatsapp";
import { Search, CreditCard, BellRing, UserPlus, KeyRound } from "lucide-react";

export default function StaffStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [feePlans, setFeePlans] = useState<FeePlan[]>([]);
  const [search, setSearch] = useState("");
  const [payModalStudent, setPayModalStudent] = useState<string | null>(null);
  const [waModalStudent, setWaModalStudent] = useState<Student | null>(null);
  const [credModalStudent, setCredModalStudent] = useState<StudentCredentialTarget | null>(null);

  // Staff Add Student State
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [customLoginId, setCustomLoginId] = useState("");
  const [customPassword, setCustomPassword] = useState("student123");
  const [batchId, setBatchId] = useState("");
  const [feePlanId, setFeePlanId] = useState("");
  const [creating, setCreating] = useState(false);

  const loadStudents = async () => {
    try {
      const [studs, bs, fps] = await Promise.all([
        apiFetch("/students"),
        apiFetch("/academic/batches").catch(() => []),
        apiFetch("/fees/plans").catch(() => []),
      ]);
      if (Array.isArray(studs)) setStudents(studs);
      if (Array.isArray(bs)) setBatches(bs);
      if (Array.isArray(fps)) setFeePlans(fps);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await apiFetch("/students", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          phone,
          guardian_phone: guardianPhone || phone,
          custom_login_id: customLoginId.trim() || undefined,
          custom_password: customPassword.trim() || "student123",
          batch_id: batchId || undefined,
          fee_plan_id: feePlanId || undefined,
        }),
      });
      const assignedBatchName = batches.find((b) => b.id === batchId)?.name;
      setShowAddModal(false);
      setFullName("");
      setPhone("");
      setGuardianPhone("");
      setCustomLoginId("");
      setCustomPassword("student123");
      setBatchId("");
      setFeePlanId("");
      loadStudents();

      if (created?.id) {
        const finalLoginId = created.login_id || created.student_id;
        const finalPwd = created.initial_password || customPassword.trim() || "student123";
        const targetPhone = created.phone || phone || guardianPhone;
        openWhatsAppChat(
          getCredentialsWhatsAppUrl(
            {
              fullName: created.full_name || fullName,
              loginId: finalLoginId,
              password: finalPwd,
              courseName: assignedBatchName,
            },
            targetPhone
          ),
          true
        );
        setCredModalStudent({
          id: created.id,
          full_name: created.full_name || fullName,
          login_id: finalLoginId,
          phone: targetPhone,
          guardian_phone: created.guardian_phone || guardianPhone,
          batch_name: assignedBatchName,
          initial_password: finalPwd,
        });
      }
    } catch (err: any) {
      alert("Failed to create student: " + (err.message || "Unknown error"));
    } finally {
      setCreating(false);
    }
  };

  const filtered = (students || []).filter((s) => {
    const q = (search || "").toLowerCase();
    return (
      (s.full_name || "").toLowerCase().includes(q) ||
      (s.student_id || s.login_id || "").toLowerCase().includes(q) ||
      (s.phone && s.phone.includes(q))
    );
  });

  return (
    <DashboardLayout allowedRoles={["staff"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Student Directory &amp; Fee Search</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add students, manage login credentials &amp; WhatsApp, and collect installments.
            </p>
          </div>
          <Button onClick={() => setShowAddModal(true)} className="gap-2 text-xs sm:text-sm font-bold h-10 px-4">
            <UserPlus className="h-4 w-4" /> Add Student
          </Button>
        </div>

        <Card className="shadow-xs border-slate-200">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search student by name, ID (e.g. STU0001), or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-base text-left">
                <thead className="bg-slate-100 text-slate-800 uppercase tracking-wider font-black text-sm border-b-2 border-slate-200">
                  <tr>
                    <th className="py-4 px-5">Student ID</th>
                    <th className="py-4 px-5">Full Name</th>
                    <th className="py-4 px-5">Batch</th>
                    <th className="py-4 px-5">Total Fee</th>
                    <th className="py-4 px-5">Total Paid</th>
                    <th className="py-4 px-5">Remaining Balance</th>
                    <th className="py-4 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5 font-mono font-bold text-indigo-700 text-base">{s.student_id}</td>
                      <td className="py-4 px-5 font-black text-slate-900 text-lg leading-snug">{s.full_name}</td>
                      <td className="py-4 px-5 text-slate-800 font-bold text-base">{s.batch_name || "General"}</td>
                      <td className="py-4 px-5 font-bold text-slate-900 text-base">{formatCurrency(s.total_fee)}</td>
                      <td className="py-4 px-5 font-black text-emerald-700 text-base">{formatCurrency(s.total_paid)}</td>
                      <td className="py-4 px-5 font-black text-amber-700 text-base">{formatCurrency(s.remaining_balance)}</td>
                      <td className="py-4 px-5 text-right space-x-2 whitespace-nowrap">
                        <Button
                          size="sm"
                          onClick={() => setPayModalStudent(s.id)}
                          className="h-9 text-xs font-bold px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs"
                        >
                          <CreditCard className="h-4 w-4 mr-1" /> Pay
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setWaModalStudent(s)}
                          className="h-9 text-xs font-bold px-3.5 text-emerald-800 border-emerald-400 hover:bg-emerald-50 rounded-xl shadow-xs"
                        >
                          <BellRing className="h-4 w-4 mr-1" /> Reminder
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCredModalStudent(s)}
                          className="h-9 text-xs font-bold px-3 text-purple-700 border-purple-300 hover:bg-purple-50 rounded-xl shadow-xs"
                        >
                          <KeyRound className="h-4 w-4 mr-1" /> ID / Pass
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Staff Add Student Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogHeader>
          <DialogTitle className="text-base font-black text-slate-900 flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-indigo-600" /> Add Student &amp; Generate Login
          </DialogTitle>
          <DialogDescription className="text-xs">
            Create student profile with custom or auto-generated User ID &amp; Password to send on WhatsApp.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreateStudent} className="space-y-3 my-2 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-800 block mb-1">Full Name *</label>
              <Input
                placeholder="e.g. Rahul Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="h-10 text-xs"
              />
            </div>
            <div>
              <label className="font-bold text-slate-800 block mb-1">Student WhatsApp Mobile *</label>
              <Input
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="h-10 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-800 block mb-1">
                Custom User ID <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <Input
                placeholder="Auto-generated if blank"
                value={customLoginId}
                onChange={(e) => setCustomLoginId(e.target.value)}
                className="h-10 text-xs font-mono"
              />
            </div>
            <div>
              <label className="font-bold text-slate-800 block mb-1">Password *</label>
              <Input
                placeholder="Default: student123"
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                required
                className="h-10 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-800 block mb-1">Batch</label>
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs"
              >
                <option value="">Select Batch</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-800 block mb-1">Fee Plan</label>
              <select
                value={feePlanId}
                onChange={(e) => setFeePlanId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs"
              >
                <option value="">Select Fee Plan</option>
                {feePlans.map((fp) => (
                  <option key={fp.id} value={fp.id}>
                    {fp.name} (₹{Number(fp.total_amount ?? 0).toLocaleString("en-IN")})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-800 block mb-1">Guardian Phone (if different)</label>
            <Input
              placeholder="Optional"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              className="h-10 text-xs"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button type="submit" disabled={creating} className="bg-indigo-600 hover:bg-indigo-700">
              {creating ? "Creating..." : "Create Student & Get WhatsApp"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {payModalStudent && (
        <RecordPaymentModal
          open={!!payModalStudent}
          onOpenChange={(op) => !op && setPayModalStudent(null)}
          students={students}
          preSelectedStudentId={payModalStudent}
          onSuccess={loadStudents}
        />
      )}

      {waModalStudent && (
        <WhatsAppModal
          open={!!waModalStudent}
          onOpenChange={(op) => !op && setWaModalStudent(null)}
          studentId={waModalStudent.id}
          studentName={waModalStudent.full_name}
          phone={waModalStudent.guardian_phone || waModalStudent.phone || ""}
        />
      )}

      <CredentialsWhatsAppModal
        open={!!credModalStudent}
        onOpenChange={(op) => !op && setCredModalStudent(null)}
        student={credModalStudent}
        onUpdated={loadStudents}
      />
    </DashboardLayout>
  );
}
