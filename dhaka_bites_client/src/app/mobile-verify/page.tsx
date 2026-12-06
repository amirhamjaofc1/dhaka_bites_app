"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { API_BASE_URL } from "@/lib/api";

function MobileVerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  async function startCamera() {
    setCameraError(null);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Camera API is unavailable. On mobile LAN IPs, browsers require HTTPS (or localhost) for getUserMedia."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        "Camera permission was denied or no camera was found. You can still test the simulated confirmation below."
      );
    }
  }

  async function handleCompleteDemoCheck() {
    if (!token) {
      setSubmitError("Missing QR verification token in URL.");
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      // Submits ONLY { demoConfirmed: true } — NEVER captures or uploads frames/biometrics
      const res = await fetch(`${API_BASE_URL}/api/verification/qr-session/${token}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoConfirmed: true }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Could not complete demo check.");
        setIsSubmitting(false);
        return;
      }

      stopCamera();
      setCompleted(true);
    } catch {
      setSubmitError("Network error contacting Dhaka Bites API.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="container mx-auto flex min-h-[80vh] max-w-md items-center justify-center px-4 py-10">
      <Card className="w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 rounded-lg border border-amber-500/60 bg-amber-100 px-3 py-2 text-xs font-bold text-amber-950 flex items-center justify-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
            <span>DEMO MODE — THIS DOES NOT VERIFY A REAL IDENTITY</span>
          </div>
          <CardTitle className="text-xl font-bold">Mobile Camera Demo Check</CardTitle>
          <CardDescription>
            Camera access is used solely for a local live preview. No photos, video frames, or
            biometric templates are ever captured, uploaded, or stored.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!token && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Invalid or missing QR session token.</span>
            </div>
          )}

          {completed ? (
            <div className="space-y-3 py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h3 className="font-semibold text-lg">Simulated Demo Check Complete</h3>
              <p className="text-sm text-muted-foreground">
                Your desktop browser will advance automatically. You can close this tab now.
              </p>
            </div>
          ) : (
            <>
              {/* Live Camera Preview Box */}
              <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border bg-stone-950 text-stone-400">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={cameraActive ? "h-full w-full object-cover scale-x-[-1]" : "hidden"}
                />
                {!cameraActive && (
                  <div className="flex flex-col items-center gap-2 p-4 text-center text-xs">
                    <Camera className="h-8 w-8 text-stone-500" />
                    <span>Live camera preview is off</span>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-50 p-3 text-xs text-amber-900">
                  {cameraError}
                </div>
              )}

              {submitError && (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex gap-2">
                {!cameraActive ? (
                  <Button type="button" variant="outline" onClick={startCamera} className="flex-1">
                    <Camera className="mr-2 h-4 w-4" />
                    Start Camera Preview
                  </Button>
                ) : (
                  <>
                    <Button type="button" variant="outline" onClick={startCamera} className="flex-1">
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Retake / Restart
                    </Button>
                    <Button type="button" variant="ghost" onClick={stopCamera}>
                      <XCircle className="mr-1.5 h-4 w-4" />
                      Cancel
                    </Button>
                  </>
                )}
              </div>

              <Button
                type="button"
                disabled={isSubmitting || !token}
                onClick={handleCompleteDemoCheck}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {isSubmitting ? "Submitting..." : "Complete Simulated Demo Check"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function MobileVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">
          Loading mobile demo check...
        </div>
      }
    >
      <MobileVerifyContent />
    </Suspense>
  );
}

