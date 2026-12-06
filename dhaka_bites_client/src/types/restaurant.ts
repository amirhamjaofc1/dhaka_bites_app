export type PriceRange = "budget" | "moderate" | "expensive";
export type ApprovalStatus = "approved" | "pending" | "needs_update" | "rejected";

export interface ReviewThreadEntry {
  senderRole: "admin" | "owner";
  senderName: string;
  action: string;
  message: string;
  createdAt: string;
}

export interface Restaurant {
  _id: string;
  name: string;
  slug: string;
  description: string;
  address: string;
  area: string;
  latitude: number;
  longitude: number;
  cuisine: string;
  priceRange: PriceRange;
  imageUrl?: string;
  phone?: string;
  website?: string;
  openingHours?: string;
  amenities?: string[];
  submittedByUserId?: string;
  submittedByName?: string;
  submittedByEmail?: string;
  approvalStatus?: ApprovalStatus;
  rejectionReason?: string;
  adminFeedback?: string;
  reviewThread?: ReviewThreadEntry[];
  ownershipNote?: string;
  isSampleData: boolean;
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantsResponse {
  count: number;
  restaurants: Restaurant[];
}

export interface Review {
  _id: string;
  userId: string;
  userName: string;
  restaurantId: string | { _id: string; name: string; slug: string; area?: string };
  overallRating: number;
  foodQuality: number;
  taste: number;
  portionSize: number;
  service: number;
  cleanliness: number;
  atmosphere: number;
  valueForMoney: number;
  pricePaidBdt?: number;
  visitDate?: string;
  body: string;
  demoVisitStatus: "unverified" | "demo_self_reported";
  helpfulUserIds?: string[];
  status: "published" | "pending" | "hidden" | "removed";
  createdAt: string;
  updatedAt: string;
}

export interface CategoryAverages {
  foodQuality: number;
  taste: number;
  portionSize: number;
  service: number;
  cleanliness: number;
  atmosphere: number;
  valueForMoney: number;
}

export interface RestaurantDetailResponse {
  restaurant: Restaurant;
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
  categoryAverages: CategoryAverages;
  reviews: Review[];
  pagination: {
    page: number;
    limit: number;
    totalReviews: number;
    totalPages: number;
  };
}
