import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Notice & Terms of Use",
  description: "Dhaka Bites privacy policy, zero biometric storage commitment, and terms of use.",
};

export default function LegalPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          Privacy Notice & Terms of Use
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Dhaka Bites University Project — Transparent Data & Privacy Practices
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">1. Zero Biometric & Camera Data Storage</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2 leading-relaxed">
          <p>
            The QR mobile camera check on <code className="font-mono">/mobile-verify</code>{" "}
            displays a live local <code className="font-mono">getUserMedia</code> preview only
            in your browser. Dhaka Bites <strong>never</strong> captures, uploads, processes,
            or stores face photos, video frames, biometric templates, or device fingerprints.
          </p>
          <p>
            QR session tokens are stored in MongoDB solely as one-way SHA-256 hashes with a
            5-minute expiration and automatic TTL cleanup.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">2. Authentication & Session Cookies</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2 leading-relaxed">
          <p>
            Dhaka Bites uses Better Auth with <code className="font-mono">httpOnly</code>,{" "}
            <code className="font-mono">SameSite=Lax</code> session cookies to keep you signed
            in securely. Your email address is kept private and is visible only to you on your
            profile page and to authorized administrators for moderation.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">3. Community Reviews & Moderation Disclaimer</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2 leading-relaxed">
          <p>
            Reviews reflect the personal opinions of registered community members. Visit status
            badges are clearly labeled as unverified or demo self-reported. Administrators may
            hide or remove reviews that violate community guidelines (spam, offensive content,
            or abuse), and all moderation actions are recorded in an audit log.
          </p>
        </CardContent>
      </Card>

      <div>
        <Link href="/explore" className={buttonVariants({ variant: "outline" })}>
          Return to Explore
        </Link>
      </div>
    </div>
  );
}

