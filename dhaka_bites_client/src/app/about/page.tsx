import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, ShieldAlert, Star, UtensilsCrossed } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Dhaka Bites",
  description:
    "Learn about the Dhaka Bites university project, sample data disclosure, and honest security limitations.",
};

export default function AboutPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 space-y-8">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">
          <UtensilsCrossed className="h-3.5 w-3.5" />
          University Software Engineering Project
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          About Dhaka Bites
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Dhaka Bites is a community-powered restaurant discovery and review platform built
          for Dhaka, Bangladesh. It combines OpenStreetMap neighborhood discovery with
          transparent 7-category dining ratings.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MapPin className="h-5 w-5 text-orange-600" />
              Sample Data Disclosure
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            Seeded restaurant listings on Dhaka Bites are explicitly marked with a{" "}
            <strong>Sample Data</strong> badge. Coordinates, hours, and descriptions are
            demonstration records created for academic evaluation and do not represent
            official business endorsements.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Star className="h-5 w-5 text-orange-600" />
              Review Integrity Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            To prevent spam and rating manipulation, MongoDB enforces a partial unique index
            allowing strictly <strong>one active review per user per restaurant</strong>, paired
            with rate limiting, HTML sanitization, and an immutable admin moderation audit log.
          </CardContent>
        </Card>
      </div>

      <Card className="border-amber-500/50 bg-amber-50/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-amber-950">
            <ShieldAlert className="h-5 w-5 text-amber-700" />
            Honest Architectural Limitations (Demo Verification)
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-amber-950/90 space-y-2 leading-relaxed">
          <p>
            Dhaka Bites includes a <strong>development-only email verification code demo</strong>{" "}
            and a <strong>QR-linked mobile camera preview demo</strong>.
          </p>
          <p>
            These flows are strictly educational demonstrations. The simulated face-check
            does <strong>not</strong> prove real-world identity, does <strong>not</strong>{" "}
            perform biometric matching, and cannot prevent Sybil/duplicate accounts without a
            regulated KYC identity provider. No camera images, video frames, or biometric
            templates are ever captured or stored.
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/explore"
          className={cn(buttonVariants(), "bg-orange-600 hover:bg-orange-700 text-white")}
        >
          Explore Restaurants
        </Link>
        <Link href="/legal" className={buttonVariants({ variant: "outline" })}>
          Read Privacy Notice & Terms
        </Link>
      </div>
    </div>
  );
}

