import { cn } from "@/lib/utils";

interface CuisineEmblemProps {
  cuisine: string;
  className?: string;
}

export function CuisineEmblem({ cuisine, className }: CuisineEmblemProps) {
  const lower = cuisine.toLowerCase();

  // Biryani & Mughlai -> Handi / Biryani Pot
  if (lower.includes("biryani") || lower.includes("mughlai")) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={cn("h-14 w-14", className)} aria-hidden="true">
        <path d="M22 14c0-3 3-5 3-8M32 13c0-3 3-5 3-8M42 14c0-3 3-5 3-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        <ellipse cx="32" cy="24" rx="18" ry="5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.5" />
        <path d="M14 24c0 16 6 26 18 26s18-10 18-26" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M24 20c2-3 14-3 16 0" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Burgers & Fast Casual -> Layered Burger
  if (lower.includes("burger")) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={cn("h-14 w-14", className)} aria-hidden="true">
        <path d="M14 28c0-10 8-16 18-16s18 6 18 16H14Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M12 34h40" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M14 40c3 2 6-2 9 0s6 2 9 0 6-2 9 0 6 2 9 0" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M14 45h36v3a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6v-3Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2.5" />
      </svg>
    );
  }

  // Kabab & BBQ -> Skewer
  if (lower.includes("kabab") || lower.includes("bbq") || lower.includes("grill")) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={cn("h-14 w-14", className)} aria-hidden="true">
        <path d="M10 54 52 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="20" y="34" width="10" height="10" rx="3" transform="rotate(-45 20 34)" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="2.5" />
        <rect x="31" y="23" width="10" height="10" rx="3" transform="rotate(-45 31 23)" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="46" cy="18" r="4" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="2.5" />
      </svg>
    );
  }

  // Cafe & Bakery -> Coffee Cup
  if (lower.includes("cafe") || lower.includes("bakery") || lower.includes("coffee")) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={cn("h-14 w-14", className)} aria-hidden="true">
        <path d="M24 14c0-3 2-5 2-7M34 14c0-3 2-5 2-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        <path d="M14 22h28v18a14 14 0 0 1-28 0V22Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M42 26h5a5 5 0 0 1 0 10h-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M12 54h32" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Pan-Asian -> Ramen Bowl
  if (lower.includes("asian") || lower.includes("ramen") || lower.includes("noodle")) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={cn("h-14 w-14", className)} aria-hidden="true">
        <path d="M20 14l26 8M20 20l26 4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M12 30h40c0 12-8 20-20 20S12 42 12 30Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M24 50h16l-2 4H26l-2-4Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }

  // Pizza & Italian -> Pizza Slice
  if (lower.includes("pizza") || lower.includes("italian")) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={cn("h-14 w-14", className)} aria-hidden="true">
        <path d="M14 18c12-6 24-6 36 0L32 54 14 18Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="29" cy="27" r="3" fill="currentColor" fillOpacity="0.45" />
        <circle cx="36" cy="34" r="3" fill="currentColor" fillOpacity="0.45" />
        <circle cx="31" cy="40" r="2.5" fill="currentColor" fillOpacity="0.45" />
      </svg>
    );
  }

  // Street Food & Traditional Bengali -> Platter / Fuchka Dome
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cn("h-14 w-14", className)} aria-hidden="true">
      <circle cx="24" cy="34" r="9" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="40" cy="34" r="9" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="32" cy="24" r="9" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.5" />
      <path d="M10 47h44" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

