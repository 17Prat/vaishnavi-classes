"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { getCredentialsWhatsAppUrl, openWhatsAppChat } from "@/config/whatsapp";
import { User, KeyRound, CheckCircle2, Send } from "lucide-react";

export default function StudentProfilePage() {
  const { user, updateSession } = useAuth();
  const [newLoginId, setNewLoginId] = useState("");
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [lastUpdatedCreds, setLastUpdatedCreds] = useState<{ loginId: string; password?: string } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.login_id && !newLoginId) {
      setNewLoginId(user.login_id);
    }
  }, [user, newLoginId]);

  const handleChangeCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const payload: Record<string, string> = {
        current_password: currentPwd,
      };
      const trimmedId = newLoginId.trim();
      if (trimmedId && trimmedId !== user?.login_id) {
        payload.new_login_id = trimmedId;
      }
      if (newPwd) {
        payload.new_password = newPwd;
      }
      if (!payload.new_login_id && !payload.new_password) {
        setError("Enter a new User ID or a new Password to update.");
        setLoading(false);
        return;
      }

      const res = await apiFetch("/auth/change-credentials", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (res?.access_token && res?.user) {
        updateSession(res.access_token, res.user);
      }

      setLastUpdatedCreds({
        loginId: res?.user?.login_id || trimmedId || user?.login_id || "",
        password: newPwd || currentPwd,
      });
      setSuccessMsg("Your User ID / Password has been updated successfully!");
      setCurrentPwd("");
      setNewPwd("");
    } catch (err: any) {
      setError(err.message || "Failed to update credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout allowedRoles={["student"]}>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Profile &amp; Login Credentials</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            View your profile and update your User ID / Login ID or Password anytime.
          </p>
        </div>

        {/* Profile Card */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <User className="h-4 w-4 text-indigo-600" /> Student Profile Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">User ID / Login ID:</span>
              <span className="font-mono font-bold text-indigo-700">{user?.login_id}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Full Name:</span>
              <span className="font-semibold text-slate-800">{user?.full_name}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Mobile:</span>
              <span className="font-mono text-slate-800">{user?.phone || "Not specified"}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Email:</span>
              <span className="text-slate-800">{user?.email || "Not specified"}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Institution:</span>
              <span className="font-semibold text-slate-800">{user?.institute_name}</span>
            </div>
          </CardContent>
        </Card>

        {/* Change Login ID & Password Card */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-purple-600" /> Change User ID / Login ID &amp; Password
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            {successMsg && (
              <div className="p-3 mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs space-y-2 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
                {lastUpdatedCreds && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      openWhatsAppChat(
                        getCredentialsWhatsAppUrl(
                          {
                            fullName: user?.full_name || "Student",
                            loginId: lastUpdatedCreds.loginId,
                            password: lastUpdatedCreds.password,
                          },
                          user?.phone || ""
                        )
                      )
                    }
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" /> Send Updated Details to My WhatsApp
                  </Button>
                )}
              </div>
            )}
            {error && (
              <div className="p-3 mb-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleChangeCredentials} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  User ID / Login ID
                </label>
                <Input
                  type="text"
                  placeholder="e.g. STU0001 or your custom username"
                  value={newLoginId}
                  onChange={(e) => setNewLoginId(e.target.value)}
                  className="font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  You can set a custom Login ID (min 3 characters: letters, numbers, ., _, -, @).
                </p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Current Password *</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  New Password <span className="text-slate-400 font-normal">(Optional if only changing User ID)</span>
                </label>
                <Input
                  type="password"
                  placeholder="Min 6 characters"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={loading} className="gap-2 text-xs">
                {loading ? "Updating..." : "Update Login ID / Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
