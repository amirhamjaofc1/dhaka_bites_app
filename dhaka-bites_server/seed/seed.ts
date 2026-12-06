import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB, getNativeDb } from "../config/db.js";
import { initAuth } from "../config/auth.js";
import { Restaurant } from "../models/Restaurant.js";
import { Review } from "../models/Review.js";
import { recalculateRestaurantStats } from "../lib/restaurantStats.js";

dotenv.config();

const dhakaRestaurants = [
  {
    name: "Sultani Kachchi Ghar — Dhanmondi",
    slug: "sultani-kachchi-ghar-dhanmondi",
    description:
      "Traditional charcoal-cooked basmati kachchi biryani slow-steamed in sealed copper handis, served with chilled mint borhani, jali kabab, and alu bukhara chutney.",
    address: "House 42, Road 27 (Old), Dhanmondi, Dhaka 1209",
    area: "Dhanmondi",
    latitude: 23.7538,
    longitude: 90.3769,
    cuisine: "Biryani & Mughlai",
    priceRange: "moderate" as const,
    phone: "+880 1711-482910",
    openingHours: "12:00 PM – 11:00 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Chicken_Hyderabadi_Biryani.JPG/960px-Chicken_Hyderabadi_Biryani.JPG",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Buriganga Tehari & Kabab House",
    slug: "buriganga-tehari-old-dhaka",
    description:
      "Old Dhaka staple famous for aromatic chinigura rice beef tehari cooked in pure mustard oil, smoky beef chap, and crisp green chili salad.",
    address: "18 Nazira Bazar Lane, Bangshal, Old Dhaka 1100",
    area: "Old Dhaka",
    latitude: 23.7196,
    longitude: 90.4043,
    cuisine: "Traditional Bengali",
    priceRange: "budget" as const,
    phone: "+880 1819-304512",
    openingHours: "7:00 AM – 11:30 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Bangladeshi_Home-made_Beef_Biryani.jpg/960px-Bangladeshi_Home-made_Beef_Biryani.jpg",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Gulshan Lakeview Rooftop Grill",
    slug: "gulshan-lakeview-rooftop-grill",
    description:
      "Contemporary open-air grill overlooking Gulshan Lake, specializing in flame-seared ribeye steaks, herb-crusted salmon, and artisan mocktails.",
    address: "Plot 14, Road 71, Gulshan 2, Dhaka 1212",
    area: "Gulshan",
    latitude: 23.7945,
    longitude: 90.4152,
    cuisine: "Continental & Grill",
    priceRange: "expensive" as const,
    phone: "+880 1755-902344",
    openingHours: "1:00 PM – 12:00 AM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/Medium_Rare.JPG/960px-Medium_Rare.JPG",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Banani Smash & Bun Lab",
    slug: "banani-smash-bun-lab",
    description:
      "Handcrafted double-smash beef burgers with caramelized onions, house-made potato brioche buns, truffle fries, and thick salted-caramel shakes.",
    address: "House 58, Road 11, Block F, Banani, Dhaka 1213",
    area: "Banani",
    latitude: 23.7937,
    longitude: 90.4046,
    cuisine: "Burgers & Fast Casual",
    priceRange: "moderate" as const,
    phone: "+880 1912-674821",
    openingHours: "12:30 PM – 11:30 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Cheeseburger_and_Fries_2.jpg/960px-Cheeseburger_and_Fries_2.jpg",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Uttara Sector 7 Pitha & Vorta Kitchen",
    slug: "uttara-pitha-vorta-kitchen",
    description:
      "Homestyle Bangladeshi comfort kitchen featuring twelve varieties of stone-ground vorta, river ilish bhuna, and freshly steamed winter pithas.",
    address: "House 19, Road 12, Sector 7, Uttara, Dhaka 1230",
    area: "Uttara",
    latitude: 23.8692,
    longitude: 90.3984,
    cuisine: "Traditional Bengali",
    priceRange: "budget" as const,
    phone: "+880 1720-558190",
    openingHours: "11:30 AM – 10:30 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Bengali_Non-vegetarian_thali.jpg/960px-Bengali_Non-vegetarian_thali.jpg",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Mirpur Ceramic Road Fuchka & Chotpoti",
    slug: "mirpur-fuchka-chotpoti-corner",
    description:
      "Hygienic evening street-food cafe serving crisp semolina fuchka, creamy doi fuchka, and slow-simmered tamarind chotpoti.",
    address: "Section 10 Roundabout, Mirpur, Dhaka 1216",
    area: "Mirpur",
    latitude: 23.8069,
    longitude: 90.3687,
    cuisine: "Street Food & Snacks",
    priceRange: "budget" as const,
    phone: "+880 1674-229105",
    openingHours: "3:00 PM – 11:00 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Indian_cuisine-Panipuri-03.jpg/960px-Indian_cuisine-Panipuri-03.jpg",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Mohammadpur Bihari Camp Charcoal",
    slug: "mohammadpur-bihari-charcoal",
    description:
      "Neighborhood evening grill celebrated for smoky beef boti kabab, spiced seekh kabab, brain masala, and blistered garlic naan.",
    address: "Town Hall Market Road, Mohammadpur, Dhaka 1207",
    area: "Mohammadpur",
    latitude: 23.7582,
    longitude: 90.3618,
    cuisine: "Kabab & BBQ",
    priceRange: "budget" as const,
    phone: "+880 1833-741290",
    openingHours: "4:00 PM – 11:45 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Chicken_Seekh_Kabab.jpg/960px-Chicken_Seekh_Kabab.jpg",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Bashundhara R/A Ramen & Bao Bar",
    slug: "bashundhara-ramen-bao-bar",
    description:
      "Cozy student-favorite noodle house near North South University serving 12-hour chicken paitan ramen, crispy katsu, and pillowy steamed baos.",
    address: "Block C, Bashundhara Residential Area, Dhaka 1229",
    area: "Bashundhara",
    latitude: 23.8151,
    longitude: 90.4255,
    cuisine: "Pan-Asian",
    priceRange: "moderate" as const,
    phone: "+880 1798-334519",
    openingHours: "12:00 PM – 10:30 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Free-photo-of-a-bowl-of-ramen-with-eggs-and-meat.jpg/960px-Free-photo-of-a-bowl-of-ramen-with-eggs-and-meat.jpg",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Bailey Road Espresso & Pastry Co.",
    slug: "bailey-road-espresso-pastry",
    description:
      "Specialty single-origin Bandarban coffee, laminated butter croissants, and quiet sunlit study tables along New Bailey Road.",
    address: "34 New Bailey Road, Shantinagar, Dhaka 1217",
    area: "Bailey Road",
    latitude: 23.7418,
    longitude: 90.4105,
    cuisine: "Cafe & Bakery",
    priceRange: "moderate" as const,
    phone: "+880 1761-889042",
    openingHours: "9:00 AM – 11:00 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Croissant_sandwich_in_coffeehouse.jpg/960px-Croissant_sandwich_in_coffeehouse.jpg",
    isSampleData: false,
    isActive: true,
  },
  {
    name: "Khilgaon Taltola Wood-Fired Pizza",
    slug: "khilgaon-taltola-wood-fired-pizza",
    description:
      "Neapolitan-style sourdough pizzas blistered in a 450°C brick oven with San Marzano tomato sauce, fresh mozzarella, and basil.",
    address: "412/B Khilgaon Taltola, Dhaka 1219",
    area: "Khilgaon",
    latitude: 23.7512,
    longitude: 90.4259,
    cuisine: "Pizza & Italian",
    priceRange: "moderate" as const,
    phone: "+880 1922-510478",
    openingHours: "1:00 PM – 11:30 PM",
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Punch_Pizza_Minneapolis_%2815784346526%29.jpg/960px-Punch_Pizza_Minneapolis_%2815784346526%29.jpg",
    isSampleData: false,
    isActive: true,
  },
];

