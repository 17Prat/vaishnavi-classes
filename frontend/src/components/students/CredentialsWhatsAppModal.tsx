"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import {
  formatCredentialsWhatsAppMessage,
  getCredentialsWhatsAppUrl,
  openWhatsAppChat,
} from "@/config/whatsapp";
import { KeyRound, Send, Copy, Check, CheckCircle2 } from "lucide-react";

export interface StudentCredentialTarget {
  id: string;
  full_name: string;
  login_id?: string;
  student_id?: string;
  phone?: string;
  guardian_phone?: string;
  batch_name?: string;
  initial_password?: string;
}

interface CredentialsWhatsAppModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentCredentialTarget | null;
  onUpdated?: () => void;
}

export function CredentialsWhatsAppModal({
  open,
  onOpenChange,
  student,
  onUpdated,
}: CredentialsWhatsAppModalProps) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [targetPhone, setTargetPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (student && open) {
      setLoginId(student.login_id || student.student_id || "");
      setPassword(student.initial_password || "");
      setTargetPhone(student.phone || student.guardian_phone || "");
      setError("");
      setSavedNotice(student.initial_password ? "Student account created! Send Login ID & Password on WhatsApp below." : "");
      setCopied(false);
    }
  }, [student, open]);

  if (!student) return null;

  const waPayload = {
    fullName: student.full_name,
    loginId: loginId.trim() || student.login_id || student.student_id || "",
    password: password || undefined,
    courseName: student.batch_name || undefined,
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSavedNotice("");
    setSaving(true);
    try {
      const payload: Record<string, string> = {};
      const origId = student.login_id || student.student_id || "";
      if (loginId.trim() && loginId.trim() !== origId) {
        payload.login_id = loginId.trim();
      }
      if (password.trim()) {
        payload.password = password.trim();
      }
      if (!payload.login_id && !payload.password) {
        setSavedNotice("No changes made. You can still send the details on WhatsApp below.");
        setSaving(false);
        return;
      }

      const res = await apiFetch(`/students/${student.id}/credentials`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      const updatedId = res?.login_id || loginId.trim() || origId;
      if (res?.login_id) setLoginId(res.login_id);
      onUpdated?.();
      onOpenChange(false);
      openWhatsAppChat(
        getCredentialsWhatsAppUrl(
          {
            fullName: student.full_name,
            loginId: updatedId,
            password: password.trim() || undefined,
            courseName: student.batch_name || undefined,
          },
          targetPhone
        )
      );
    } catch (err: any) {
      setError(err.message || "Failed to update student credentials");
    } finally {
      setSaving(false);
    }
  };

  const handleSendWhatsApp = () => {
    const url = getCredentialsWhatsAppUrl(waPayload, targetPhone);
    openWhatsAppChat(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatCredentialsWhatsAppMessage(waPayload));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-indigo-600" />
          Student Login ID, Password &amp; WhatsApp
        </DialogTitle>
        <DialogDescription className="text-xs">
          Set or change {student.full_name}&apos;s User ID / Password and send directly to their WhatsApp.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 my-2 text-xs">
        {savedNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{savedNotice}</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSaveCredentials} className="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                User ID / Login ID
              </label>
              <Input
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="e.g. STU0001 or rahul_10"
                className="h-9 text-xs font-mono bg-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Password {student.initial_password ? "(Current)" : "(Enter new to reset)"}
              </label>
              <Input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 chars (e.g. student123)"
                className="h-9 text-xs font-mono bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={saving} className="h-8 text-xs font-bold bg-indigo-600 hover:bg-indigo-700">
              {saving ? "Saving..." : "Save / Update User ID & Password"}
            </Button>
          </div>
        </form>

        {/* WhatsApp Target & Preview */}
        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
          <div>
            <label className="text-[11px] font-bold text-emerald-900 block mb-1">
              Student WhatsApp Number
            </label>
            <Input
              type="tel"
              value={targetPhone}
              onChange={(e) => setTargetPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className="h-9 text-xs font-mono bg-white"
            />
          </div>

          <div className="p-2.5 rounded-lg bg-white border border-emerald-100 text-[11px] text-slate-700 whitespace-pre-wrap font-mono leading-relaxed max-h-36 overflow-y-auto">
            {formatCredentialsWhatsAppMessage(waPayload)}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              onClick={handleSendWhatsApp}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5 h-10"
            >
              <Send className="h-4 w-4" /> Send on Student&apos;s WhatsApp
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleCopy}
              className="text-xs font-bold gap-1.5 h-10 border-emerald-300 text-emerald-800"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
