"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { API_BASE_URL } from "@/lib/api";

interface ReportDialogProps {
  targetType: "review" | "restaurant";
  reviewId?: string;
  restaurantId?: string;
  label?: string;
}

export function ReportDialog({
  targetType,
  reviewId,
  restaurantId,
  label = "Report",
}: ReportDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<
    "spam" | "offensive" | "fake_suspected" | "inaccurate_info" | "other"
  >("spam");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          targetType,
          ...(reviewId ? { reviewId } : {}),
          ...(restaurantId ? { restaurantId } : {}),
          reason,
          ...(details.trim() ? { details: details.trim() } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit report.");
        setIsSubmitting(false);
        return;
      }

      setSubmitted(true);
    } catch {
      setError("Network error submitting report.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
      >
        <Flag className="mr-1 h-3.5 w-3.5" />
        {label}
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-background p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base">
                Report {targetType === "review" ? "Review" : "Restaurant"}
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOpen(false);
                  setError(null);
                }}
              >
                Close
              </Button>
            </div>

            {submitted ? (
              <div className="space-y-3 py-4 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                <p className="text-sm font-medium">
                  Report submitted to Dhaka Bites moderators.
                </p>
                <Button type="button" size="sm" onClick={() => setOpen(false)}>
                  Done
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {error && (
                  <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor={`report-reason-${reviewId || restaurantId}`}>Reason</Label>
                  <select
                    id={`report-reason-${reviewId || restaurantId}`}
                    value={reason}
                    onChange={(e) =>
                      setReason(
                        e.target.value as
                          | "spam"
                          | "offensive"
                          | "fake_suspected"
                          | "inaccurate_info"
                          | "other"
                      )
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="spam">Spam or promotional content</option>
                    <option value="offensive">Offensive or abusive language</option>
                    <option value="fake_suspected">Suspected fake or duplicate review</option>
                    <option value="inaccurate_info">Inaccurate address or info</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`report-details-${reviewId || restaurantId}`}>
                    Additional details (optional)
                  </Label>
                  <textarea
                    id={`report-details-${reviewId || restaurantId}`}
                    rows={3}
                    maxLength={500}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Provide brief context for moderators..."
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    variant="destructive"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting..." : "Submit Report"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

