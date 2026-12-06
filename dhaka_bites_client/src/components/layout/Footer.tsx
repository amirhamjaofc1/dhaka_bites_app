import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="container mx-auto max-w-7xl px-4 py-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2 font-bold text-lg">
              <UtensilsCrossed className="h-5 w-5 text-orange-600" />
              <span>Dhaka Bites</span>
            </div>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              A community-powered restaurant discovery and review platform for Dhaka, Bangladesh.
              Built as an open-source university software engineering project.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
            <Link href="/explore" className="hover:text-foreground">Explore</Link>
            <Link href="/map" className="hover:text-foreground">Map View</Link>
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/legal" className="hover:text-foreground">Privacy & Terms</Link>
          </div>
        </div>

        <div className="mt-8 border-t pt-6 text-xs text-muted-foreground flex flex-col sm:flex-row justify-between gap-2">
          <p>© 2026 Dhaka Bites — University Demonstration Project.</p>
          <p>Sample restaurant listings and demo verification flows are for educational use only.</p>
        </div>
      </div>
    </footer>
  );
}