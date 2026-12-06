"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Flag,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  MessageSquareWarning,
  Plus,
  Shield,
  Store,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import { API_BASE_URL } from "@/lib/api";
import { CUISINES, DHAKA_AREAS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Restaurant } from "@/types/restaurant";

type AdminTab = "overview" | "pending" | "restaurants" | "reviews" | "reports" | "users" | "logs";

interface OverviewStats {
  totalRestaurants: number;
  activeRestaurants: number;
  pendingApprovals?: number;
  totalUsers: number;
  publishedReviews: number;
  hiddenReviews: number;
  pendingReports: number;
}

interface AdminReview {
  _id: string;
  userName: string;
  overallRating: number;
  body: string;
  status: "published" | "pending" | "hidden" | "removed";
  createdAt: string;
  restaurantId?: { name: string; slug: string } | string;
}

interface AdminReport {
  _id: string;
  targetType: "review" | "restaurant";
  reason: string;
  details?: string;
  status: "pending" | "resolved" | "dismissed";
  createdAt: string;
  reviewId?: { body: string; userName: string; overallRating: number } | null;
  restaurantId?: { name: string; slug: string } | null;
}

interface AdminUser {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role?: string;
  status?: string;
  emailVerified?: boolean;
  demoFaceCheckCompletedAt?: string | null;
  createdAt?: string;
}

