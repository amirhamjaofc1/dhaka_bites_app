"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MailCheck,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Terminal,
  UserPlus,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";

type SignupStep = "details" | "email_verify" | "qr_verify" | "complete";

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<SignupStep>("details");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [verificationCode, setVerificationCode] = useState("");
  const [devDemoCode, setDevDemoCode] = useState<string | null>(null);

  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [mobileVerifyUrl, setMobileVerifyUrl] = useState<string>("");
  const [qrStatus, setQrStatus] = useState<"pending" | "completed" | "expired">("pending");

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function requestEmailDemoCode(targetEmail: string) {
    const res = await fetch(`${API_BASE_URL}/api/verification/email-code/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail }),
    });
    const data = await res.json();
    if (res.ok && data.devDemoCode) {
      setDevDemoCode(data.devDemoCode);
    }
  }

  async function startQrDemoSession(targetEmail: string) {
    setError(null);
    setQrStatus("pending");
    try {
      const res = await fetch(`${API_BASE_URL}/api/verification/qr-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start QR demo session.");
        return;
      }

      const lanHost =
        process.env.NEXT_PUBLIC_LAN_IP?.trim() ||
        (typeof window !== "undefined" ? window.location.hostname : "localhost");
      const port = typeof window !== "undefined" && window.location.port ? `:${window.location.port}` : ":3000";
      const protocol = typeof window !== "undefined" ? window.location.protocol : "http:";
      const url = `${protocol}//${lanHost}${port}/mobile-verify?token=${data.token}`;

      const dataUrl = await QRCode.toDataURL(url, { width: 220, margin: 2 });
      setQrToken(data.token);
      setMobileVerifyUrl(url);
      setQrDataUrl(dataUrl);
    } catch {
      setError("Failed to generate QR verification session.");
    }
  }

  // Poll QR session status every 2 seconds while on qr_verify step
  useEffect(() => {
    if (step !== "qr_verify" || !qrToken || qrStatus !== "pending") {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/verification/qr-session/${qrToken}/status`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === "completed") {
          setQrStatus("completed");
          setStep("complete");
          router.refresh();
        } else if (data.status === "expired") {
          setQrStatus("expired");
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [step, qrToken, qrStatus, router]);

  async function handleSignupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!agreedToTerms) {
      setError("You must accept the Privacy Notice and Terms of Use.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        setError(result.error.message || "Could not create account. Please try again.");
        setIsSubmitting(false);
        return;
      }

      await requestEmailDemoCode(email.trim().toLowerCase());
      setStep("email_verify");
    } catch {
      setError("Could not create account. Ensure the Express server is running.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyEmailCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch(`${API_BASE_URL}/api/verification/email-code/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          code: verificationCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setIsSubmitting(false);
        return;
      }

      await startQrDemoSession(normalizedEmail);
      setStep("qr_verify");
    } catch {
      setError("Network error verifying code.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="container mx-auto flex min-h-[80vh] max-w-lg items-center justify-center px-4 py-12">
      <Card className="w-full">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Join Dhaka Bites</CardTitle>
          <CardDescription>
            {step === "details" && "Step 1: Create your community account."}
            {step === "email_verify" && "Step 2: Local Dev Email Verification Demo"}
            {step === "qr_verify" && "Step 3: Mobile QR Face-Check Demo (Simulated)"}
            {step === "complete" && "Registration & Demo Verification Complete!"}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === "details" && (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ayesha Rahman"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email Address</Label>
                <Input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ayesha@example.com"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="signup-password">Password (min 8)</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-input accent-orange-600"
                />
                <span>
                  I agree to the Dhaka Bites{" "}
                  <Link href="/legal" className="text-orange-600 hover:underline font-medium">
                    Terms of Use & Privacy Notice
                  </Link>
                  .
                </span>
              </label>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
              >
                <UserPlus className="mr-2 h-4 w-4" />
                {isSubmitting ? "Creating account..." : "Create Account & Continue"}
              </Button>
            </form>
          )}

          {step === "email_verify" && (
            <form onSubmit={handleVerifyEmailCode} className="space-y-4">
              {devDemoCode && (
                <div className="rounded-lg border border-amber-500/50 bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5" />
                    LOCAL DEV DEMO — NO REAL EMAIL SENT
                  </p>
                  <p className="mt-1">
                    Enter this 6-digit verification code:{" "}
                    <span className="font-mono font-bold text-sm">{devDemoCode}</span>
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="verify-code">6-Digit Verification Code</Label>
                <Input
                  id="verify-code"
                  type="text"
                  required
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="123456"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                >
                  <MailCheck className="mr-2 h-4 w-4" />
                  {isSubmitting ? "Verifying..." : "Verify Code"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => requestEmailDemoCode(email.trim().toLowerCase())}
                >
                  Resend
                </Button>
              </div>
            </form>
          )}

          {step === "qr_verify" && (
            <div className="space-y-4">
              <div className="rounded-lg border border-amber-500/50 bg-amber-50 p-3 text-xs text-amber-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-amber-700" />
                  DEMO MODE — NOT REAL IDENTITY VERIFICATION
                </p>
                <p>
                  This simulated check demonstrates a QR-linked mobile camera preview. No face
                  images, video frames, or biometrics are ever captured or stored.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border bg-muted/20 p-5">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR code for mobile demo check"
                    className="h-48 w-48 rounded-lg border bg-white p-2"
                  />
                ) : (
                  <div className="flex h-48 w-48 items-center justify-center text-xs text-muted-foreground">
                    <QrCode className="mr-2 h-5 w-5 animate-pulse" />
                    Generating QR...
                  </div>
                )}

                <p className="mt-3 text-xs font-medium text-center">
                  {qrStatus === "expired"
                    ? "Session expired. Generate a new QR code below."
                    : "Waiting for mobile browser confirmation..."}
                </p>
              </div>

              <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1.5">
                <p className="font-semibold text-foreground">Testing on your phone (Same Wi-Fi):</p>
                <p>
                  Set <code className="font-mono bg-background px-1 rounded">NEXT_PUBLIC_LAN_IP</code>{" "}
                  in <code className="font-mono">dhaka_bites_client/.env.local</code> to your
                  computer&apos;s Wi-Fi IPv4 (e.g. <code className="font-mono">192.168.1.x</code>).
                  Mobile browsers may require HTTPS (or Chrome&apos;s insecure-origin flag) for{" "}
                  <code className="font-mono">getUserMedia</code> camera access on LAN IPs.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {mobileVerifyUrl && (
                  <Link
                    href={mobileVerifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonVariants({ variant: "outline" }), "w-full")}
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open in Local Browser Tab (Single-Laptop Fallback)
                  </Link>
                )}

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => startQrDemoSession(email.trim().toLowerCase())}
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Refresh QR
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="flex-1"
                    onClick={() => setStep("complete")}
                  >
                    Skip Demo Check
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === "complete" && (
            <div className="space-y-4 text-center py-2">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <p className="text-sm text-muted-foreground">
                Your Dhaka Bites account is ready!{" "}
                {qrStatus === "completed"
                  ? "Simulated mobile demo check recorded."
                  : "You can run the demo check anytime from your profile."}
              </p>
              <div className="flex flex-col gap-2">
                <Link
                  href="/explore"
                  className={cn(
                    buttonVariants(),
                    "w-full bg-orange-600 hover:bg-orange-700 text-white"
                  )}
                >
                  Explore Dhaka Restaurants
                </Link>
                <Link
                  href="/profile"
                  className={cn(buttonVariants({ variant: "outline" }), "w-full")}
                >
                  View My Profile
                </Link>
              </div>
            </div>
          )}

          <p className="text-center text-sm text-muted-foreground pt-2">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-orange-600 hover:underline">
              Sign In
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
