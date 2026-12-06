"use client";

import { MapPin, Sparkles, Star, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TiltCard3D } from "@/components/ui/TiltCard3D";

const HERO_BIRYANI_IMAGE =
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Chicken_Hyderabadi_Biryani.JPG/960px-Chicken_Hyderabadi_Biryani.JPG";

export function Hero3DShowcase() {
  return (
    <div className="relative mx-auto flex w-full max-w-md items-center justify-center py-8 lg:py-4">
      {/* Ambient Saffron & Turmeric Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 top-4 h-56 w-56 rounded-full bg-orange-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 bottom-2 h-56 w-56 rounded-full bg-amber-400/25 blur-3xl"
      />

      {/* Main Floating 3D Preview Card */}
      <div className="relative w-full animate-float">
        <TiltCard3D maxTilt={10}>
          <div className="preserve-3d overflow-hidden rounded-2xl border border-orange-500/20 bg-gradient-to-br from-stone-900 via-stone-900 to-orange-950 text-white shadow-2xl">
            {/* Real Dish Photo Header */}
            <div className="relative h-44 w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_BIRYANI_IMAGE}
                alt="Sultani Kachchi Ghar"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-stone-900 via-stone-900/35 to-transparent"
              />
              <div className="absolute inset-x-5 top-4 flex items-center justify-between">
                <Badge className="bg-orange-600/95 text-white border-0 shadow-md">
                  <Sparkles className="mr-1 h-3 w-3" />
                  Top Rated in Dhaka
                </Badge>
                <div className="rounded-full bg-stone-950/80 px-2.5 py-1 text-xs font-bold text-amber-300 border border-amber-400/30 flex items-center gap-1 backdrop-blur">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  4.8 ★
                </div>
              </div>
            </div>

            <div className="p-6 pt-3">
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
                  Biryani & Mughlai
                </p>
                <h3 className="mt-1 text-2xl font-extrabold tracking-tight">
                  Sultani Kachchi Ghar
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-stone-300">
                  <MapPin className="h-3.5 w-3.5 text-orange-400" />
                  Road 27 (Old), Dhanmondi, Dhaka
                </p>
              </div>

              {/* 7-Point Mini Bar */}
              <div className="space-y-2 rounded-xl bg-white/5 p-3.5 border border-white/10">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-300">Taste & Aroma</span>
                  <span className="font-bold text-amber-300">4.9 / 5</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[96%] rounded-full bg-gradient-to-r from-orange-500 to-amber-400" />
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-stone-300">Value for Money</span>
                  <span className="font-bold text-amber-300">4.7 / 5</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-orange-500 to-amber-400" />
                </div>
              </div>
            </div>
          </div>
        </TiltCard3D>

        {/* Floating Satellite 3D Badges */}
        <div className="animate-float-delayed glass-panel absolute -left-5 -top-4 z-30 hidden sm:flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-stone-900 shadow-lg">
          <UtensilsCrossed className="h-3.5 w-3.5 text-orange-600" />
          Taste 4.9★
        </div>

        <div className="animate-float-delayed glass-panel absolute -bottom-4 -right-4 z-30 hidden sm:flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-stone-900 shadow-lg">
          <MapPin className="h-3.5 w-3.5 text-orange-600" />
          Dhanmondi • ৳৳
        </div>
      </div>
    </div>
  );
}