interface AuditLog {
  _id: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState<AdminTab>("overview");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [pendingRestaurants, setPendingRestaurants] = useState<Restaurant[]>([]);
  const [submissionFilter, setSubmissionFilter] = useState<
    "all" | "pending" | "needs_update" | "approved" | "rejected"
  >("pending");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);

  // New Restaurant Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newArea, setNewArea] = useState<string>(DHAKA_AREAS[0]);
  const [newCuisine, setNewCuisine] = useState<string>(CUISINES[0]);
  const [newPriceRange, setNewPriceRange] = useState<"budget" | "moderate" | "expensive">("moderate");
  const [newAddress, setNewAddress] = useState("");
  const [newLat, setNewLat] = useState("23.7808");
  const [newLng, setNewLng] = useState("90.4074");
  const [newDesc, setNewDesc] = useState("");

  const loadAllAdminData = useCallback(async () => {
    try {
      const [ovRes, pendRes, restRes, revRes, repRes, usrRes, logRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/admin/overview`, { credentials: "include" }),
        fetch(`${API_BASE_URL}/api/admin/submissions?status=all`, { credentials: "include" }),
        fetch(`${API_BASE_URL}/api/admin/restaurants`, { credentials: "include" }),
        fetch(`${API_BASE_URL}/api/admin/reviews`, { credentials: "include" }),
        fetch(`${API_BASE_URL}/api/admin/reports`, { credentials: "include" }),
        fetch(`${API_BASE_URL}/api/admin/users`, { credentials: "include" }),
        fetch(`${API_BASE_URL}/api/admin/logs`, { credentials: "include" }),
      ]);

      if (ovRes.ok) setOverview(await ovRes.json());
      if (pendRes.ok) setPendingRestaurants((await pendRes.json()).restaurants || []);
      if (restRes.ok) setRestaurants((await restRes.json()).restaurants || []);
      if (revRes.ok) setReviews((await revRes.json()).reviews || []);
      if (repRes.ok) setReports((await repRes.json()).reports || []);
      if (usrRes.ok) setUsers((await usrRes.json()).users || []);
      if (logRes.ok) setLogs((await logRes.json()).logs || []);
    } catch {
      setError("Failed to load admin dashboard data.");
    }
  }, []);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login");
      return;
    }
    if (!isPending && user && !isAdmin) {
      router.replace("/");
      return;
    }
    if (!isPending && isAdmin) {
      let cancelled = false;
      Promise.all([
        fetch(`${API_BASE_URL}/api/admin/overview`, { credentials: "include" }).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${API_BASE_URL}/api/admin/submissions?status=all`, { credentials: "include" }).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${API_BASE_URL}/api/admin/restaurants`, { credentials: "include" }).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${API_BASE_URL}/api/admin/reviews`, { credentials: "include" }).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${API_BASE_URL}/api/admin/reports`, { credentials: "include" }).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${API_BASE_URL}/api/admin/users`, { credentials: "include" }).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${API_BASE_URL}/api/admin/logs`, { credentials: "include" }).then((r) =>
          r.ok ? r.json() : null
        ),
      ])
        .then(([ov, pend, rest, rev, rep, usr, lg]) => {
          if (cancelled) return;
          if (ov) setOverview(ov);
          if (pend) setPendingRestaurants(pend.restaurants || []);
          if (rest) setRestaurants(rest.restaurants || []);
          if (rev) setReviews(rev.reviews || []);
          if (rep) setReports(rep.reports || []);
          if (usr) setUsers(usr.users || []);
          if (lg) setLogs(lg.logs || []);
        })
        .catch(() => {
          if (!cancelled) setError("Failed to load admin dashboard data.");
        });

      return () => {
        cancelled = true;
      };
    }
  }, [isPending, user, isAdmin, router]);

  if (isPending || !isAdmin) {
    return (
      <div className="container mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
        Verifying administrator access...
      </div>
    );
  }

  async function handleCreateRestaurant(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const res = await fetch(`${API_BASE_URL}/api/admin/restaurants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name: newName,
        area: newArea,
        cuisine: newCuisine,
        priceRange: newPriceRange,
        address: newAddress,
        latitude: Number(newLat),
        longitude: Number(newLng),
        description: newDesc,
        isSampleData: false,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create restaurant.");
      return;
    }

    setNotice(`Created "${data.restaurant.name}".`);
    setShowAddForm(false);
    setNewName("");
    setNewAddress("");
    setNewDesc("");
    await loadAllAdminData();
  }

  async function toggleRestaurantActive(r: Restaurant) {
    setError(null);
    const res = await fetch(`${API_BASE_URL}/api/admin/restaurants/${r._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ isActive: !r.isActive }),
    });
    if (res.ok) {
      setNotice(`Updated status for ${r.name}.`);
      await loadAllAdminData();
    }
  }

  async function deleteRestaurant(r: Restaurant) {
    if (!window.confirm(`Permanently delete "${r.name}"?`)) return;
    const res = await fetch(`${API_BASE_URL}/api/admin/restaurants/${r._id}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      setNotice(`Deleted "${r.name}".`);
      await loadAllAdminData();
    }
  }

  async function moderateReview(
    reviewId: string,
    status: "published" | "hidden" | "removed"
  ) {
    const reason = window.prompt(`Enter moderation reason for setting review to "${status}":`);
    if (!reason || reason.trim().length < 3) return;

    const res = await fetch(`${API_BASE_URL}/api/admin/reviews/${reviewId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status, reason: reason.trim() }),
    });
    if (res.ok) {
      setNotice(`Review marked as ${status}.`);
      await loadAllAdminData();
    } else {
      const data = await res.json();
      setError(data.error || "Failed to moderate review.");
    }
  }

  async function resolveReport(reportId: string, status: "resolved" | "dismissed") {
    const res = await fetch(`${API_BASE_URL}/api/admin/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status, reason: `Admin marked report ${status}` }),
    });
    if (res.ok) {
      setNotice(`Report ${status}.`);
      await loadAllAdminData();
    }
  }

  async function toggleUserStatus(u: AdminUser) {
    const targetId = u.id || u._id || "";
    const nextStatus = u.status === "suspended" ? "active" : "suspended";
    const reason = window.prompt(`Reason for setting ${u.email} to "${nextStatus}":`);
    if (!reason || reason.trim().length < 3) return;

    const res = await fetch(`${API_BASE_URL}/api/admin/users/${targetId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: nextStatus, reason: reason.trim() }),
    });
    if (res.ok) {
      setNotice(`User ${u.email} is now ${nextStatus}.`);
      await loadAllAdminData();
    } else {
      const data = await res.json();
      setError(data.error || "Failed to update user.");
    }
  }

  async function handleApproval(restaurantId: string, action: "approve" | "reject") {
    setError(null);
    setNotice(null);

    let reason: string | undefined;
    if (action === "reject") {
      const input = window.prompt("Enter rejection reason for the submitter:");
      if (!input || input.trim().length < 3) return;
      reason = input.trim();
    }

    const res = await fetch(`${API_BASE_URL}/api/admin/restaurants/${restaurantId}/approval`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ action, ...(reason ? { reason } : {}) }),
    });

    if (res.ok) {
      setNotice(
        action === "approve"
          ? "Restaurant approved and published live!"
          : "Restaurant submission rejected."
      );
      await loadAllAdminData();
    } else {
      const data = await res.json();
      setError(data.error || "Failed to process approval.");
    }
  }

  const pendingCount = pendingRestaurants.filter(
    (r) => r.approvalStatus === "pending"
  ).length;

  const filteredSubmissions =
    submissionFilter === "all"
      ? pendingRestaurants
      : pendingRestaurants.filter((r) => r.approvalStatus === submissionFilter);

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; badgeCount?: number }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: "pending",
      label: "Restaurant Submissions",
      icon: <Clock className="h-4 w-4" />,
      badgeCount: pendingCount,
    },
    { id: "restaurants", label: "Restaurants", icon: <Store className="h-4 w-4" /> },
    { id: "reviews", label: "Reviews", icon: <MessageSquareWarning className="h-4 w-4" /> },
    { id: "reports", label: "Reports", icon: <Flag className="h-4 w-4" /> },
    { id: "users", label: "Users", icon: <Users className="h-4 w-4" /> },
    { id: "logs", label: "Audit Logs", icon: <ClipboardList className="h-4 w-4" /> },
  ];

  return (
    <div className="container mx-auto max-w-7xl px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-orange-600 text-xs font-semibold uppercase tracking-wider">
            <Shield className="h-4 w-4" />
            Administrator Console
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Dhaka Bites Moderation</h1>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b pb-3">
        {tabs.map((t) => (
          <Button
            key={t.id}
            type="button"
            size="sm"
            variant={tab === t.id ? "default" : "outline"}
            onClick={() => setTab(t.id)}
            className={cn(
              tab === t.id && "bg-orange-600 hover:bg-orange-700 text-white"
            )}
          >
            {t.icon}
            <span className="ml-1.5">{t.label}</span>
            {t.badgeCount !== undefined && t.badgeCount > 0 && (
              <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {t.badgeCount}
              </span>
            )}
          </Button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === "overview" && overview && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Restaurants</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{overview.activeRestaurants}</p>
              <p className="text-xs text-muted-foreground">
                {overview.totalRestaurants} total listings
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Registered Users</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{overview.totalUsers}</p>
              <p className="text-xs text-muted-foreground">Community accounts</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Reviews & Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{overview.publishedReviews}</p>
              <p className="text-xs text-muted-foreground">
                {overview.hiddenReviews} hidden • {overview.pendingReports} pending reports
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB: RESTAURANT SUBMISSIONS */}
      {tab === "pending" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "pending", label: "Pending" },
                { id: "needs_update", label: "Update Requested" },
                { id: "approved", label: "Approved" },
                { id: "rejected", label: "Rejected" },
                { id: "all", label: "All Submissions" },
              ] as const
            ).map((f) => (
              <Button
                key={f.id}
                type="button"
                size="sm"
                variant={submissionFilter === f.id ? "default" : "outline"}
                onClick={() => setSubmissionFilter(f.id)}
                className={cn(
                  submissionFilter === f.id && "bg-orange-600 hover:bg-orange-700 text-white"
                )}
              >
                {f.label}
              </Button>
            ))}
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              No submissions in this category.
            </div>
          ) : (
            filteredSubmissions.map((p) => {
              const st = p.approvalStatus || "pending";
              return (
                <div key={p._id} className="card-3d-rim rounded-2xl bg-card p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/submissions/${p._id}`}
                          className="font-bold text-lg hover:text-orange-600 transition-colors"
                        >
                          {p.name}
                        </Link>
                        {st === "approved" ? (
                          <Badge className="bg-emerald-600 text-white">Approved</Badge>
                        ) : st === "needs_update" ? (
                          <Badge className="bg-blue-600 text-white">
                            <MessageSquare className="mr-1 h-3 w-3" />
                            Update Requested
                          </Badge>
                        ) : st === "rejected" ? (
                          <Badge variant="destructive">Rejected</Badge>
                        ) : (
                          <Badge className="bg-amber-500 text-white">Pending Review</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Submitted by <strong>{p.submittedByName || "User"}</strong> (
                        {p.submittedByEmail || "no email"}) • {p.area} • {p.cuisine} •{" "}
                        {p.priceRange}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/submissions/${p._id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "btn-3d-outline"
                        )}
                      >
                        <Eye className="mr-1.5 h-3.5 w-3.5" />
                        Inspect Full Details
                      </Link>
                      {st === "pending" && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleApproval(p._id, "approve")}
                            className="btn-3d bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <CheckCircle2 className="mr-1.5 h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => handleApproval(p._id, "reject")}
                          >
                            <XCircle className="mr-1.5 h-4 w-4" />
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground">{p.description}</p>

                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-orange-600" />
                      {p.address} ({p.latitude.toFixed(4)}, {p.longitude.toFixed(4)})
                    </span>
                    {p.phone && <span>Phone: {p.phone}</span>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB: RESTAURANTS */}
      {tab === "restaurants" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={() => setShowAddForm((p) => !p)}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {showAddForm ? "Close Form" : "Add Restaurant"}
            </Button>
          </div>

          {showAddForm && (
            <form onSubmit={handleCreateRestaurant} className="rounded-xl border bg-card p-5 space-y-4">
              <h3 className="font-semibold">New Dhaka Restaurant</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Name</Label>
                  <Input required value={newName} onChange={(e) => setNewName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Area</Label>
                  <select
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {DHAKA_AREAS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Cuisine</Label>
                  <select
                    value={newCuisine}
                    onChange={(e) => setNewCuisine(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {CUISINES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Price Range</Label>
                  <select
                    value={newPriceRange}
                    onChange={(e) =>
                      setNewPriceRange(e.target.value as "budget" | "moderate" | "expensive")
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="budget">৳ Budget</option>
                    <option value="moderate">৳৳ Moderate</option>
                    <option value="expensive">৳৳৳ Expensive</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Address</Label>
                  <Input required value={newAddress} onChange={(e) => setNewAddress(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Latitude (23.5–24.1)</Label>
                  <Input required value={newLat} onChange={(e) => setNewLat(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Longitude (90.1–90.7)</Label>
                  <Input required value={newLng} onChange={(e) => setNewLng(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Description</Label>
                  <Input required minLength={10} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="bg-orange-600 hover:bg-orange-700 text-white">
                Create Listing
              </Button>
            </form>
          )}

          <div className="space-y-2">
            {restaurants.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{r.name}</span>
                    <Badge variant={r.isActive ? "default" : "secondary"}>
                      {r.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {r.area} • {r.cuisine} • {r.averageRating.toFixed(1)}★ ({r.reviewCount} reviews)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleRestaurantActive(r)}
                  >
                    {r.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteRestaurant(r)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: REVIEWS */}
      {tab === "reviews" && (
        <div className="space-y-3">
          {reviews.map((rev) => {
            const restName =
              typeof rev.restaurantId === "object" && rev.restaurantId
                ? rev.restaurantId.name
                : "Restaurant";
            return (
              <div key={rev._id} className="rounded-xl border bg-card p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <strong>{rev.userName}</strong> on <strong>{restName}</strong> (
                    {rev.overallRating}★)
                  </div>
                  <Badge variant={rev.status === "published" ? "default" : "secondary"}>
                    {rev.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{rev.body}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moderateReview(rev._id, "published")}
                  >
                    Publish
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => moderateReview(rev._id, "hidden")}
                  >
                    Hide
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => moderateReview(rev._id, "removed")}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: REPORTS */}
      {tab === "reports" && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports submitted yet.</p>
          ) : (
            reports.map((rep) => (
              <div key={rep._id} className="rounded-xl border bg-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    {rep.targetType.toUpperCase()} Report • {rep.reason}
                  </span>
                  <Badge variant={rep.status === "pending" ? "destructive" : "secondary"}>
                    {rep.status}
                  </Badge>
                </div>
                {rep.details && <p className="text-xs text-muted-foreground">{rep.details}</p>}
                {rep.status === "pending" && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => resolveReport(rep._id, "resolved")}
                    >
                      Resolve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => resolveReport(rep._id, "dismissed")}
                    >
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: USERS */}
      {tab === "users" && (
        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u._id || u.id || u.email}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{u.name}</span>
                  <Badge variant="outline">{u.role || "user"}</Badge>
                  <Badge variant={u.status === "suspended" ? "destructive" : "default"}>
                    {u.status || "active"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{u.email}</p>
              </div>
              {u.role !== "admin" && (
                <Button
                  type="button"
                  size="sm"
                  variant={u.status === "suspended" ? "outline" : "destructive"}
                  onClick={() => toggleUserStatus(u)}
                >
                  {u.status === "suspended" ? "Reactivate" : "Suspend"}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB: AUDIT LOGS */}
      {tab === "logs" && (
        <div className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No moderation actions recorded yet.</p>
          ) : (
            logs.map((log) => (
              <div key={log._id} className="rounded-xl border bg-card p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">
                    {log.action} ({log.targetType}: {log.targetId})
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-muted-foreground">
                  By {log.adminEmail} — Reason: {log.reason}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