interface SeedReviewTemplate {
  slug: string;
  userId: string;
  userName: string;
  overallRating: number;
  foodQuality: number;
  taste: number;
  portionSize: number;
  service: number;
  cleanliness: number;
  atmosphere: number;
  valueForMoney: number;
  pricePaidBdt: number;
  body: string;
}

const seedReviews: SeedReviewTemplate[] = [
  {
    slug: "sultani-kachchi-ghar-dhanmondi",
    userId: "seed_user_tanvir",
    userName: "Tanvir Ahmed",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 5,
    service: 4,
    cleanliness: 5,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 520,
    body: "The mutton falls right off the bone and the saffron aroma in the basmati rice is spot on. Their mint borhani balances the richness perfectly.",
  },
  {
    slug: "sultani-kachchi-ghar-dhanmondi",
    userId: "seed_user_nusrat",
    userName: "Nusrat Jahan",
    overallRating: 4,
    foodQuality: 5,
    taste: 5,
    portionSize: 4,
    service: 4,
    cleanliness: 4,
    atmosphere: 4,
    valueForMoney: 4,
    pricePaidBdt: 480,
    body: "Friday lunch gets crowded, so expect a 15-minute wait, but the fresh handi batch is worth it. Jali kabab starter was crisp and flavorful.",
  },
  {
    slug: "buriganga-tehari-old-dhaka",
    userId: "seed_user_farhan",
    userName: "Farhan Chowdhury",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 5,
    service: 4,
    cleanliness: 4,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 280,
    body: "Authentic Old Dhaka mustard-oil tehari with tender beef cubes and zero artificial coloring. Unbeatable value at this price point.",
  },
  {
    slug: "buriganga-tehari-old-dhaka",
    userId: "seed_user_maliha",
    userName: "Maliha Rahman",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 4,
    service: 5,
    cleanliness: 4,
    atmosphere: 3,
    valueForMoney: 5,
    pricePaidBdt: 310,
    body: "Went early morning at 8 AM and the tehari was piping hot. Quick table turnover and very polite staff despite the rush.",
  },
  {
    slug: "gulshan-lakeview-rooftop-grill",
    userId: "seed_user_rafiq",
    userName: "Rafiqul Islam",
    overallRating: 4,
    foodQuality: 5,
    taste: 4,
    portionSize: 4,
    service: 5,
    cleanliness: 5,
    atmosphere: 5,
    valueForMoney: 3,
    pricePaidBdt: 2400,
    body: "Gorgeous evening breeze overlooking Gulshan Lake. The medium-rare ribeye was cooked accurately and the staff were attentive.",
  },
  {
    slug: "gulshan-lakeview-rooftop-grill",
    userId: "seed_user_sadia",
    userName: "Sadia Afrin",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 4,
    service: 5,
    cleanliness: 5,
    atmosphere: 5,
    valueForMoney: 4,
    pricePaidBdt: 1950,
    body: "Ideal spot for an anniversary dinner. Herb-crusted salmon and passionfruit cooler were both standout items.",
  },
  {
    slug: "banani-smash-bun-lab",
    userId: "seed_user_imran",
    userName: "Imran Hossain",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 4,
    service: 4,
    cleanliness: 5,
    atmosphere: 5,
    valueForMoney: 4,
    pricePaidBdt: 680,
    body: "Crispy lacy beef edges on the double smash burger and the house brioche bun never gets soggy. Truffle fries are a must-order.",
  },
  {
    slug: "banani-smash-bun-lab",
    userId: "seed_user_tasnim",
    userName: "Tasnim Tabassum",
    overallRating: 4,
    foodQuality: 4,
    taste: 5,
    portionSize: 4,
    service: 4,
    cleanliness: 4,
    atmosphere: 4,
    valueForMoney: 4,
    pricePaidBdt: 620,
    body: "Great music and fast service on Road 11. The salted caramel shake is rich without being overly sweet.",
  },
  {
    slug: "uttara-pitha-vorta-kitchen",
    userId: "seed_user_nusrat",
    userName: "Nusrat Jahan",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 5,
    service: 5,
    cleanliness: 5,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 360,
    body: "Feels like a Sunday family lunch at home. The shutki vorta, kalijeera vorta, and ilish bhuna paired with hot steamed rice were phenomenal.",
  },
  {
    slug: "uttara-pitha-vorta-kitchen",
    userId: "seed_user_tanvir",
    userName: "Tanvir Ahmed",
    overallRating: 4,
    foodQuality: 5,
    taste: 4,
    portionSize: 5,
    service: 4,
    cleanliness: 5,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 340,
    body: "Very clean kitchen and generous portions. Their bhapa pitha with date-palm jaggery after 5 PM is a great bonus.",
  },
  {
    slug: "mirpur-fuchka-chotpoti-corner",
    userId: "seed_user_sadia",
    userName: "Sadia Afrin",
    overallRating: 4,
    foodQuality: 4,
    taste: 5,
    portionSize: 4,
    service: 4,
    cleanliness: 5,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 180,
    body: "Finally a fuchka spot that uses filtered water and gloves! The doi fuchka has the right balance of sweet yogurt and tangy tamarind.",
  },
  {
    slug: "mirpur-fuchka-chotpoti-corner",
    userId: "seed_user_maliha",
    userName: "Maliha Rahman",
    overallRating: 4,
    foodQuality: 4,
    taste: 4,
    portionSize: 4,
    service: 4,
    cleanliness: 4,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 160,
    body: "Crisp shells and spicy chotpoti with generous grated egg topping. Gets lively right after sunset.",
  },
  {
    slug: "mohammadpur-bihari-charcoal",
    userId: "seed_user_farhan",
    userName: "Farhan Chowdhury",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 4,
    service: 4,
    cleanliness: 4,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 320,
    body: "Smoky beef boti kabab straight off the charcoal skewers with soft garlic naan. Easily one of the best evening BBQ stops in Mohammadpur.",
  },
  {
    slug: "mohammadpur-bihari-charcoal",
    userId: "seed_user_imran",
    userName: "Imran Hossain",
    overallRating: 4,
    foodQuality: 4,
    taste: 5,
    portionSize: 4,
    service: 4,
    cleanliness: 3,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 290,
    body: "Seekh kababs are juicy and well-spiced. Outdoor seating is casual and bustling—great for a quick hangout with friends.",
  },
  {
    slug: "bashundhara-ramen-bao-bar",
    userId: "seed_user_tasnim",
    userName: "Tasnim Tabassum",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 4,
    service: 5,
    cleanliness: 5,
    atmosphere: 5,
    valueForMoney: 4,
    pricePaidBdt: 590,
    body: "Rich, creamy chicken paitan broth with a perfectly jammy ajitama egg. Cozy interior for NSU and IUB students.",
  },
  {
    slug: "bashundhara-ramen-bao-bar",
    userId: "seed_user_rafiq",
    userName: "Rafiqul Islam",
    overallRating: 4,
    foodQuality: 4,
    taste: 4,
    portionSize: 4,
    service: 4,
    cleanliness: 5,
    atmosphere: 5,
    valueForMoney: 4,
    pricePaidBdt: 540,
    body: "The crispy chicken bao buns are super fluffy. Wi-Fi is reliable and the staff never rush you.",
  },
  {
    slug: "bailey-road-espresso-pastry",
    userId: "seed_user_maliha",
    userName: "Maliha Rahman",
    overallRating: 5,
    foodQuality: 5,
    taste: 5,
    portionSize: 4,
    service: 5,
    cleanliness: 5,
    atmosphere: 5,
    valueForMoney: 4,
    pricePaidBdt: 450,
    body: "Love that they roast single-origin Bandarban beans. The flat white and flaky almond croissant make this my go-to study cafe.",
  },
  {
    slug: "bailey-road-espresso-pastry",
    userId: "seed_user_sadia",
    userName: "Sadia Afrin",
    overallRating: 4,
    foodQuality: 4,
    taste: 4,
    portionSize: 4,
    service: 5,
    cleanliness: 5,
    atmosphere: 5,
    valueForMoney: 4,
    pricePaidBdt: 410,
    body: "Quiet upstairs seating with power outlets at every table. Iced Spanish latte is consistently good.",
  },
  {
    slug: "khilgaon-taltola-wood-fired-pizza",
    userId: "seed_user_imran",
    userName: "Imran Hossain",
    overallRating: 4,
    foodQuality: 5,
    taste: 4,
    portionSize: 4,
    service: 4,
    cleanliness: 4,
    atmosphere: 4,
    valueForMoney: 4,
    pricePaidBdt: 750,
    body: "Proper leopard-spotted Neapolitan crust from the brick oven! Margherita with fresh basil tasted light and authentic.",
  },
  {
    slug: "khilgaon-taltola-wood-fired-pizza",
    userId: "seed_user_tanvir",
    userName: "Tanvir Ahmed",
    overallRating: 4,
    foodQuality: 4,
    taste: 5,
    portionSize: 4,
    service: 4,
    cleanliness: 4,
    atmosphere: 4,
    valueForMoney: 5,
    pricePaidBdt: 820,
    body: "Best wood-fired pizza in Khilgaon without having to drive to Gulshan. Pepperoni & honey drizzle pizza is a hidden gem.",
  },
];

