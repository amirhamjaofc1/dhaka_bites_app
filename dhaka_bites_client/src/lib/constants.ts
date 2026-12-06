import type { PriceRange } from "@/types/restaurant";

export const DHAKA_AREAS = [
  "Dhanmondi",
  "Gulshan",
  "Banani",
  "Uttara",
  "Old Dhaka",
  "Mirpur",
  "Mohammadpur",
  "Bashundhara",
  "Bailey Road",
  "Khilgaon",
] as const;

export const CUISINES = [
  "Biryani & Mughlai",
  "Traditional Bengali",
  "Continental & Grill",
  "Burgers & Fast Casual",
  "Street Food & Snacks",
  "Kabab & BBQ",
  "Pan-Asian",
  "Cafe & Bakery",
  "Pizza & Italian",
] as const;

export const PRICE_LABELS: Record<PriceRange, { symbol: string; label: string }> = {
  budget: { symbol: "৳", label: "Budget" },
  moderate: { symbol: "৳৳", label: "Moderate" },
  expensive: { symbol: "৳৳৳", label: "Upscale" },
};

export const AMENITY_OPTIONS = [
  "AC Dining",
  "Parking",
  "Rooftop",
  "Family Friendly",
  "Student Budget",
  "Late Night",
] as const;

