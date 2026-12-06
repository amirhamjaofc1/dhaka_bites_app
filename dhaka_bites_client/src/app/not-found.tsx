import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="container mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center space-y-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
        <UtensilsCrossed className="h-7 w-7" />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight">404 — Page Not Found</h1>
      <p className="text-sm text-muted-foreground">
        We couldn&apos;t find the Dhaka Bites page or restaurant listing you were looking for.
      </p>
      <div className="flex gap-3 pt-2">
        <Link
          href="/explore"
          className={cn(buttonVariants(), "bg-orange-600 hover:bg-orange-700 text-white")}
        >
          Explore Restaurants
        </Link>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Go Home
        </Link>
      </div>
    </div>
  );
}

