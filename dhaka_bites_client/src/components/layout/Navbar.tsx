"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  UtensilsCrossed,
  MapPin,
  Menu,
  User,
  MessageSquareText,
  Shield,
  LogOut,
  PlusCircle,
  Heart,
  Store,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { authClient, type AppSessionUser } from "@/lib/auth-client";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const navLinks = [
  { href: "/explore", label: "Explore" },
  { href: "/map", label: "Dhaka Map" },
  { href: "/about", label: "About" },
];

function DesktopNavLinks({ isSignedIn }: { isSignedIn: boolean }) {
  const pathname = usePathname();
  const addHref = isSignedIn ? "/submit-restaurant" : "/login?redirect=/submit-restaurant";

  return (
    <nav className="hidden md:flex items-center gap-1.5 text-sm font-medium">
      {navLinks.map((link) => {
        const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "rounded-full px-3 py-1.5 transition-all",
              isActive
                ? "bg-orange-600/12 font-semibold text-orange-700 shadow-xs ring-1 ring-orange-600/25"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            {link.label}
          </Link>
        );
      })}
      <Link
        href={addHref}
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-3 py-1.5 transition-all",
          pathname === "/submit-restaurant"
            ? "bg-orange-600/12 font-semibold text-orange-700 shadow-xs ring-1 ring-orange-600/25"
            : "text-orange-700 hover:bg-orange-50"
        )}
      >
        <PlusCircle className="h-3.5 w-3.5" />
        Add Restaurant
      </Link>
    </nav>
  );
}

export function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as AppSessionUser | undefined;
  const isAdmin = user?.role === "admin";
  const addHref = user ? "/submit-restaurant" : "/login?redirect=/submit-restaurant";

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 w-full px-3 pt-2.5">
      <div className="glass-panel container mx-auto flex h-15 max-w-7xl items-center justify-between rounded-2xl px-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow-md">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          <span>
            Dhaka <span className="text-orange-600">Bites</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <Suspense
          fallback={
            <nav className="hidden md:flex items-center gap-2 text-sm font-medium">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-full px-3 py-1.5 text-muted-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          }
        >
          <DesktopNavLinks isSignedIn={Boolean(user)} />
        </Suspense>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-1.5">
          {isPending ? (
            <div className="h-9 w-32 animate-pulse rounded-md bg-muted" />
          ) : user ? (
            <>
              <Link
                href="/saved"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <Heart className="mr-1 h-4 w-4 text-rose-500" />
                Saved
              </Link>
              <Link
                href="/my-restaurants"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <Store className="mr-1 h-4 w-4" />
                Submissions
              </Link>
              <Link
                href="/my-reviews"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <MessageSquareText className="mr-1 h-4 w-4" />
                Reviews
              </Link>
              <Link
                href="/profile"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <User className="mr-1 h-4 w-4" />
                {user.name.split(" ")[0]}
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "border-orange-600/40 text-orange-700 hover:bg-orange-50"
                  )}
                >
                  <Shield className="mr-1 h-4 w-4" />
                  Admin
                </Link>
              )}
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
                Sign In
              </Link>
              <Link
                href="/signup"
                className={cn(
                  buttonVariants(),
                  "btn-3d btn-sheen bg-orange-600 hover:bg-orange-700 text-white font-semibold"
                )}
              >
                Join Community
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu (shadcn Sheet) */}
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger render={<Button variant="outline" size="icon" aria-label="Open menu" />}>
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-orange-600" />
                  Dhaka Bites
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-3">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-base font-medium hover:text-orange-600"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href={addHref}
                  className="inline-flex items-center gap-1.5 text-base font-semibold text-orange-600"
                >
                  <PlusCircle className="h-4 w-4" />
                  Add Restaurant
                </Link>
                <hr className="my-2" />
                {user ? (
                  <>
                    <Link
                      href="/saved"
                      className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
                    >
                      <Heart className="mr-2 h-4 w-4 text-rose-500" />
                      Saved Wishlist
                    </Link>
                    <Link
                      href="/my-restaurants"
                      className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
                    >
                      <Store className="mr-2 h-4 w-4" />
                      My Submissions
                    </Link>
                    <Link
                      href="/my-reviews"
                      className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
                    >
                      <MessageSquareText className="mr-2 h-4 w-4" />
                      My Reviews
                    </Link>
                    <Link
                      href="/profile"
                      className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
                    >
                      <User className="mr-2 h-4 w-4" />
                      Profile ({user.name})
                    </Link>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        className={cn(
                          buttonVariants({ variant: "outline" }),
                          "w-full justify-start border-orange-600/40 text-orange-700"
                        )}
                      >
                        <Shield className="mr-2 h-4 w-4" />
                        Admin Dashboard
                      </Link>
                    )}
                    <Button variant="destructive" onClick={handleSignOut} className="w-full">
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                    </Button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className={cn(buttonVariants({ variant: "outline" }), "w-full")}
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/signup"
                      className={cn(
                        buttonVariants(),
                        "w-full bg-orange-600 hover:bg-orange-700 text-white"
                      )}
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
