"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  Save,
  ShieldAlert,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending, refetch } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;

  const [displayName, setDisplayName] = useState<string | null>(null);
  const [nameStatus, setNameStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [isSavingName, setIsSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [isSavingPw, setIsSavingPw] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login");
    }
  }, [isPending, user, router]);

  if (isPending || !user) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-12 text-sm text-muted-foreground">
        Loading profile...
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setNameStatus(null);
    setIsSavingName(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/users/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: (displayName ?? user?.name ?? "").trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNameStatus({ type: "err", msg: data.error || "Could not update name." });
      } else {
        setNameStatus({ type: "ok", msg: "Display name updated." });
        await refetch();
      }
    } catch {
      setNameStatus({ type: "err", msg: "Network error updating profile." });
    } finally {
      setIsSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwStatus(null);

    if (newPassword.length < 8) {
      setPwStatus({ type: "err", msg: "New password must be at least 8 characters." });
      return;
    }

    setIsSavingPw(true);
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });

      if (result.error) {
        setPwStatus({
          type: "err",
          msg: result.error.message || "Could not change password.",
        });
      } else {
        setPwStatus({ type: "ok", msg: "Password updated successfully." });
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setPwStatus({ type: "err", msg: "Network error changing password." });
    } finally {
      setIsSavingPw(false);
    }
  }

  async function handleLogout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-600 text-xl font-bold text-white">
            {initials || <User className="h-7 w-7" />}
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
            <p className="text-sm text-muted-foreground">
              Private Email (only visible to you): <span className="font-medium">{user.email}</span>
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Member since{" "}
              {new Date(user.createdAt).toLocaleDateString("en-GB", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>
        </div>

        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </div>

      {/* Verification Status Badges */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account & Demo Verification Status</CardTitle>
          <CardDescription>
            Status indicators for local dev email verification and simulated mobile QR check.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          <Badge variant={user.emailVerified ? "default" : "secondary"}>
            {user.emailVerified ? "Email Demo Verified" : "Email Demo Pending"}
          </Badge>
          <Badge variant="outline" className="border-amber-500/50 bg-amber-50 text-amber-900">
            <ShieldAlert className="mr-1.5 h-3.5 w-3.5 text-amber-700" />
            {user.demoFaceCheckCompletedAt
              ? "Simulated Demo Check Completed (Not Real ID Verification)"
              : "Simulated Demo Check: Not Completed"}
          </Badge>
          {user.role === "admin" && (
            <Badge className="bg-orange-600 text-white">Administrator</Badge>
          )}
        </CardContent>
      </Card>

      {/* Edit Profile Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Edit Display Name</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveName} className="space-y-4">
            {nameStatus && (
              <div
                className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
                  nameStatus.type === "ok"
                    ? "border-emerald-500/40 bg-emerald-50 text-emerald-900"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                {nameStatus.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{nameStatus.msg}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Display Name</Label>
              <Input
                id="profile-name"
                required
                minLength={2}
                maxLength={80}
                value={displayName ?? user.name}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              disabled={isSavingName}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <Save className="mr-2 h-4 w-4" />
              {isSavingName ? "Saving..." : "Save Name"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change Password Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {pwStatus && (
              <div
                className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
                  pwStatus.type === "ok"
                    ? "border-emerald-500/40 bg-emerald-50 text-emerald-900"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                {pwStatus.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{pwStatus.msg}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="current-pw">Current Password</Label>
                <Input
                  id="current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">New Password (min 8 chars)</Label>
                <Input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <Button type="submit" variant="outline" disabled={isSavingPw}>
              <KeyRound className="mr-2 h-4 w-4" />
              {isSavingPw ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