async function runSeed() {
  console.log("🌱 Starting Dhaka Bites database seed...");
  await connectDB();

  // Remove legacy sample-* slugs so no stale demo entries remain
  await Restaurant.deleteMany({ slug: { $regex: /^sample-/ } });

  const slugToId = new Map<string, mongoose.Types.ObjectId>();

  for (const item of dhakaRestaurants) {
    const doc = await Restaurant.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          ...item,
          approvalStatus: "approved",
          amenities:
            item.priceRange === "expensive"
              ? ["AC Dining", "Rooftop", "Parking", "Family Friendly"]
              : item.priceRange === "moderate"
                ? ["AC Dining", "Family Friendly", "Student Budget"]
                : ["Student Budget", "Late Night"],
        },
      },
      { upsert: true, new: true }
    );
    slugToId.set(item.slug, doc._id);
  }
  console.log(`✅ Upserted ${dhakaRestaurants.length} Dhaka restaurants.`);

  let reviewCount = 0;
  for (const rev of seedReviews) {
    const restaurantId = slugToId.get(rev.slug);
    if (!restaurantId) continue;

    await Review.findOneAndUpdate(
      { userId: rev.userId, restaurantId },
      {
        $set: {
          userId: rev.userId,
          userName: rev.userName,
          restaurantId,
          overallRating: rev.overallRating,
          foodQuality: rev.foodQuality,
          taste: rev.taste,
          portionSize: rev.portionSize,
          service: rev.service,
          cleanliness: rev.cleanliness,
          atmosphere: rev.atmosphere,
          valueForMoney: rev.valueForMoney,
          pricePaidBdt: rev.pricePaidBdt,
          body: rev.body,
          demoVisitStatus: "unverified",
          status: "published",
        },
      },
      { upsert: true, new: true }
    );
    reviewCount++;
  }
  console.log(`✅ Upserted ${reviewCount} community reviews.`);

  // Recalculate aggregate ratings and review counts for all restaurants
  for (const restaurantId of slugToId.values()) {
    await recalculateRestaurantStats(restaurantId);
  }
  console.log("✅ Recalculated average ratings & review counts.");

  // Seed initial Admin account from .env
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase().trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    const auth = initAuth();
    const db = getNativeDb();
    const existingAdmin = await db.collection("user").findOne({ email: adminEmail });

    if (!existingAdmin) {
      await auth.api.signUpEmail({
        body: {
          name: "Dhaka Bites Admin",
          email: adminEmail,
          password: adminPassword,
        },
      });
    }

    await db.collection("user").updateOne(
      { email: adminEmail },
      {
        $set: {
          role: "admin",
          status: "active",
          emailVerified: true,
          updatedAt: new Date(),
        },
      }
    );
    console.log(`🛡️  Admin account ready: ${adminEmail}`);
  } else {
    console.log("ℹ️  Skipping admin seed (SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD not set in .env).");
  }

  await mongoose.disconnect();
  process.exit(0);
}

runSeed().catch((err) => {
  console.error("❌ Seed script error:", err);
  process.exit(1);
});
