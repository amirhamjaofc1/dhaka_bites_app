"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ImagePlus,
  MapPin,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_BASE_URL, resolveImageUrl } from "@/lib/api";
import { AMENITY_OPTIONS, CUISINES, DHAKA_AREAS } from "@/lib/constants";
import type { Restaurant } from "@/types/restaurant";

const MapLocationPicker = dynamic(
  () => import("@/components/map/MapLocationPicker").then((m) => m.MapLocationPicker),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-72 w-full items-center justify-center rounded-xl border bg-muted/30 text-xs text-muted-foreground">
        Loading Dhaka click-to-pin map...
      </div>
    ),
  }
);

interface RestaurantSubmissionFormProps {
  mode: "create" | "edit";
  initialRestaurant?: Restaurant;
}

export function RestaurantSubmissionForm({
  mode,
  initialRestaurant,
}: RestaurantSubmissionFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(initialRestaurant);

  const [name, setName] = useState(initialRestaurant?.name ?? "");
  const [area, setArea] = useState<string>(initialRestaurant?.area ?? DHAKA_AREAS[0]);
  const [cuisine, setCuisine] = useState<string>(initialRestaurant?.cuisine ?? CUISINES[0]);
  const [priceRange, setPriceRange] = useState<"budget" | "moderate" | "expensive">(
    initialRestaurant?.priceRange ?? "moderate"
  );
  const [address, setAddress] = useState(initialRestaurant?.address ?? "");
  const [openingHours, setOpeningHours] = useState(
    initialRestaurant?.openingHours ?? "12:00 PM – 11:00 PM"
  );
  const [phone, setPhone] = useState(initialRestaurant?.phone ?? "");
  const [website, setWebsite] = useState(initialRestaurant?.website ?? "");
  const [description, setDescription] = useState(initialRestaurant?.description ?? "");
  const [latitude, setLatitude] = useState(initialRestaurant?.latitude ?? 23.7808);
  const [longitude, setLongitude] = useState(initialRestaurant?.longitude ?? 90.4074);
  const [amenities, setAmenities] = useState<string[]>(initialRestaurant?.amenities ?? []);
  const [ownershipNote, setOwnershipNote] = useState(initialRestaurant?.ownershipNote ?? "");
  const [imageUrl, setImageUrl] = useState(initialRestaurant?.imageUrl ?? "");
  const [resubmitNote, setResubmitNote] = useState("");

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleAmenity(item: string) {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Only JPG, PNG, or WEBP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be 5MB or smaller.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(`${API_BASE_URL}/api/restaurants/upload-image`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Image upload failed.");
      } else {
        setImageUrl(data.imageUrl);
      }
    } catch {
      setUploadError("Network error uploading image.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const endpoint = isEdit
        ? `${API_BASE_URL}/api/restaurants/submission/${initialRestaurant!._id}`
        : `${API_BASE_URL}/api/restaurants/submit`;

      const res = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name,
          area,
          cuisine,
          priceRange,
          address,
          openingHours,
          phone,
          website,
          description,
          latitude,
          longitude,
          amenities,
          ownershipNote,
          imageUrl,
          ...(isEdit && resubmitNote.trim() ? { resubmitNote: resubmitNote.trim() } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save restaurant.");
        setIsSubmitting(false);
        return;
      }

      const targetId = data.restaurant?._id || initialRestaurant?._id;
      router.push(targetId ? `/my-restaurants/${targetId}` : "/my-restaurants");
      router.refresh();
    } catch {
      setError("Network error saving restaurant.");
      setIsSubmitting(false);
    }
  }

  const needsUpdateNotice =
    isEdit &&
    (initialRestaurant?.approvalStatus === "needs_update" ||
      initialRestaurant?.approvalStatus === "rejected") &&
    initialRestaurant.adminFeedback;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {needsUpdateNotice && (
        <div className="rounded-xl border border-blue-500/40 bg-blue-50 p-4 text-sm text-blue-950">
          <p className="font-bold">Admin Feedback:</p>
          <p className="mt-1">{initialRestaurant?.adminFeedback}</p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Section 1: Restaurant Photo Upload */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">1. Restaurant Photo</CardTitle>
          <CardDescription>
            Upload a real dish or interior photo (JPG, PNG, WEBP — max 5MB).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {uploadError && (
            <p className="text-xs font-medium text-destructive">{uploadError}</p>
          )}

          {imageUrl ? (
            <div className="space-y-3">
              <div className="relative h-56 w-full overflow-hidden rounded-xl border bg-muted/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveImageUrl(imageUrl)}
                  alt="Uploaded restaurant preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{isUploading ? "Uploading..." : "Replace Photo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="hidden"
                  />
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setImageUrl("")}
                  className="text-xs text-destructive"
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" />
                  Remove Photo
                </Button>
              </div>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-orange-300/70 bg-orange-50/30 p-8 text-center transition-colors hover:bg-orange-50/70">
              <ImagePlus className="h-8 w-8 text-orange-600 mb-2" />
              <span className="text-sm font-semibold">
                {isUploading ? "Uploading photo..." : "Click to upload restaurant image"}
              </span>
              <span className="mt-1 text-xs text-muted-foreground">
                JPG, PNG, or WEBP up to 5MB
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={isUploading}
                className="hidden"
              />
            </label>
          )}
        </CardContent>
      </Card>

      {/* Section 2: Core Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">2. Restaurant Details</CardTitle>
          <CardDescription>Basic dining profile, pricing tier, and contact info.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="rest-name">Restaurant Name</Label>
            <Input
              id="rest-name"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Star Kabab & Restaurant — Dhanmondi"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rest-area">Dhaka Neighborhood</Label>
            <select
              id="rest-area"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {DHAKA_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rest-cuisine">Primary Cuisine</Label>
            <select
              id="rest-cuisine"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {CUISINES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rest-price">Price Range</Label>
            <select
              id="rest-price"
              value={priceRange}
              onChange={(e) =>
                setPriceRange(e.target.value as "budget" | "moderate" | "expensive")
              }
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="budget">৳ Budget</option>
              <option value="moderate">৳৳ Moderate</option>
              <option value="expensive">৳৳৳ Upscale</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rest-phone">Phone (optional)</Label>
            <Input
              id="rest-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+880 17XX-XXXXXX"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rest-hours">Opening Hours (optional)</Label>
            <Input
              id="rest-hours"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              placeholder="12:00 PM – 11:00 PM"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rest-website">Website / Social Link (optional)</Label>
            <Input
              id="rest-website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://facebook.com/..."
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="rest-address">Full Street Address</Label>
            <Input
              id="rest-address"
              required
              minLength={5}
              maxLength={250}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House, Road, Block/Sector, Dhaka"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="rest-desc">Description (min 10 chars)</Label>
            <textarea
              id="rest-desc"
              required
              minLength={10}
              maxLength={1000}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe signature dishes, atmosphere, and what makes this place special..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Interactive Click-to-Pin Map */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5 text-orange-600" />
            3. Pin Location on Dhaka Map
          </CardTitle>
          <CardDescription>
            Click anywhere on the map or drag the orange pin to set exact coordinates.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <MapLocationPicker
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="pin-lat">Latitude (23.5 – 24.1)</Label>
              <Input
                id="pin-lat"
                type="number"
                step="0.00001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pin-lng">Longitude (90.1 – 90.7)</Label>
              <Input
                id="pin-lng"
                type="number"
                step="0.00001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 4: Amenities & Owner Note */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">4. Dining Amenities & Verification Note</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            {AMENITY_OPTIONS.map((item) => {
              const checked = amenities.includes(item);
              return (
                <label
                  key={item}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                    checked
                      ? "border-orange-600 bg-orange-50 text-orange-800"
                      : "bg-background hover:bg-muted/40"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAmenity(item)}
                    className="h-4 w-4 accent-orange-600"
                  />
                  <span>{item}</span>
                </label>
              );
            })}
          </div>

          <div className="rounded-lg border border-amber-500/40 bg-amber-50/70 p-3 text-xs text-amber-950 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
            <span>
              <strong>Demo Verification Notice:</strong> Provide a brief ownership or contact
              note for admin review. No formal business license documents are collected in this
              university demo.
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ownership-note">Ownership / Connection Note (optional)</Label>
            <Input
              id="ownership-note"
              maxLength={500}
              value={ownershipNote}
              onChange={(e) => setOwnershipNote(e.target.value)}
              placeholder="e.g., I manage this branch — facebook.com/ourrestaurant"
            />
          </div>

          {isEdit && (
            <div className="space-y-1.5">
              <Label htmlFor="resubmit-note">
                Message to Admin (optional — e.g. what you updated)
              </Label>
              <Input
                id="resubmit-note"
                maxLength={500}
                value={resubmitNote}
                onChange={(e) => setResubmitNote(e.target.value)}
                placeholder="e.g., Updated the street address and uploaded a clearer dish photo."
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Button
        type="submit"
        disabled={isSubmitting || isUploading}
        className="btn-3d btn-sheen h-12 w-full rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 text-base font-semibold text-white hover:from-orange-700 hover:to-orange-600"
      >
        <Send className="mr-2 h-4 w-4" />
        {isSubmitting
          ? "Saving..."
          : isEdit
            ? "Save Changes & Resubmit"
            : "Submit Restaurant for Approval"}
      </Button>
    </form>
  );
}

