import fs from 'fs';
import otpAuthRouter from "./routes/otpAuth";
import multer from 'multer';
import path from 'path';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const app = express();

// Ensure local uploads directory exists
fs.mkdirSync(path.join(__dirname, '../uploads'), { recursive: true });

// Local Upload Storage (S3 placeholder)
const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`);
  },
});
const upload = multer({ storage });

/* UPLOADS_MIME_FIX */
app.use('/uploads', (req: Request, res: Response, next: any) => {
  try {
    const cleanRel = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    if (cleanRel && !path.extname(cleanRel)) {
      const fullFile = path.join(__dirname, '../uploads', cleanRel);
      if (fs.existsSync(fullFile) && fs.statSync(fullFile).isFile()) {
        const fd = fs.openSync(fullFile, 'r');
        const buf = Buffer.alloc(16);
        fs.readSync(fd, buf, 0, 16, 0);
        fs.closeSync(fd);
        const hex = buf.toString('hex');
        if (hex.startsWith('89504e47')) res.type('image/png');
        else if (hex.startsWith('ffd8ff')) res.type('image/jpeg');
        else if (hex.startsWith('47494638')) res.type('image/gif');
        else if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') res.type('image/webp');
        else if (buf.slice(4, 8).toString('ascii') === 'ftyp') res.type('video/mp4');
      }
    }
  } catch {}
  next();
});
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());
app.use("/api/auth", otpAuthRouter);

// ==========================================
// STARTER CATALOG, STUDIOS & REVIEWS SEEDING
// ==========================================
const STARTER_STUDIOS = [
  {
    sellerId: 'seller_artisan_01',
    studioName: 'Jaipur Heritage Studio',
    city: 'Tanjore, Tamil Nadu',
    pincode: '613001',
    latitude: 10.787,
    longitude: 79.1378,
    craftCategories: JSON.stringify(['Woodwork', 'Pottery', 'Jewelry', 'Handicrafts']),
    yearsExperience: 12,
    bio: 'Third-generation family workshop crafting heirloom woodwork, pottery, and festive decor using traditional hand tools.',
    qualityStandards:
      'Seasoned solid hardwood • Hand-rubbed natural linseed & beeswax finish • 3-point pre-dispatch quality inspection',
  },
  {
    sellerId: 'seller_artisan_02',
    studioName: 'Pondy Terracotta Collective',
    city: 'Puducherry',
    pincode: '605001',
    latitude: 11.9416,
    longitude: 79.8083,
    craftCategories: JSON.stringify(['Pottery', 'Handicrafts']),
    yearsExperience: 9,
    bio: 'Coastal studio specializing in kiln-fired river clay pottery, festive diyas, and bespoke architectural terracotta.',
    qualityStandards:
      'Locally sourced river clay • Natural mineral pigments • Drop-tested honeycomb packaging',
  },
  {
    sellerId: 'seller_artisan_03',
    studioName: 'Kumbakonam Brass Works',
    city: 'Kumbakonam, Tamil Nadu',
    pincode: '612001',
    latitude: 10.9601,
    longitude: 79.3845,
    craftCategories: JSON.stringify(['Metalcraft', 'Woodwork']),
    yearsExperience: 18,
    bio: 'Master bronze and brass smiths continuing Chola-era lost-wax casting for lamps, bells, and temple crafts.',
    qualityStandards:
      'Pure virgin brass alloy • Traditional lost-wax casting • Lifetime structural finish guarantee',
  },
  {
    sellerId: 'seller_artisan_04',
    studioName: 'Pink City Looms & Guild',
    city: 'Jaipur, Rajasthan',
    pincode: '302001',
    latitude: 26.9124,
    longitude: 75.7873,
    craftCategories: JSON.stringify(['Textiles', 'Pottery', 'Woodwork', 'Jewelry']),
    yearsExperience: 15,
    bio: 'Artisan cooperative crafting hand-block prints, Zardozi nameplates, blue pottery, and handloom wedding stoles.',
    qualityStandards:
      '100% natural fibers • Vegetable dyes • Certified handloom guild weaving',
  },
];

const STARTER_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Hand-carved Wooden Temple',
    price: '₹4,500',
    sellerId: 'seller_artisan_01',
    seller: 'Jaipur Heritage Studio',
    type: 'Normal',
    category: 'Woodwork',
    occasion: 'Festivals',
    deal: null,
    description:
      'Hand-chiselled seasoned Sheesham wood home mandir with brass bell accents and a warm matte natural oil finish.',
  },
  {
    id: 'prod-2',
    name: 'Terracotta Festive Diyas (Pack of 6)',
    price: '₹349',
    sellerId: 'seller_artisan_02',
    seller: 'Pondy Terracotta Collective',
    type: 'Deals/Clearance',
    category: 'Pottery',
    occasion: 'Festivals',
    deal: '40% OFF',
    description:
      'Kiln-fired river clay diyas hand-painted with earth mineral pigments for Diwali and festive lighting.',
  },
  {
    id: 'prod-3',
    name: 'Customized Embroidered Nameplate',
    price: 'Get Quote',
    sellerId: 'seller_artisan_04',
    seller: 'Pink City Looms & Guild',
    type: 'Custom Order',
    category: 'Textiles',
    occasion: 'Weddings',
    deal: null,
    description:
      'Bespoke Zardozi and mirror-work textile nameplate tailored to your family name, color palette, and frame size.',
  },
  {
    id: 'prod-4',
    name: 'Brass Vintage Oil Lamp',
    price: '₹1,299',
    sellerId: 'seller_artisan_03',
    seller: 'Kumbakonam Brass Works',
    type: 'Normal',
    category: 'Metalcraft',
    occasion: 'Cultural',
    deal: null,
    description:
      'Sand-cast antique-finish brass diya sculpted using traditional lost-wax temple casting techniques.',
  },
  {
    id: 'prod-5',
    name: 'Handcrafted Kundan Silver Earrings',
    price: '₹1,850',
    sellerId: 'seller_artisan_01',
    seller: 'Jaipur Heritage Studio',
    type: 'Normal',
    category: 'Jewelry',
    occasion: 'Birthdays',
    deal: null,
    description:
      'Sterling silver meenakari jhumkas set with uncut glass kundan stones, packaged in a handmade velvet box.',
  },
  {
    id: 'prod-6',
    name: 'Handloom Banarasi Silk Gift Stole',
    price: '₹2,100',
    sellerId: 'seller_artisan_04',
    seller: 'Pink City Looms & Guild',
    type: 'Deals/Clearance',
    category: 'Textiles',
    occasion: 'Weddings',
    deal: '25% OFF',
    description:
      'Pit-loom woven mulberry silk stole with subtle zari motifs—ideal for wedding return gifts and celebrations.',
  },
];

const STARTER_REVIEWS = [
  {
    id: 'seed-rev-pondy-1',
    orderId: 'seed-ord-pondy-1',
    artisanId: 'seller_artisan_02',
    reviewerId: 'buyer_seed_01',
    rating: 5,
    comment: 'Super crisp clay detailing and arrived unbroken within 2 days!',
  },
  {
    id: 'seed-rev-pondy-2',
    orderId: 'seed-ord-pondy-2',
    artisanId: 'seller_artisan_02',
    reviewerId: 'buyer_seed_02',
    rating: 5,
    comment: 'Gorgeous earthy pigment finish on the terracotta lamps.',
  },
  {
    id: 'seed-rev-kumba-1',
    orderId: 'seed-ord-kumba-1',
    artisanId: 'seller_artisan_03',
    reviewerId: 'buyer_seed_01',
    rating: 5,
    comment: 'Heavy authentic brass casting—museum-grade finish.',
  },
  {
    id: 'seed-rev-kumba-2',
    orderId: 'seed-ord-kumba-2',
    artisanId: 'seller_artisan_03',
    reviewerId: 'buyer_seed_03',
    rating: 4,
    comment: 'Beautiful oil lamp, well-balanced and polished nicely.',
  },
  {
    id: 'seed-rev-jaipur-1',
    orderId: 'seed-ord-jaipur-1',
    artisanId: 'seller_artisan_04',
    reviewerId: 'buyer_seed_02',
    rating: 5,
    comment: 'Zardozi stitching was spotless and packaged like a luxury gift.',
  },
];

function safeParseStringArray(raw?: string | null): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean);
    }
    return [];
  } catch {
    return [];
  }
}

let dataSeeded = false;
async function ensureSeedData() {
  if (dataSeeded) return;

  for (const studio of STARTER_STUDIOS) {
    const existing = await prisma.artisanProfile.findUnique({
      where: { sellerId: studio.sellerId },
    });
    if (!existing) {
      await prisma.artisanProfile.create({
        data: {
          ...studio,
          bannerImageUrl: null,
          galleryJson: '[]',
        },
      });
    } else {
      const existingCats = safeParseStringArray(existing.craftCategories);
      const needsCoords = existing.latitude === null || existing.longitude === null;
      const needsCats = existingCats.length === 0;
      if (needsCoords || needsCats) {
        await prisma.artisanProfile.update({
          where: { sellerId: studio.sellerId },
          data: {
            ...(needsCoords && {
              pincode: existing.pincode || studio.pincode,
              latitude: studio.latitude,
              longitude: studio.longitude,
            }),
            ...(needsCats && { craftCategories: studio.craftCategories }),
          },
        });
      }
    }
  }

  for (const item of STARTER_PRODUCTS) {
    await prisma.product.upsert({
      where: { id: item.id },
      update: {},
      create: item,
    });
  }

  for (const rev of STARTER_REVIEWS) {
    await prisma.review.upsert({
      where: { id: rev.id },
      update: {},
      create: rev,
    });
  }

  dataSeeded = true;
}

// ==========================================
// GEO / PINCODE PROXIMITY & RATING HELPERS
// ==========================================
const PINCODE_COORDS_LOOKUP: Record<string, { lat: number; lng: number }> = {
  '605': { lat: 11.9416, lng: 79.8083 }, // Puducherry
  '600': { lat: 13.0827, lng: 80.2707 }, // Chennai
  '613': { lat: 10.787, lng: 79.1378 },  // Tanjore
  '612': { lat: 10.9601, lng: 79.3845 }, // Kumbakonam
  '620': { lat: 10.7905, lng: 78.7047 }, // Tiruchirappalli
  '641': { lat: 11.0168, lng: 76.9558 }, // Coimbatore
  '560': { lat: 12.9716, lng: 77.5946 }, // Bengaluru
  '500': { lat: 17.385, lng: 78.4867 },  // Hyderabad
  '400': { lat: 19.076, lng: 72.8777 },  // Mumbai
  '110': { lat: 28.6139, lng: 77.209 },  // New Delhi
  '302': { lat: 26.9124, lng: 75.7873 }, // Jaipur
  '700': { lat: 22.5726, lng: 88.3639 }, // Kolkata
};

function approxCoordsFromPincode(pincode?: string | null): { lat: number; lng: number } | null {
  const clean = String(pincode || '').replace(/\D/g, '');
  if (clean.length < 3) return null;
  return PINCODE_COORDS_LOOKUP[clean.slice(0, 3)] || null;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function evaluateProximity(params: {
  buyerLat?: number | null;
  buyerLng?: number | null;
  buyerPincode?: string | null;
  sellerLat?: number | null;
  sellerLng?: number | null;
  sellerPincode?: string | null;
}): {
  distanceKm: number | null;
  proximityPoints: number;
  baseWave: number;
  proximityLabel: string;
} {
  const bLat = params.buyerLat ?? approxCoordsFromPincode(params.buyerPincode)?.lat ?? null;
  const bLng = params.buyerLng ?? approxCoordsFromPincode(params.buyerPincode)?.lng ?? null;
  const sLat = params.sellerLat ?? approxCoordsFromPincode(params.sellerPincode)?.lat ?? null;
  const sLng = params.sellerLng ?? approxCoordsFromPincode(params.sellerPincode)?.lng ?? null;

  // Primary: GPS Haversine distance
  if (bLat !== null && bLng !== null && sLat !== null && sLng !== null) {
    const km = haversineKm(bLat, bLng, sLat, sLng);
    if (km <= 35) {
      return { distanceKm: km, proximityPoints: 60, baseWave: 1, proximityLabel: `Local (${km} km)` };
    }
    if (km <= 180) {
      return { distanceKm: km, proximityPoints: 50, baseWave: 1, proximityLabel: `Nearby (${km} km)` };
    }
    if (km <= 500) {
      return { distanceKm: km, proximityPoints: 36, baseWave: 2, proximityLabel: `Regional (${km} km)` };
    }
    if (km <= 1200) {
      return { distanceKm: km, proximityPoints: 22, baseWave: 3, proximityLabel: `Cross-Region (${km} km)` };
    }
    return { distanceKm: km, proximityPoints: 10, baseWave: 3, proximityLabel: `Pan-India (${km} km)` };
  }

  // Fallback: Indian 6-digit pincode hierarchy
  const bp = String(params.buyerPincode || '').replace(/\D/g, '');
  const sp = String(params.sellerPincode || '').replace(/\D/g, '');
  if (bp.length >= 4 && sp.length >= 4 && bp.slice(0, 4) === sp.slice(0, 4)) {
    return { distanceKm: null, proximityPoints: 60, baseWave: 1, proximityLabel: 'Local City Match' };
  }
  if (bp.length >= 3 && sp.length >= 3 && bp.slice(0, 3) === sp.slice(0, 3)) {
    return { distanceKm: null, proximityPoints: 48, baseWave: 1, proximityLabel: 'Same District' };
  }
  if (bp.length >= 2 && sp.length >= 2 && bp.slice(0, 2) === sp.slice(0, 2)) {
    return { distanceKm: null, proximityPoints: 36, baseWave: 2, proximityLabel: 'Same State Circle' };
  }
  if (bp.length >= 1 && sp.length >= 1 && bp[0] === sp[0]) {
    return { distanceKm: null, proximityPoints: 22, baseWave: 2, proximityLabel: 'Same Postal Zone' };
  }
  return { distanceKm: null, proximityPoints: 10, baseWave: 3, proximityLabel: 'Pan-India Artisan' };
}

function parsePriceToNumber(rawPrice: string | number): number {
  if (typeof rawPrice === 'number') return rawPrice;
  const cleaned = String(rawPrice).replace(/[^0-9.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function safeParseGallery(raw: string): Array<{ id: string; imageUrl: string; caption: string }> {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface SellerRatingStats {
  averageRating: number;
  reviewCount: number;
  positiveReviews: number; // 4★ and 5★ reviews
}

async function getSellerRatingMap() {
  const allReviews = await prisma.review.findMany();
  const buckets = new Map<string, number[]>();

  for (const r of allReviews) {
    const normalizedId = r.artisanId === 'artisan-1' ? 'seller_artisan_01' : r.artisanId;
    const list = buckets.get(normalizedId) || [];
    list.push(r.rating);
    buckets.set(normalizedId, list);
  }

  const result = new Map<string, SellerRatingStats>();
  for (const [sellerId, ratings] of buckets.entries()) {
    const reviewCount = ratings.length;
    const positiveReviews = ratings.filter((rt) => rt >= 4).length;
    const averageRating =
      reviewCount > 0
        ? Number((ratings.reduce((s, v) => s + v, 0) / reviewCount).toFixed(1))
        : 0;
    result.set(sellerId, { averageRating, reviewCount, positiveReviews });
  }
  return result;
}

async function getOrCreateArtisanProfile(sellerId: string) {
  await ensureSeedData();
  let profile = await prisma.artisanProfile.findUnique({ where: { sellerId } });
  if (!profile) {
    profile = await prisma.artisanProfile.create({
      data: {
        sellerId,
        studioName: 'Artisan Studio',
        city: 'India',
        pincode: '605001',
        latitude: 11.9416,
        longitude: 79.8083,
        craftCategories: JSON.stringify(['Handicrafts']),
        yearsExperience: 5,
        bio: 'Independent Indian craft workshop.',
        qualityStandards: 'Handcrafted to order with pre-dispatch quality check.',
        bannerImageUrl: null,
        galleryJson: '[]',
      },
    });
  }
  return profile;
}

async function buildArtisanProfilePayload(sellerId: string) {
  await ensureSeedData();
  const profile = await getOrCreateArtisanProfile(sellerId);

  const reviewFilterIds =
    sellerId === 'seller_artisan_01' ? [sellerId, 'artisan-1'] : [sellerId];

  const [deliveredOrdersCount, totalOrdersCount, reviews, listings] = await Promise.all([
    prisma.order.count({
      where: { sellerId, orderStatus: 'DELIVERED' },
    }),
    prisma.order.count({
      where: { sellerId },
    }),
    prisma.review.findMany({
      where: { artisanId: { in: reviewFilterIds } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const reviewCount = reviews.length;
  const positiveReviews = reviews.filter((r) => r.rating >= 4).length;
  const averageRating =
    reviewCount > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
      : 0;

  return {
    profile: {
      id: profile.id,
      sellerId: profile.sellerId,
      studioName: profile.studioName,
      city: profile.city,
      pincode: profile.pincode,
      latitude: profile.latitude,
      longitude: profile.longitude,
      craftCategories: safeParseStringArray(profile.craftCategories),
      yearsExperience: profile.yearsExperience,
      bio: profile.bio,
      qualityStandards: profile.qualityStandards,
      bannerImageUrl: profile.bannerImageUrl,
      gallery: safeParseGallery(profile.galleryJson),
      updatedAt: profile.updatedAt,
    },
    metrics: {
      deliveredOrdersCount,
      totalOrdersCount,
      averageRating,
      reviewCount,
      positiveReviews,
      activeListingsCount: listings.length,
    },
    reviews,
    listings,
  };
}

// ==========================================
// NOTIFICATION HELPER
// ==========================================
async function createNotification(params: {
  recipientId: string;
  recipientRole: 'BUYER' | 'SELLER' | 'ADMIN';
  type: 'QUOTE' | 'ORDER' | 'ESCROW' | 'DISPUTE' | 'MODERATION' | 'MESSAGE';
  title: string;
  message: string;
  referenceId?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        recipientId: params.recipientId,
        recipientRole: params.recipientRole,
        type: params.type,
        title: params.title,
        message: params.message,
        referenceId: params.referenceId ?? null,
      },
    });
  } catch (err) {
    console.error('[NOTIFICATION ERROR]:', err);
  }
}

// ==========================================
// CATEGORY + ADAPTIVE STAGGERED WAVE ENGINE
// ==========================================
const WAVE_EXPANSION_INTERVAL_MS = 2 * 60 * 60 * 1000; // 2 hours in production
const MIN_INITIAL_WAVE_POOL = 2; // Adaptive safeguard: unlock next wave immediately if fewer than 2 studios match Wave 1

async function createAdaptiveDispatchesForRequest(request: {
  id: string;
  requirement: string;
  category: string;
  pincode: string;
  buyerLatitude: number | null;
  buyerLongitude: number | null;
}) {
  await ensureSeedData();
  const [studios, ratingMap] = await Promise.all([
    prisma.artisanProfile.findMany(),
    getSellerRatingMap(),
  ]);

  const targetCategory = String(request.category || 'Handicrafts').trim().toLowerCase();

  // Stage 1: Category Filter — only include sellers offering the buyer's requested craft category
  const categoryMatchedStudios = studios.filter((studio) => {
    const cats = safeParseStringArray(studio.craftCategories).map((c) => c.toLowerCase());
    return targetCategory === 'all' || cats.includes(targetCategory);
  });

  if (categoryMatchedStudios.length === 0) {
    await prisma.customRequest.update({
      where: { id: request.id },
      data: { currentWave: 1, nextWaveAt: null },
    });
    return {
      activeWave: 1,
      publishedCount: 0,
      totalMatched: 0,
      category: request.category,
    };
  }

  // Stage 2: Score matched studios on Proximity (nearest -> farthest) + Positive Ratings (4★–5★) + Avg Rating
  const scored = categoryMatchedStudios.map((studio) => {
    const stats = ratingMap.get(studio.sellerId) || {
      averageRating: 0,
      reviewCount: 0,
      positiveReviews: 0,
    };

    const prox = evaluateProximity({
      buyerLat: request.buyerLatitude,
      buyerLng: request.buyerLongitude,
      buyerPincode: request.pincode,
      sellerLat: studio.latitude,
      sellerLng: studio.longitude,
      sellerPincode: studio.pincode,
    });

    const ratingBonus = Math.min(stats.positiveReviews * 4, 30) + stats.averageRating * 2;
    const matchScore = Number((prox.proximityPoints + ratingBonus).toFixed(1));

    return {
      sellerId: studio.sellerId,
      studioName: studio.studioName,
      wave: prox.baseWave,
      matchScore,
      distanceKm: prox.distanceKm,
      proximityLabel: prox.proximityLabel,
      positiveReviews: stats.positiveReviews,
      averageRating: stats.averageRating,
    };
  });

  // Sort strictly from highest combined score (closest + most positively rated) down to farthest
  scored.sort((a, b) => b.matchScore - a.matchScore);

  // Stage 3: Adaptive Wave Safeguard (avoid empty local waves in niche categories)
  const wave1Count = scored.filter((s) => s.wave === 1).length;
  let activeWave = 1;
  if (wave1Count < MIN_INITIAL_WAVE_POOL) {
    const upToWave2 = scored.filter((s) => s.wave <= 2).length;
    if (upToWave2 >= MIN_INITIAL_WAVE_POOL || !scored.some((s) => s.wave > 2)) {
      activeWave = upToWave2 > 0 ? 2 : 3;
    } else {
      activeWave = 3;
    }
  }

  const now = new Date();
  const hasQueuedLaterWaves = scored.some((s) => s.wave > activeWave);

  await prisma.$transaction([
    prisma.requestDispatch.createMany({
      data: scored.map((item, idx) => ({
        requestId: request.id,
        sellerId: item.sellerId,
        studioName: item.studioName,
        matchedCategory: request.category,
        wave: item.wave,
        rank: idx + 1,
        matchScore: item.matchScore,
        distanceKm: item.distanceKm,
        proximityLabel: item.proximityLabel,
        positiveReviews: item.positiveReviews,
        averageRating: item.averageRating,
        status: item.wave <= activeWave ? 'PUBLISHED' : 'QUEUED',
        publishedAt: item.wave <= activeWave ? now : null,
      })),
    }),
    prisma.customRequest.update({
      where: { id: request.id },
      data: {
        currentWave: activeWave,
        nextWaveAt: hasQueuedLaterWaves ? new Date(now.getTime() + WAVE_EXPANSION_INTERVAL_MS) : null,
      },
    }),
  ]);

  // Notify immediately published Wave studios
  const publishedNow = scored.filter((s) => s.wave <= activeWave);
  await Promise.all(
    publishedNow.map((s) =>
      createNotification({
        recipientId: s.sellerId,
        recipientRole: 'SELLER',
        type: 'QUOTE',
        title: `Wave ${s.wave} ${request.category} Match • ${s.proximityLabel}`,
        message: `${request.requirement.slice(0, 68)} (Score: ${s.matchScore})`,
        referenceId: request.id,
      })
    )
  );

  return {
    activeWave,
    publishedCount: publishedNow.length,
    totalMatched: scored.length,
    category: request.category,
  };
}

async function expandRequestToNextWave(requestId: string) {
  const reqRecord = await prisma.customRequest.findUnique({
    where: { id: requestId },
    include: { dispatches: { orderBy: { rank: 'asc' } } },
  });

  if (!reqRecord) return { error: 'Request not found.', statusCode: 404 };
  if (reqRecord.status !== 'OPEN_FOR_QUOTES') {
    return { error: 'Request is already closed/accepted.', statusCode: 400 };
  }

  const queued = reqRecord.dispatches.filter((d) => d.status === 'QUEUED');
  if (queued.length === 0) {
    return {
      alreadyMax: true,
      currentWave: reqRecord.currentWave,
      newlyPublishedCount: 0,
      message: `All matched ${reqRecord.category} studios already have access to this request.`,
    };
  }

  const nextWave = Math.min(...queued.map((q) => q.wave));
  const toPublish = queued.filter((q) => q.wave === nextWave);
  const stillQueuedAfter = queued.some((q) => q.wave > nextWave);
  const now = new Date();

  await prisma.$transaction([
    prisma.requestDispatch.updateMany({
      where: { id: { in: toPublish.map((d) => d.id) } },
      data: { status: 'PUBLISHED', publishedAt: now },
    }),
    prisma.customRequest.update({
      where: { id: requestId },
      data: {
        currentWave: nextWave,
        nextWaveAt: stillQueuedAfter ? new Date(now.getTime() + WAVE_EXPANSION_INTERVAL_MS) : null,
      },
    }),
  ]);

  await Promise.all(
    toPublish.map((d) =>
      createNotification({
        recipientId: d.sellerId,
        recipientRole: 'SELLER',
        type: 'QUOTE',
        title: `Wave ${nextWave} ${reqRecord.category} Match • ${d.proximityLabel}`,
        message: `${reqRecord.requirement.slice(0, 68)} (Score: ${d.matchScore})`,
        referenceId: requestId,
      })
    )
  );

  return {
    alreadyMax: false,
    currentWave: nextWave,
    newlyPublishedCount: toPublish.length,
    studiosUnlocked: toPublish.map((d) => d.studioName),
    message: `Expanded to Wave ${nextWave}: unlocked ${toPublish.length} additional ${reqRecord.category} studio(s).`,
  };
}

// Background adaptive wave expansion worker
setInterval(async () => {
  try {
    const dueRequests = await prisma.customRequest.findMany({
      where: {
        status: 'OPEN_FOR_QUOTES',
        nextWaveAt: { lte: new Date() },
      },
      include: { quotes: true },
    });

    for (const reqItem of dueRequests) {
      if (reqItem.quotes.length < 3) {
        await expandRequestToNextWave(reqItem.id);
      } else {
        await prisma.customRequest.update({
          where: { id: reqItem.id },
          data: { nextWaveAt: null },
        });
      }
    }
  } catch (err) {
    console.error('[WAVE WORKER ERROR]:', err);
  }
}, 60000);

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'active', platform: 'Craft Marketplace API', storage: 'SQLite via Prisma' });
});

// ==========================================
// GENERAL IMAGE UPLOAD
// ==========================================
app.post('/api/upload', upload.single('image'), (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided.' });
  }
  res.status(201).json({
    imageUrl: `http://localhost:5000/uploads/${req.file.filename}`,
  });
});

// ==========================================
// ARTISAN DIRECTORY & STUDIO PROFILE ROUTES
// ==========================================

app.get('/api/artisans', async (req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const [studios, ratingMap, deliveredOrders] = await Promise.all([
      prisma.artisanProfile.findMany({ orderBy: { sellerId: 'asc' } }),
      getSellerRatingMap(),
      prisma.order.groupBy({
        by: ['sellerId'],
        where: { orderStatus: 'DELIVERED' },
        _count: { id: true },
      }),
    ]);

    const deliveredMap = new Map(deliveredOrders.map((o) => [o.sellerId, o._count.id]));

    const enriched = studios.map((s) => {
      const stats = ratingMap.get(s.sellerId) || {
        averageRating: 0,
        reviewCount: 0,
        positiveReviews: 0,
      };
      return {
        sellerId: s.sellerId,
        studioName: s.studioName,
        city: s.city,
        pincode: s.pincode,
        latitude: s.latitude,
        longitude: s.longitude,
        craftCategories: safeParseStringArray(s.craftCategories),
        averageRating: stats.averageRating,
        reviewCount: stats.reviewCount,
        positiveReviews: stats.positiveReviews,
        deliveredOrdersCount: deliveredMap.get(s.sellerId) || 0,
      };
    });

    res.json(enriched);
  } catch (error) {
    console.error('Error fetching artisan directory:', error);
    res.status(500).json({ error: 'Failed to load artisans.' });
  }
});

app.get('/api/artisans/:sellerId/profile', async (req: Request, res: Response) => {
  try {
    const sellerId = String(req.params.sellerId || 'seller_artisan_01');
    const payload = await buildArtisanProfilePayload(sellerId);
    res.json(payload);
  } catch (error) {
    console.error('Error loading artisan profile:', error);
    res.status(500).json({ error: 'Failed to load artisan studio profile.' });
  }
});

app.put('/api/artisans/:sellerId/profile', async (req: Request, res: Response) => {
  try {
    const sellerId = String(req.params.sellerId || 'seller_artisan_01');
    const {
      studioName,
      city,
      pincode,
      latitude,
      longitude,
      craftCategories,
      yearsExperience,
      bio,
      qualityStandards,
      bannerImageUrl,
      gallery,
    } = req.body;

    const existing = await getOrCreateArtisanProfile(sellerId);
    const cleanedPin = pincode !== undefined ? String(pincode).replace(/\D/g, '').slice(0, 6) : existing.pincode;

    let resolvedLat = existing.latitude;
    let resolvedLng = existing.longitude;
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      resolvedLat = latitude;
      resolvedLng = longitude;
    } else if (pincode !== undefined && cleanedPin !== existing.pincode) {
      const approx = approxCoordsFromPincode(cleanedPin);
      if (approx) {
        resolvedLat = approx.lat;
        resolvedLng = approx.lng;
      }
    }

    const cleanedCategories =
      craftCategories !== undefined
        ? JSON.stringify(
            Array.isArray(craftCategories)
              ? craftCategories.map((c) => String(c).trim()).filter(Boolean)
              : []
          )
        : existing.craftCategories;

    await prisma.artisanProfile.update({
      where: { sellerId },
      data: {
        studioName:
          studioName !== undefined ? String(studioName).trim() || existing.studioName : existing.studioName,
        city: city !== undefined ? String(city).trim() : existing.city,
        pincode: cleanedPin || existing.pincode,
        latitude: resolvedLat,
        longitude: resolvedLng,
        craftCategories: cleanedCategories,
        yearsExperience:
          yearsExperience !== undefined
            ? Math.max(0, Number(yearsExperience) || 0)
            : existing.yearsExperience,
        bio: bio !== undefined ? String(bio) : existing.bio,
        qualityStandards:
          qualityStandards !== undefined ? String(qualityStandards) : existing.qualityStandards,
        bannerImageUrl:
          bannerImageUrl !== undefined
            ? bannerImageUrl
              ? String(bannerImageUrl)
              : null
            : existing.bannerImageUrl,
        galleryJson:
          gallery !== undefined ? JSON.stringify(Array.isArray(gallery) ? gallery : []) : existing.galleryJson,
      },
    });

    const payload = await buildArtisanProfilePayload(sellerId);
    res.json({ message: 'Studio profile saved!', ...payload });
  } catch (error) {
    console.error('Error updating artisan profile:', error);
    res.status(500).json({ error: 'Failed to save artisan studio profile.' });
  }
});

// ==========================================
// PUBLIC CATALOG & SELLER LISTINGS (WITH LIVE RATINGS)
// ==========================================

app.get('/api/products', async (req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const [products, ratingMap, activeBookings] = await Promise.all([
      prisma.product.findMany({ orderBy: { createdAt: 'desc' } }),
      getSellerRatingMap(),
      prisma.order.groupBy({
        by: ['productId'],
        where: {
          productId: { not: null },
          orderStatus: { not: 'CANCELLED' },
          paymentStatus: { notIn: ['RELEASED_TO_SELLER', 'REFUNDED'] },
        },
        _count: { id: true },
      }),
    ]);

    const activeBookingMap = new Map(
      activeBookings
        .filter((b) => Boolean(b.productId))
        .map((b) => [String(b.productId), b._count.id])
    );

    const enriched = products.map((p) => {
      const stats = ratingMap.get(p.sellerId) || {
        averageRating: 0,
        reviewCount: 0,
        positiveReviews: 0,
      };
      const activeBookingsCount = activeBookingMap.get(p.id) || 0;
      const availQty = Math.max(0, Number(p.availableQuantity ?? 10));
      const totalQty = Math.max(1, Number(p.totalQuantity ?? 10), availQty);
      const bookedPercent = Math.min(
        100,
        Math.max(0, Math.round(((totalQty - availQty) / totalQty) * 100))
      );
      const stockStatus =
        p.type === 'Custom Order'
          ? 'MADE_TO_ORDER'
          : availQty <= 0
          ? 'OUT_OF_STOCK'
          : bookedPercent >= 75
          ? 'LOW_STOCK'
          : 'IN_STOCK';

      return {
        ...p,
        totalQuantity: totalQty,
        availableQuantity: availQty,
        bookedPercent,
        stockStatus,
        activeBookingsCount,
        isPriceLocked: activeBookingsCount > 0,
        sellerAverageRating: stats.averageRating,
        sellerReviewCount: stats.reviewCount,
        sellerPositiveReviews: stats.positiveReviews,
      };
    });

    res.json(enriched);
  } catch (error) {
    console.error('Error fetching catalog products:', error);
    res.status(500).json({ error: 'Failed to load catalog products.' });
  }
});

app.post('/api/seller/products', async (req: Request, res: Response) => {
  try {
    const {
      name,
      price,
      sellerId,
      seller,
      type,
      category,
      occasion,
      deal,
      description,
      imageUrl,
      totalQuantity,
      quantity,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Craft title is required.' });
    }

    const resolvedType = type || 'Normal';
    let formattedPrice = 'Get Quote';
    let resolvedQty = 10;

    if (resolvedType !== 'Custom Order') {
      const numericPrice = parsePriceToNumber(price);
      if (numericPrice <= 0) {
        return res.status(400).json({ error: 'Please enter a valid price in ₹.' });
      }
      formattedPrice = `₹${numericPrice.toLocaleString('en-IN')}`;

      const parsedQty = Math.floor(Number(totalQuantity ?? quantity ?? 10));
      if (!Number.isFinite(parsedQty) || parsedQty < 1) {
        return res.status(400).json({ error: 'Please enter a valid stock quantity (at least 1 unit).' });
      }
      resolvedQty = parsedQty;
    }

    const resolvedSellerId = sellerId || 'seller_artisan_01';
    const profile = await getOrCreateArtisanProfile(resolvedSellerId);
    const resolvedSellerName = seller?.trim() || profile.studioName || 'Jaipur Heritage Studio';

    const newProduct = await prisma.product.create({
      data: {
        name: String(name).trim(),
        price: formattedPrice,
        sellerId: resolvedSellerId,
        seller: resolvedSellerName,
        type: resolvedType,
        category: category || 'Woodwork',
        occasion: occasion || 'Cultural',
        deal: deal && String(deal).trim() ? String(deal).trim() : null,
        description: description && String(description).trim() ? String(description).trim() : null,
        imageUrl: imageUrl || null,
        totalQuantity: resolvedQty,
        availableQuantity: resolvedQty,
      },
    });

    await createNotification({
      recipientId: 'admin_master_01',
      recipientRole: 'ADMIN',
      type: 'MODERATION',
      title: 'New Artisan Listing Published',
      message: `${resolvedSellerName} listed "${newProduct.name}" (${newProduct.price}).`,
      referenceId: newProduct.id,
    });

    res.status(201).json(newProduct);
  } catch (error) {
    console.error('Error creating seller listing:', error);
    res.status(500).json({ error: 'Failed to publish craft listing.' });
  }
});

app.patch('/api/seller/products/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const {
      name,
      price,
      sellerId,
      seller,
      type,
      category,
      occasion,
      deal,
      description,
      imageUrl,
      availableQuantity,
      totalQuantity,
    } = req.body;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Craft listing not found.' });
    }

    if (sellerId && existing.sellerId && existing.sellerId !== sellerId) {
      return res.status(403).json({ error: 'You can only edit listings belonging to your studio.' });
    }

    const resolvedName = name !== undefined ? String(name).trim() : existing.name;
    if (!resolvedName) {
      return res.status(400).json({ error: 'Craft title is required.' });
    }

    const resolvedType = type || existing.type || 'Normal';
    let formattedPrice = existing.price;

    if (resolvedType === 'Custom Order') {
      formattedPrice = 'Get Quote';
    } else if (price !== undefined) {
      const numericPrice = parsePriceToNumber(price);
      if (numericPrice <= 0) {
        return res.status(400).json({ error: 'Please enter a valid price in ₹.' });
      }
      formattedPrice = `₹${numericPrice.toLocaleString('en-IN')}`;
    } else if (parsePriceToNumber(existing.price) <= 0) {
      return res.status(400).json({ error: 'Please enter a valid price in ₹.' });
    }

    const resolvedDeal =
      resolvedType === 'Deals/Clearance'
        ? (deal && String(deal).trim()) || existing.deal || 'CLEARANCE'
        : null;

    const activeBookingsCount = await prisma.order.count({
      where: {
        productId: id,
        orderStatus: { not: 'CANCELLED' },
        paymentStatus: { notIn: ['RELEASED_TO_SELLER', 'REFUNDED'] },
      },
    });
    const isPriceLocked = activeBookingsCount > 0;

    if (isPriceLocked) {
      const existingType = existing.type || 'Normal';
      const existingNumeric = parsePriceToNumber(existing.price);
      const nextNumeric = parsePriceToNumber(formattedPrice);
      const amountDetailsChanged =
        resolvedType !== existingType ||
        (resolvedType !== 'Custom Order' && nextNumeric !== existingNumeric) ||
        (resolvedDeal || null) !== (existing.deal || null);

      if (amountDetailsChanged) {
        return res.status(409).json({
          error: `Price, listing type, and clearance details are locked while this craft has ${activeBookingsCount} active booked order(s) in escrow. You can still update title, photo, description, or stock.`,
        });
      }
    }

    let nextAvailable = existing.availableQuantity ?? 10;
    let nextTotal = existing.totalQuantity ?? 10;

    if (resolvedType !== 'Custom Order' && (availableQuantity !== undefined || totalQuantity !== undefined)) {
      const rawAvail = availableQuantity !== undefined ? availableQuantity : totalQuantity;
      const parsedAvail = Math.floor(Number(rawAvail));
      if (!Number.isFinite(parsedAvail) || parsedAvail < 0) {
        return res.status(400).json({ error: 'Stock quantity must be 0 or higher.' });
      }
      const bookedSoFar = Math.max(0, (existing.totalQuantity ?? 10) - (existing.availableQuantity ?? 10));
      nextAvailable = parsedAvail;
      if (bookedSoFar === 0) {
        nextTotal = Math.max(1, parsedAvail);
      } else if (parsedAvail > (existing.availableQuantity ?? 0)) {
        nextTotal = Math.max(existing.totalQuantity ?? 10, bookedSoFar + parsedAvail);
      } else {
        nextTotal = Math.max(existing.totalQuantity ?? 10, parsedAvail, 1);
      }
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        name: resolvedName,
        price: isPriceLocked ? existing.price : formattedPrice,
        type: isPriceLocked ? existing.type : resolvedType,
        category: category !== undefined ? String(category) : existing.category,
        occasion: occasion !== undefined ? String(occasion) : existing.occasion,
        deal: isPriceLocked ? existing.deal : resolvedDeal,
        description:
          description !== undefined
            ? String(description).trim() || null
            : existing.description,
        imageUrl: imageUrl !== undefined ? imageUrl || null : existing.imageUrl,
        totalQuantity: nextTotal,
        availableQuantity: nextAvailable,
        ...(seller ? { seller: String(seller).trim() } : {}),
      },
    });

    res.json(updatedProduct);
  } catch (error) {
    console.error('Error updating seller listing:', error);
    res.status(500).json({ error: 'Failed to update craft listing.' });
  }
});

app.delete('/api/seller/products/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.product.delete({ where: { id } });
    res.json({ success: true, id });
  } catch (error) {
    console.error('Error deleting seller listing:', error);
    res.status(500).json({ error: 'Failed to delete craft listing.' });
  }
});

// ==========================================
// NOTIFICATION ROUTES (MULTI-ROLE)
// ==========================================

app.get('/api/notifications', async (req: Request, res: Response) => {
  try {
    const role = req.query.role ? String(req.query.role).toUpperCase() : undefined;
    const userId = req.query.userId ? String(req.query.userId) : undefined;

    const where: any = {};
    if (role) where.recipientRole = role;
    if (userId) where.recipientId = userId;

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.notification.count({
        where: { ...where, isRead: false },
      }),
    ]);

    res.json({ notifications, unreadCount });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

app.patch('/api/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
    res.json(updated);
  } catch (error) {
    console.error('Error marking notification read:', error);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

app.patch('/api/notifications/read-all', async (req: Request, res: Response) => {
  try {
    const { role, userId } = req.body;
    const where: any = { isRead: false };
    if (role) where.recipientRole = String(role).toUpperCase();
    if (userId) where.recipientId = String(userId);

    const result = await prisma.notification.updateMany({
      where,
      data: { isRead: true },
    });

    res.json({ updatedCount: result.count });
  } catch (error) {
    console.error('Error marking all notifications read:', error);
    res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
});

// ==========================================
// IN-APP MESSAGING ROUTES
// ==========================================

app.get('/api/messages/:orderId', async (req: Request, res: Response) => {
  try {
    const orderId = String(req.params.orderId);
    const messages = await prisma.message.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

app.post('/api/messages', upload.single('photo'), async (req: Request, res: Response) => {
  try {
    const { orderId, senderId, receiverId, content } = req.body;
    const imageUrl = req.file ? `http://localhost:5000/uploads/${req.file.filename}` : null;

    const newMessage = await prisma.message.create({
      data: {
        orderId,
        senderId,
        receiverId,
        content: content || '',
        imageUrl,
      },
    });

    const targetRole: 'BUYER' | 'SELLER' | 'ADMIN' =
      receiverId === 'admin_master_01'
        ? 'ADMIN'
        : String(receiverId).startsWith('seller') || String(receiverId).startsWith('artisan')
        ? 'SELLER'
        : 'BUYER';

    await createNotification({
      recipientId: receiverId || (targetRole === 'SELLER' ? 'seller_artisan_01' : 'buyer_test_01'),
      recipientRole: targetRole,
      type: 'MESSAGE',
      title: 'New Order Message',
      message: content ? content.slice(0, 80) : 'Sent a photo attachment on an order.',
      referenceId: orderId,
    });

    res.json(newMessage);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// ==========================================
// PERSISTENT REVIEWS & RATINGS ROUTES
// ==========================================

app.post('/api/reviews', async (req: Request, res: Response) => {
  try {
    const { orderId, rating, comment, reviewerId, artisanId } = req.body;
    const clampedRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));

    const existing = await prisma.review.findFirst({ where: { orderId } });
    if (existing) {
      return res.status(409).json({
        error: 'You have already reviewed this order.',
        review: existing,
      });
    }

    const resolvedArtisanId =
      artisanId === 'artisan-1' || !artisanId ? 'seller_artisan_01' : String(artisanId);

    const newReview = await prisma.review.create({
      data: {
        orderId,
        rating: clampedRating,
        comment: comment ? String(comment).trim() : null,
        reviewerId: reviewerId || 'buyer_test_01',
        artisanId: resolvedArtisanId,
      },
    });

    await createNotification({
      recipientId: resolvedArtisanId,
      recipientRole: 'SELLER',
      type: 'ORDER',
      title: `New ${clampedRating}★ Verified Review`,
      message: comment
        ? `"${String(comment).slice(0, 80)}"`
        : `A buyer rated order ${String(orderId).slice(-8)} ${clampedRating}/5 stars.`,
      referenceId: orderId,
    });

    res.status(201).json(newReview);
  } catch (error) {
    console.error('Error submitting review:', error);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

app.get('/api/reviews/:artisanId', async (req: Request, res: Response) => {
  try {
    const artisanId = String(req.params.artisanId);
    const filterIds = artisanId === 'seller_artisan_01' ? [artisanId, 'artisan-1'] : [artisanId];
    const reviews = await prisma.review.findMany({
      where: { artisanId: { in: filterIds } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(reviews);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// ==========================================
// CUSTOM REQUESTS (CATEGORY + ADAPTIVE WAVES), QUOTES & ORDERS
// ==========================================

app.post('/api/custom-requests', async (req: Request, res: Response) => {
  try {
    const { requirement, category, budget, pincode, buyerLatitude, buyerLongitude } = req.body;
    if (!requirement || (!pincode && (buyerLatitude === undefined || buyerLongitude === undefined))) {
      return res.status(400).json({
        error: 'Requirement and either a delivery pincode or GPS location are required.',
      });
    }

    const lat = typeof buyerLatitude === 'number' && Number.isFinite(buyerLatitude) ? buyerLatitude : null;
    const lng = typeof buyerLongitude === 'number' && Number.isFinite(buyerLongitude) ? buyerLongitude : null;
    const cleanPincode = String(pincode || 'GPS').trim();
    const resolvedCategory = String(category || 'Handicrafts').trim();

    const newRequest = await prisma.customRequest.create({
      data: {
        requirement: String(requirement).trim(),
        category: resolvedCategory,
        budget: budget ? String(budget) : null,
        pincode: cleanPincode,
        buyerLatitude: lat,
        buyerLongitude: lng,
        status: 'OPEN_FOR_QUOTES',
        currentWave: 1,
      },
    });

    const dispatchSummary = await createAdaptiveDispatchesForRequest({
      id: newRequest.id,
      requirement: newRequest.requirement,
      category: resolvedCategory,
      pincode: newRequest.pincode,
      buyerLatitude: lat,
      buyerLongitude: lng,
    });

    const enrichedRequest = await prisma.customRequest.findUnique({
      where: { id: newRequest.id },
      include: { quotes: true, dispatches: { orderBy: { rank: 'asc' } } },
    });

    const message =
      dispatchSummary.publishedCount > 0
        ? `Broadcasted "${resolvedCategory}" request to ${dispatchSummary.publishedCount} matched studio(s) in Wave ${dispatchSummary.activeWave}.`
        : `Request saved—no studios currently list "${resolvedCategory}" crafts yet.`;

    res.status(201).json({
      message,
      dispatchSummary,
      request: enrichedRequest,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create request.' });
  }
});

app.get('/api/custom-requests', async (req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const sellerId = req.query.sellerId ? String(req.query.sellerId) : undefined;

    const requests = await prisma.customRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        quotes: true,
        dispatches: { orderBy: { rank: 'asc' } },
        views: true,
      },
    });

    if (sellerId) {
      const visible = requests
        .map((r) => {
          const myDispatch = r.dispatches.find((d) => d.sellerId === sellerId) || null;
          const viewedSellerIds = r.views.map((v) => v.sellerId);
          // Legacy pre-Point-3 requests without dispatches stay visible
          if (r.dispatches.length === 0) {
            return { ...r, myDispatch: null, viewedCount: viewedSellerIds.length, viewedSellerIds };
          }
          if (!myDispatch || myDispatch.status === 'QUEUED') {
            return null;
          }
          return { ...r, myDispatch, viewedCount: viewedSellerIds.length, viewedSellerIds };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      visible.sort((a, b) => {
        const scoreA = a.myDispatch?.matchScore ?? -1;
        const scoreB = b.myDispatch?.matchScore ?? -1;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      return res.json(visible);
    }

    const enrichedForBuyer = requests.map((r) => {
      const publishedDispatches = r.dispatches.filter((d) => d.status !== 'QUEUED');
      const queuedDispatches = r.dispatches.filter((d) => d.status === 'QUEUED');
      const viewedSellerIds = r.views.map((v) => v.sellerId);
      return {
        ...r,
        viewedCount: viewedSellerIds.length,
        viewedSellerIds,
        dispatchSummary: {
          currentWave: r.currentWave,
          publishedCount: publishedDispatches.length,
          queuedCount: queuedDispatches.length,
          totalMatched: r.dispatches.length,
        },
      };
    });

    res.json(enrichedForBuyer);
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ error: 'Failed to fetch requests.' });
  }
});

app.post('/api/custom-requests/:id/expand-wave', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const result: any = await expandRequestToNextWave(id);
    if (result.error) {
      return res.status(result.statusCode || 400).json({ error: result.error });
    }
    res.json(result);
  } catch (error) {
    console.error('Error expanding wave:', error);
    res.status(500).json({ error: 'Failed to expand broadcast wave.' });
  }
});

// Log that an artisan studio viewed open custom request(s) (idempotent)
app.post('/api/custom-requests/mark-viewed', async (req: Request, res: Response) => {
  try {
    const { sellerId, requestIds } = req.body;
    const cleanSellerId = String(sellerId || '').trim();
    if (!cleanSellerId || !Array.isArray(requestIds) || requestIds.length === 0) {
      return res.status(400).json({ error: 'sellerId and requestIds[] are required.' });
    }

    const uniqueIds = Array.from(new Set(requestIds.map((id) => String(id).trim()).filter(Boolean)));
    const openReqs = await prisma.customRequest.findMany({
      where: { id: { in: uniqueIds }, status: 'OPEN_FOR_QUOTES' },
      select: { id: true },
    });

    await Promise.all(
      openReqs.map((r) =>
        prisma.customRequestView.upsert({
          where: { requestId_sellerId: { requestId: r.id, sellerId: cleanSellerId } },
          update: {},
          create: { requestId: r.id, sellerId: cleanSellerId },
        })
      )
    );

    res.json({ recorded: openReqs.length });
  } catch (error) {
    console.error('Error recording custom request views:', error);
    res.status(500).json({ error: 'Failed to record views.' });
  }
});

// Edit budget on an unbooked custom request & notify viewers if increased
app.patch('/api/custom-requests/:id/budget', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { budget, buyerId } = req.body;

    const newNumeric = Math.round(parsePriceToNumber(budget));
    if (!Number.isFinite(newNumeric) || newNumeric <= 0) {
      return res.status(400).json({ error: 'Please enter a valid budget amount greater than ₹0.' });
    }

    const existing = await prisma.customRequest.findUnique({
      where: { id },
      include: { views: true, quotes: true, orders: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Custom request not found.' });
    }
    if (buyerId && existing.buyerId !== String(buyerId)) {
      return res.status(403).json({ error: 'You can only edit your own custom requests.' });
    }
    if (existing.status !== 'OPEN_FOR_QUOTES' || existing.orders.length > 0) {
      return res.status(409).json({
        error: 'This custom request is already booked/locked and its budget can no longer be edited.',
      });
    }

    const oldNumeric = Math.round(parsePriceToNumber(existing.budget || '0'));
    if (existing.budget && oldNumeric === newNumeric) {
      return res.status(400).json({ error: 'New budget matches the current budget.' });
    }

    const isIncrease = newNumeric > oldNumeric;
    const MAX_BUDGET_BUMP_PINGS = 3;
    const canPingSellers = isIncrease && (existing.budgetBumpCount || 0) < MAX_BUDGET_BUMP_PINGS;

    // Atomic status check prevents race conditions if a quote is locked simultaneously
    const updateGuard = await prisma.customRequest.updateMany({
      where: { id, status: 'OPEN_FOR_QUOTES' },
      data: {
        initialBudget: existing.initialBudget ?? existing.budget ?? String(newNumeric),
        previousBudget: existing.budget ?? null,
        budget: String(newNumeric),
        budgetUpdatedAt: new Date(),
        ...(canPingSellers ? { budgetBumpCount: { increment: 1 } } : {}),
      },
    });

    if (updateGuard.count === 0) {
      return res.status(409).json({
        error: 'This custom request was just booked/locked and can no longer be edited.',
      });
    }

    let notifiedSellerCount = 0;
    let notificationCapReached = false;

    if (isIncrease) {
      if (canPingSellers) {
        // Notify studios who viewed (or already submitted an unbooked quote on) this request
        const targetSellerIds = Array.from(
          new Set([
            ...existing.views.map((v) => v.sellerId),
            ...existing.quotes.map((q) => q.sellerId),
          ])
        );

        const snippet =
          existing.requirement.length > 55
            ? `${existing.requirement.slice(0, 55)}…`
            : existing.requirement;

        const changeText =
          oldNumeric > 0
            ? `raised from ₹${oldNumeric.toLocaleString('en-IN')} → ₹${newNumeric.toLocaleString('en-IN')}`
            : `set to ₹${newNumeric.toLocaleString('en-IN')}`;

        await Promise.all(
          targetSellerIds.map((sId) =>
            createNotification({
              recipientId: sId,
              recipientRole: 'SELLER',
              type: 'QUOTE',
              title: 'Buyer Raised Custom Budget',
              message: `Budget ${changeText} on "${snippet}" that you viewed. Open Requests to submit a quote!`,
              referenceId: existing.id,
            })
          )
        );
        notifiedSellerCount = targetSellerIds.length;
      } else {
        notificationCapReached = true;
      }
    }

    const updated = await prisma.customRequest.findUnique({
      where: { id },
      include: { quotes: true, dispatches: true, views: true },
    });

    res.json({
      request: updated,
      direction: isIncrease ? 'INCREASED' : 'LOWERED',
      notifiedSellerCount,
      notificationCapReached,
      remainingBumpPings: Math.max(0, MAX_BUDGET_BUMP_PINGS - (updated?.budgetBumpCount || 0)),
    });
  } catch (error) {
    console.error('Error updating custom request budget:', error);
    res.status(500).json({ error: 'Failed to update custom request budget.' });
  }
});

app.post('/api/quotes', async (req: Request, res: Response) => {
  try {
    const { requestId, sellerId, sellerName, price, deliveryDays, notes } = req.body;
    const resolvedSellerId = sellerId || 'seller_artisan_01';
    const profile = await getOrCreateArtisanProfile(resolvedSellerId);

    const quote = await prisma.quote.create({
      data: {
        requestId,
        sellerId: resolvedSellerId,
        sellerName: sellerName || profile.studioName || 'Jaipur Heritage Studio',
        price: Number(price),
        deliveryDays: Number(deliveryDays),
        notes: notes || '',
      },
    });

    await prisma.requestDispatch.updateMany({
      where: { requestId, sellerId: resolvedSellerId },
      data: { status: 'QUOTED' },
    });

    const targetRequest = await prisma.customRequest.findUnique({ where: { id: requestId } });
    await createNotification({
      recipientId: targetRequest?.buyerId || 'buyer_test_01',
      recipientRole: 'BUYER',
      type: 'QUOTE',
      title: 'New Artisan Quote Received',
      message: `${quote.sellerName} quoted ₹${quote.price} (${quote.deliveryDays} days delivery).`,
      referenceId: requestId,
    });

    res.status(201).json({ message: 'Quote submitted successfully', quote });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to save quote.' });
  }
});

app.get('/api/custom-requests/:id/quotes', async (req: Request, res: Response) => {
  try {
    const [quotes, ratingMap] = await Promise.all([
      prisma.quote.findMany({
        where: { requestId: String(req.params.id) },
        orderBy: { createdAt: 'desc' },
      }),
      getSellerRatingMap(),
    ]);

    const enriched = quotes.map((q) => {
      const stats = ratingMap.get(q.sellerId) || {
        averageRating: 0,
        reviewCount: 0,
        positiveReviews: 0,
      };
      return {
        ...q,
        sellerAverageRating: stats.averageRating,
        sellerReviewCount: stats.reviewCount,
        sellerPositiveReviews: stats.positiveReviews,
      };
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch quotes.' });
  }
});

// =========================================================================
// COUPON ENGINE (PLATFORM-FUNDED, SELLER-FUNDED & CO-FUNDED OPT-IN)
// =========================================================================

function parseOptedInSellers(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function serializeCoupon(coupon: any) {
  return {
    ...coupon,
    optedInSellerList: parseOptedInSellers(coupon.optedInSellerIds),
    isLockedForEdit: (coupon.usedCount || 0) > 0,
  };
}

let couponsSeeded = false;
async function ensureSeedCoupons() {
  if (couponsSeeded) return;
  const count = await prisma.coupon.count();
  if (count === 0) {
    const nextMonth = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);
    await prisma.coupon.createMany({
      data: [
        {
          code: 'WELCOME150',
          title: 'First-Order Welcome Offer',
          description: 'Flat ₹150 off on your first handcrafted order (100% platform-funded — artisan keeps full payout).',
          fundedBy: 'PLATFORM',
          platformSharePercent: 100,
          discountType: 'FLAT',
          discountValue: 150,
          minOrderValue: 800,
          applicableOrderTypes: 'BOTH',
          allowOnClearance: false,
          firstOrderOnly: true,
          visibility: 'PUBLIC',
          usageLimit: 100,
          perBuyerLimit: 1,
          maxTotalSpend: 15000,
          expiresAt: nextMonth,
          createdByRole: 'ADMIN',
        },
        {
          code: 'FESTIVE20',
          title: 'Festive Craft Utsav (50/50 Co-Funded)',
          description: '20% off up to ₹400 at participating studios. Platform & Studio split the discount 50/50.',
          fundedBy: 'CO_FUNDED',
          platformSharePercent: 50,
          optedInSellerIds: JSON.stringify(['seller_artisan_01', 'seller_artisan_02']),
          discountType: 'PERCENTAGE',
          discountValue: 20,
          maxDiscount: 400,
          minOrderValue: 1000,
          applicableOrderTypes: 'BOTH',
          allowOnClearance: false,
          firstOrderOnly: false,
          visibility: 'PUBLIC',
          usageLimit: 200,
          perBuyerLimit: 2,
          maxTotalSpend: 25000,
          expiresAt: nextMonth,
          createdByRole: 'ADMIN',
        },
        {
          code: 'JAIPUR10',
          title: 'Jaipur Studio Appreciation',
          description: '10% off up to ₹300 on catalog crafts from Jaipur Heritage Studio.',
          fundedBy: 'SELLER',
          platformSharePercent: 0,
          sellerId: 'seller_artisan_01',
          sellerName: 'Jaipur Heritage Studio',
          discountType: 'PERCENTAGE',
          discountValue: 10,
          maxDiscount: 300,
          minOrderValue: 500,
          applicableOrderTypes: 'CATALOG_ONLY',
          allowOnClearance: false,
          firstOrderOnly: false,
          visibility: 'PUBLIC',
          usageLimit: 50,
          perBuyerLimit: 2,
          expiresAt: nextMonth,
          createdByRole: 'SELLER',
        },
      ],
    });
  }
  couponsSeeded = true;
}

async function evaluateCouponForOrder(
  db: any,
  params: {
    code: string;
    buyerId: string;
    sellerId: string;
    orderType: 'CATALOG' | 'CUSTOM';
    subtotal: number;
    isClearance?: boolean;
  }
) {
  const normalizedCode = String(params.code || '').trim().toUpperCase();
  if (!normalizedCode) {
    return { valid: false, statusCode: 400, error: 'Please enter a coupon code.' };
  }

  const coupon = await db.coupon.findUnique({ where: { code: normalizedCode } });
  if (!coupon || coupon.isArchived) {
    return { valid: false, statusCode: 404, error: `Coupon "${normalizedCode}" not found.` };
  }
  if (coupon.approvalStatus && coupon.approvalStatus !== 'APPROVED') {
    return {
      valid: false,
      statusCode: 400,
      error:
        coupon.approvalStatus === 'PENDING_APPROVAL'
          ? `Coupon "${normalizedCode}" is awaiting platform approval.`
          : `Coupon "${normalizedCode}" is not approved.`,
    };
  }
  if (!coupon.isActive) {
    return { valid: false, statusCode: 400, error: `Coupon "${normalizedCode}" is currently paused.` };
  }

  const now = new Date();
  if (coupon.startsAt && now < new Date(coupon.startsAt)) {
    return { valid: false, statusCode: 400, error: `Coupon "${normalizedCode}" is not active yet.` };
  }
  if (coupon.expiresAt && now > new Date(coupon.expiresAt)) {
    return { valid: false, statusCode: 400, error: `Coupon "${normalizedCode}" has expired.` };
  }

  if (coupon.applicableOrderTypes === 'CATALOG_ONLY' && params.orderType !== 'CATALOG') {
    return { valid: false, statusCode: 400, error: `${normalizedCode} is valid on Direct Catalog orders only.` };
  }
  if (coupon.applicableOrderTypes === 'CUSTOM_ONLY' && params.orderType !== 'CUSTOM') {
    return { valid: false, statusCode: 400, error: `${normalizedCode} is valid on Custom Quote orders only.` };
  }

  if (params.isClearance && !coupon.allowOnClearance) {
    return {
      valid: false,
      statusCode: 400,
      error: `${normalizedCode} cannot be stacked on Clearance / Deals items.`,
    };
  }

  if (coupon.fundedBy === 'SELLER') {
    if (coupon.sellerId && coupon.sellerId !== params.sellerId) {
      return {
        valid: false,
        statusCode: 400,
        error: `${normalizedCode} is valid only at ${coupon.sellerName || 'its issuing studio'}.`,
      };
    }
  } else if (coupon.fundedBy === 'CO_FUNDED') {
    const optedIn = parseOptedInSellers(coupon.optedInSellerIds);
    if (!optedIn.includes(params.sellerId)) {
      return {
        valid: false,
        statusCode: 400,
        error: `This studio has not opted into the ${normalizedCode} co-funded campaign.`,
      };
    }
  }

  const subtotal = Math.max(0, Number(params.subtotal) || 0);
  if (coupon.minOrderValue > 0 && subtotal < coupon.minOrderValue) {
    const shortfall = Math.ceil(coupon.minOrderValue - subtotal);
    return {
      valid: false,
      statusCode: 400,
      error: `Add ₹${shortfall.toLocaleString('en-IN')} more to unlock ${normalizedCode} (min order ₹${coupon.minOrderValue.toLocaleString('en-IN')}).`,
    };
  }

  if (coupon.firstOrderOnly) {
    const priorOrders = await db.order.count({
      where: {
        buyerId: params.buyerId,
        orderStatus: { not: 'CANCELLED' },
        paymentStatus: { not: 'REFUNDED' },
      },
    });
    if (priorOrders > 0) {
      return {
        valid: false,
        statusCode: 400,
        error: `${normalizedCode} is valid for first-time buyers only.`,
      };
    }
  }

  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    return {
      valid: false,
      statusCode: 409,
      error: `${normalizedCode} has reached its maximum redemption limit.`,
    };
  }

  if (coupon.perBuyerLimit > 0) {
    const buyerUses = await db.couponRedemption.count({
      where: {
        couponId: coupon.id,
        buyerId: params.buyerId,
        status: { not: 'RELEASED' },
      },
    });
    if (buyerUses >= coupon.perBuyerLimit) {
      return {
        valid: false,
        statusCode: 409,
        error: `You have already used ${normalizedCode} the maximum allowed (${coupon.perBuyerLimit}×).`,
      };
    }
  }

  let rawDiscount = 0;
  if (coupon.discountType === 'FLAT') {
    rawDiscount = Math.round(coupon.discountValue);
  } else {
    rawDiscount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount != null && coupon.maxDiscount > 0) {
      rawDiscount = Math.min(rawDiscount, Math.round(coupon.maxDiscount));
    }
  }

  const discountAmount = Math.min(rawDiscount, Math.max(0, subtotal - 1));
  if (discountAmount <= 0) {
    return { valid: false, statusCode: 400, error: 'Order value is too low to apply this coupon.' };
  }

  let platformSubsidyAmount = 0;
  let sellerDiscountAmount = 0;

  if (coupon.fundedBy === 'PLATFORM') {
    platformSubsidyAmount = discountAmount;
    sellerDiscountAmount = 0;
  } else if (coupon.fundedBy === 'CO_FUNDED') {
    const share = Math.min(99, Math.max(1, Number(coupon.platformSharePercent) || 50));
    // Platform absorbs rounding remainder so artisan is never shorted by ₹1
    platformSubsidyAmount = Math.min(discountAmount, Math.ceil((discountAmount * share) / 100));
    sellerDiscountAmount = Math.max(0, discountAmount - platformSubsidyAmount);
  } else {
    platformSubsidyAmount = 0;
    sellerDiscountAmount = discountAmount;
  }

  if (coupon.maxTotalSpend != null && coupon.maxTotalSpend > 0) {
    const projectedSpend =
      coupon.fundedBy === 'SELLER'
        ? (coupon.totalDiscountSpent || 0) + discountAmount
        : (coupon.totalPlatformSubsidy || 0) + platformSubsidyAmount;
    if (projectedSpend > coupon.maxTotalSpend) {
      return {
        valid: false,
        statusCode: 409,
        error: `${normalizedCode} promotional budget has been fully utilized.`,
      };
    }
  }

  return {
    valid: true,
    coupon: serializeCoupon(coupon),
    subtotalAmount: subtotal,
    discountAmount,
    platformSubsidyAmount,
    sellerDiscountAmount,
    buyerPayableAmount: Math.max(1, subtotal - discountAmount),
    artisanPayoutAmount: Math.max(0, subtotal - sellerDiscountAmount),
  };
}

async function commitCouponRedemption(
  tx: any,
  params: {
    coupon: any;
    orderId: string;
    buyerId: string;
    sellerId: string;
    subtotal: number;
    discountAmount: number;
    platformSubsidyAmount: number;
    sellerDiscountAmount: number;
  }
) {
  const guardWhere: any = {
    id: params.coupon.id,
    isActive: true,
    isArchived: false,
  };
  if (params.coupon.usageLimit != null) {
    guardWhere.usedCount = { lt: params.coupon.usageLimit };
  }

  const updated = await tx.coupon.updateMany({
    where: guardWhere,
    data: {
      usedCount: { increment: 1 },
      totalDiscountSpent: { increment: params.discountAmount },
      totalPlatformSubsidy: { increment: params.platformSubsidyAmount },
    },
  });

  if (updated.count === 0) {
    const err: any = new Error(`Coupon ${params.coupon.code} is no longer available or hit its limit.`);
    err.statusCode = 409;
    throw err;
  }

  await tx.couponRedemption.create({
    data: {
      couponId: params.coupon.id,
      orderId: params.orderId,
      buyerId: params.buyerId,
      sellerId: params.sellerId,
      orderSubtotal: params.subtotal,
      discountAmount: params.discountAmount,
      platformSubsidyAmount: params.platformSubsidyAmount,
      sellerDiscountAmount: params.sellerDiscountAmount,
      status: 'APPLIED',
    },
  });
}

// List coupons (for Admin overview or Seller portal)
app.get('/api/coupons', async (req: Request, res: Response) => {
  try {
    await ensureSeedCoupons();
    const { sellerId, fundedBy, includeArchived } = req.query;

    const where: any = {};
    if (includeArchived !== 'true') {
      where.isArchived = false;
    }
    if (fundedBy && typeof fundedBy === 'string') {
      where.fundedBy = fundedBy;
    }

    const allCoupons = await prisma.coupon.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const formatted = allCoupons.map(serializeCoupon);

    if (sellerId && typeof sellerId === 'string') {
      // Return studio's own SELLER coupons, own CO_FUNDED pitches & approved Admin open campaigns
      const sellerScoped = formatted.filter(
        (c) =>
          (c.fundedBy === 'SELLER' && c.sellerId === sellerId) ||
          (c.fundedBy === 'CO_FUNDED' && c.createdByRole === 'SELLER' && c.sellerId === sellerId) ||
          (c.fundedBy === 'CO_FUNDED' &&
            c.createdByRole === 'ADMIN' &&
            (c.approvalStatus || 'APPROVED') === 'APPROVED')
      );
      return res.json(sellerScoped);
    }

    res.json(formatted);
  } catch (error) {
    console.error('Error listing coupons:', error);
    res.status(500).json({ error: 'Failed to load coupons.' });
  }
});

// Buyer checkout: list PUBLIC active coupons evaluated for current item/quote
app.get('/api/coupons/eligible', async (req: Request, res: Response) => {
  try {
    await ensureSeedCoupons();
    const buyerId = String(req.query.buyerId || 'buyer_test_01');
    const sellerId = String(req.query.sellerId || 'seller_artisan_01');
    const orderType = req.query.orderType === 'CUSTOM' ? 'CUSTOM' : 'CATALOG';
    const subtotal = Math.max(0, Number(req.query.subtotal) || 0);
    const isClearance = req.query.isClearance === 'true';

    const publicCoupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        isArchived: false,
        approvalStatus: 'APPROVED',
        visibility: 'PUBLIC',
      },
      orderBy: { createdAt: 'desc' },
    });

    const evaluated = await Promise.all(
      publicCoupons
        .filter((c) => {
          // Only show coupons relevant to this studio (hide other studios' private/seller codes)
          if (c.fundedBy === 'SELLER' && c.sellerId !== sellerId) return false;
          if (c.fundedBy === 'CO_FUNDED' && !parseOptedInSellers(c.optedInSellerIds).includes(sellerId)) {
            return false;
          }
          if (c.applicableOrderTypes === 'CATALOG_ONLY' && orderType !== 'CATALOG') return false;
          if (c.applicableOrderTypes === 'CUSTOM_ONLY' && orderType !== 'CUSTOM') return false;
          return true;
        })
        .map(async (c) => {
          const check = await evaluateCouponForOrder(prisma, {
            code: c.code,
            buyerId,
            sellerId,
            orderType,
            subtotal,
            isClearance,
          });
          return {
            ...serializeCoupon(c),
            eligible: check.valid,
            ineligibleReason: check.valid ? null : check.error,
            previewDiscount: check.valid ? check.discountAmount : 0,
            previewPayable: check.valid ? check.buyerPayableAmount : subtotal,
            previewPlatformSubsidy: check.valid ? check.platformSubsidyAmount : 0,
            previewSellerDiscount: check.valid ? check.sellerDiscountAmount : 0,
          };
        })
    );

    // Sort eligible & highest-savings coupons first
    evaluated.sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return b.previewDiscount - a.previewDiscount;
    });

    res.json(evaluated);
  } catch (error) {
    console.error('Error loading eligible coupons:', error);
    res.status(500).json({ error: 'Failed to load eligible coupons.' });
  }
});

// Validate a manual or selected coupon code before checkout
app.post('/api/coupons/validate', async (req: Request, res: Response) => {
  try {
    await ensureSeedCoupons();
    const { code, buyerId, sellerId, orderType, subtotal, isClearance } = req.body;
    const result = await evaluateCouponForOrder(prisma, {
      code: String(code || ''),
      buyerId: String(buyerId || 'buyer_test_01'),
      sellerId: String(sellerId || 'seller_artisan_01'),
      orderType: orderType === 'CUSTOM' ? 'CUSTOM' : 'CATALOG',
      subtotal: Number(subtotal) || 0,
      isClearance: Boolean(isClearance),
    });

    if (!result.valid) {
      return res.status(result.statusCode || 400).json({ valid: false, error: result.error });
    }

    res.json(result);
  } catch (error) {
    console.error('Error validating coupon:', error);
    res.status(500).json({ valid: false, error: 'Failed to validate coupon.' });
  }
});

// Create a coupon (Admin: PLATFORM or CO_FUNDED; Seller: SELLER)
app.post('/api/coupons', async (req: Request, res: Response) => {
  try {
    await ensureSeedCoupons();
    const {
      code,
      title,
      description,
      fundedBy,
      platformSharePercent,
      sellerId,
      sellerName,
      optedInSellerIds,
      discountType,
      discountValue,
      maxDiscount,
      minOrderValue,
      applicableOrderTypes,
      allowOnClearance,
      firstOrderOnly,
      visibility,
      usageLimit,
      perBuyerLimit,
      maxTotalSpend,
      startsAt,
      expiresAt,
      createdByRole,
      proposalNotes,
    } = req.body;

    const normalizedCode = String(code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (normalizedCode.length < 3) {
      return res.status(400).json({ error: 'Coupon code must be at least 3 alphanumeric characters.' });
    }

    const resolvedFundedBy =
      fundedBy === 'PLATFORM' || fundedBy === 'CO_FUNDED' ? fundedBy : 'SELLER';
    const resolvedRole = createdByRole === 'ADMIN' ? 'ADMIN' : 'SELLER';

    if (resolvedRole !== 'ADMIN' && resolvedFundedBy === 'PLATFORM') {
      return res.status(403).json({ error: 'Only Admin can create 100% Platform-Funded coupons.' });
    }

    const isSellerCoFundedPitch = resolvedRole === 'SELLER' && resolvedFundedBy === 'CO_FUNDED';

    const numericValue = Number(discountValue);
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      return res.status(400).json({ error: 'Discount value must be greater than 0.' });
    }

    const resolvedDiscountType = discountType === 'FLAT' ? 'FLAT' : 'PERCENTAGE';
    if (resolvedDiscountType === 'PERCENTAGE' && numericValue > 90) {
      return res.status(400).json({ error: 'Percentage discount cannot exceed 90%.' });
    }

    const resolvedShare =
      resolvedFundedBy === 'PLATFORM'
        ? 100
        : resolvedFundedBy === 'SELLER'
        ? 0
        : Math.min(99, Math.max(1, Math.round(Number(platformSharePercent) || 50)));

    let resolvedSellerId: string | null = null;
    let resolvedSellerName: string | null = null;
    if (resolvedFundedBy === 'SELLER' || isSellerCoFundedPitch) {
      resolvedSellerId = String(sellerId || 'seller_artisan_01');
      const profile = await getOrCreateArtisanProfile(resolvedSellerId);
      resolvedSellerName = sellerName ? String(sellerName).trim() : profile.studioName;
    }

    const existing = await prisma.coupon.findUnique({ where: { code: normalizedCode } });
    if (existing) {
      return res.status(409).json({ error: `Coupon code "${normalizedCode}" already exists.` });
    }

    // Strict consent guard: Admin-created CO_FUNDED campaigns ALWAYS start with 0 studios enrolled.
    // Seller-pitched CO_FUNDED coupons auto-enroll only the pitching studio and await Admin approval.
    const resolvedOptedIn =
      isSellerCoFundedPitch && resolvedSellerId ? JSON.stringify([resolvedSellerId]) : '[]';

    const created = await prisma.coupon.create({
      data: {
        code: normalizedCode,
        title: String(title || `${normalizedCode} Offer`).trim(),
        description: description ? String(description).trim() : null,
        fundedBy: resolvedFundedBy,
        platformSharePercent: resolvedShare,
        sellerId: resolvedSellerId,
        sellerName: resolvedSellerName,
        optedInSellerIds: resolvedOptedIn,
        discountType: resolvedDiscountType,
        discountValue: numericValue,
        maxDiscount:
          resolvedDiscountType === 'PERCENTAGE' && maxDiscount != null && Number(maxDiscount) > 0
            ? Number(maxDiscount)
            : null,
        minOrderValue: Math.max(0, Number(minOrderValue) || 0),
        applicableOrderTypes:
          applicableOrderTypes === 'BOTH' || applicableOrderTypes === 'CUSTOM_ONLY'
            ? applicableOrderTypes
            : 'CATALOG_ONLY',
        allowOnClearance: Boolean(allowOnClearance),
        firstOrderOnly: Boolean(firstOrderOnly),
        visibility: visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
        usageLimit:
          usageLimit != null && Number(usageLimit) > 0 ? Math.floor(Number(usageLimit)) : null,
        perBuyerLimit: Math.max(1, Math.floor(Number(perBuyerLimit) || 1)),
        maxTotalSpend:
          !isSellerCoFundedPitch && maxTotalSpend != null && Number(maxTotalSpend) > 0
            ? Number(maxTotalSpend)
            : null,
        startsAt: startsAt ? new Date(startsAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: !isSellerCoFundedPitch,
        approvalStatus: isSellerCoFundedPitch ? 'PENDING_APPROVAL' : 'APPROVED',
        proposalNotes: proposalNotes ? String(proposalNotes).trim() : null,
        createdByRole: resolvedRole,
      },
    });

    if (isSellerCoFundedPitch) {
      await createNotification({
        recipientId: 'admin_master_01',
        recipientRole: 'ADMIN',
        type: 'MODERATION',
        title: 'New Seller Co-Funded Coupon Pitch',
        message: `${resolvedSellerName} pitched ${created.code} (${resolvedShare}% Platform / ${100 - resolvedShare}% Studio). Review & set a platform budget cap in Admin → Coupons.`,
        referenceId: created.id,
      });
    }

    res.status(201).json(serializeCoupon(created));
  } catch (error) {
    console.error('Error creating coupon:', error);
    res.status(500).json({ error: 'Failed to create coupon.' });
  }
});

// Update coupon (enforces post-redemption financial immutability)
app.patch('/api/coupons/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Coupon not found.' });
    }

    const {
      isActive,
      expiresAt,
      usageLimit,
      maxTotalSpend,
      title,
      description,
      discountValue,
      discountType,
      maxDiscount,
      minOrderValue,
      allowOnClearance,
      firstOrderOnly,
      visibility,
      platformSharePercent,
      actorRole,
      sellerId,
    } = req.body;

    if (actorRole !== 'ADMIN' && existing.fundedBy === 'SELLER' && sellerId && existing.sellerId !== sellerId) {
      return res.status(403).json({ error: 'You can only manage your own studio coupons.' });
    }
    if (actorRole !== 'ADMIN' && existing.fundedBy !== 'SELLER') {
      return res.status(403).json({ error: 'Only Admin can modify Platform or Co-Funded campaigns.' });
    }

    if (isActive === true && existing.approvalStatus && existing.approvalStatus !== 'APPROVED') {
      return res.status(409).json({
        error: 'Co-funded seller pitches must be approved by Admin before they can be activated.',
      });
    }

    const hasRedemptions = (existing.usedCount || 0) > 0;
    if (hasRedemptions) {
      const financialChangeRequested =
        (discountValue !== undefined && Number(discountValue) !== existing.discountValue) ||
        (discountType !== undefined && discountType !== existing.discountType) ||
        (maxDiscount !== undefined && Number(maxDiscount || 0) !== Number(existing.maxDiscount || 0)) ||
        (minOrderValue !== undefined && Number(minOrderValue) !== existing.minOrderValue) ||
        (allowOnClearance !== undefined && Boolean(allowOnClearance) !== existing.allowOnClearance) ||
        (firstOrderOnly !== undefined && Boolean(firstOrderOnly) !== existing.firstOrderOnly) ||
        (platformSharePercent !== undefined &&
          Number(platformSharePercent) !== existing.platformSharePercent);

      if (financialChangeRequested) {
        return res.status(409).json({
          error:
            'Financial terms are locked after the first redemption. You can only pause/resume, extend expiry, or increase usage/budget limits.',
        });
      }

      if (usageLimit !== undefined && usageLimit !== null && Number(usageLimit) < existing.usedCount) {
        return res.status(400).json({
          error: `Usage limit cannot be lower than current redemptions (${existing.usedCount}).`,
        });
      }
    }

    const updated = await prisma.coupon.update({
      where: { id },
      data: {
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(expiresAt !== undefined ? { expiresAt: expiresAt ? new Date(expiresAt) : null } : {}),
        ...(usageLimit !== undefined
          ? { usageLimit: usageLimit ? Math.floor(Number(usageLimit)) : null }
          : {}),
        ...(maxTotalSpend !== undefined
          ? { maxTotalSpend: maxTotalSpend ? Number(maxTotalSpend) : null }
          : {}),
        ...(title !== undefined ? { title: String(title).trim() } : {}),
        ...(description !== undefined ? { description: description ? String(description).trim() : null } : {}),
        ...(visibility !== undefined ? { visibility: visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC' } : {}),
        ...(!hasRedemptions && discountValue !== undefined ? { discountValue: Number(discountValue) } : {}),
        ...(!hasRedemptions && discountType !== undefined ? { discountType } : {}),
        ...(!hasRedemptions && maxDiscount !== undefined
          ? { maxDiscount: maxDiscount ? Number(maxDiscount) : null }
          : {}),
        ...(!hasRedemptions && minOrderValue !== undefined
          ? { minOrderValue: Math.max(0, Number(minOrderValue) || 0) }
          : {}),
        ...(!hasRedemptions && allowOnClearance !== undefined
          ? { allowOnClearance: Boolean(allowOnClearance) }
          : {}),
        ...(!hasRedemptions && firstOrderOnly !== undefined
          ? { firstOrderOnly: Boolean(firstOrderOnly) }
          : {}),
      },
    });

    res.json(serializeCoupon(updated));
  } catch (error) {
    console.error('Error updating coupon:', error);
    res.status(500).json({ error: 'Failed to update coupon.' });
  }
});

// Seller Opt-In / Opt-Out for CO_FUNDED campaigns (Strictly Seller-Only)
app.post('/api/coupons/:id/opt-in', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { sellerId, optIn, actorRole } = req.body;
    if (actorRole === 'ADMIN') {
      return res.status(403).json({
        error: 'Only the artisan studio can opt in or opt out of a co-funded campaign. Admin cannot force-enroll studios.',
      });
    }
    if (!sellerId) {
      return res.status(400).json({ error: 'sellerId is required.' });
    }

    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing || existing.isArchived) {
      return res.status(404).json({ error: 'Campaign coupon not found.' });
    }
    if (existing.fundedBy !== 'CO_FUNDED') {
      return res.status(400).json({ error: 'Only Co-Funded campaigns require studio opt-in.' });
    }
    if (existing.approvalStatus && existing.approvalStatus !== 'APPROVED') {
      return res.status(409).json({ error: 'Campaign is not approved yet.' });
    }
    if (existing.createdByRole === 'SELLER' && existing.sellerId !== String(sellerId)) {
      return res.status(403).json({ error: 'This co-funded pitch is scoped to the requesting studio only.' });
    }

    const currentList = parseOptedInSellers(existing.optedInSellerIds);
    const sellerStr = String(sellerId);
    const nextSet = new Set(currentList);
    if (optIn === false) {
      nextSet.delete(sellerStr);
    } else {
      nextSet.add(sellerStr);
    }

    const updated = await prisma.coupon.update({
      where: { id },
      data: { optedInSellerIds: JSON.stringify(Array.from(nextSet)) },
    });

    res.json(serializeCoupon(updated));
  } catch (error) {
    console.error('Error updating co-funded opt-in:', error);
    res.status(500).json({ error: 'Failed to update campaign participation.' });
  }
});

// Admin Review of Seller-Pitched CO_FUNDED Coupon (sets maxTotalSpend cap; keeps seller's split % untouched)
app.post('/api/coupons/:id/review', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { decision, maxTotalSpend, adminReviewNotes, actorRole } = req.body;

    if (actorRole !== 'ADMIN') {
      return res.status(403).json({ error: 'Only Platform Admin can approve or reject co-funded pitches.' });
    }

    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing || existing.isArchived) {
      return res.status(404).json({ error: 'Coupon pitch not found.' });
    }
    if (existing.approvalStatus !== 'PENDING_APPROVAL') {
      return res.status(409).json({ error: 'This coupon pitch has already been reviewed.' });
    }

    const cleanNotes = adminReviewNotes ? String(adminReviewNotes).trim() : null;

    if (decision === 'APPROVE') {
      const parsedCap =
        maxTotalSpend !== undefined && maxTotalSpend !== null && String(maxTotalSpend).trim() !== ''
          ? Number(maxTotalSpend)
          : null;
      if (parsedCap !== null && (!Number.isFinite(parsedCap) || parsedCap <= 0)) {
        return res.status(400).json({ error: 'Platform budget cap must be a valid amount greater than ₹0.' });
      }

      // Split % and discount terms remain strictly untouched as pitched by the artisan
      const approved = await prisma.coupon.update({
        where: { id },
        data: {
          approvalStatus: 'APPROVED',
          isActive: true,
          maxTotalSpend: parsedCap,
          adminReviewNotes: cleanNotes,
        },
      });

      if (existing.sellerId) {
        await createNotification({
          recipientId: existing.sellerId,
          recipientRole: 'SELLER',
          type: 'MODERATION',
          title: 'Co-Funded Coupon Approved & Live!',
          message: `Admin approved ${approved.code} at your proposed ${approved.platformSharePercent}%/${100 - approved.platformSharePercent}% split${parsedCap ? ` with a ₹${parsedCap.toLocaleString('en-IN')} platform budget cap` : ''}.`,
          referenceId: approved.id,
        });
      }

      return res.json(serializeCoupon(approved));
    }

    if (decision === 'REJECT') {
      const rejected = await prisma.coupon.update({
        where: { id },
        data: {
          approvalStatus: 'REJECTED',
          isActive: false,
          adminReviewNotes: cleanNotes || 'Declined by Platform Admin.',
        },
      });

      if (existing.sellerId) {
        await createNotification({
          recipientId: existing.sellerId,
          recipientRole: 'SELLER',
          type: 'MODERATION',
          title: 'Co-Funded Coupon Pitch Declined',
          message: `Admin declined ${rejected.code}. Note: ${rejected.adminReviewNotes}`,
          referenceId: rejected.id,
        });
      }

      return res.json(serializeCoupon(rejected));
    }

    res.status(400).json({ error: 'Decision must be APPROVE or REJECT.' });
  } catch (error) {
    console.error('Error reviewing coupon pitch:', error);
    res.status(500).json({ error: 'Failed to review coupon pitch.' });
  }
});

// Delete (if unused) or Soft-Archive (if already redeemed)
app.delete('/api/coupons/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Coupon not found.' });
    }

    if ((existing.usedCount || 0) > 0) {
      const archived = await prisma.coupon.update({
        where: { id },
        data: { isActive: false, isArchived: true },
      });
      return res.json({
        archived: true,
        message: 'Coupon archived to preserve order ledger & audit history.',
        coupon: serializeCoupon(archived),
      });
    }

    await prisma.coupon.delete({ where: { id } });
    res.json({ deleted: true, message: 'Unused coupon deleted.' });
  } catch (error) {
    console.error('Error deleting coupon:', error);
    res.status(500).json({ error: 'Failed to delete coupon.' });
  }
});

app.post('/api/orders/accept-quote', async (req: Request, res: Response) => {
  try {
    const { requestId, quoteId, couponCode } = req.body;

    const targetRequest = await prisma.customRequest.findUnique({ where: { id: requestId } });
    const targetQuote = await prisma.quote.findUnique({ where: { id: quoteId } });

    if (!targetRequest || !targetQuote) {
      return res.status(404).json({ error: 'Request or quote record not found.' });
    }

    const { order, appliedPromo } = await prisma.$transaction(async (tx) => {
      const subtotalAmount = Number(targetQuote.price) || 0;
      let promoEval: any = null;

      if (couponCode && String(couponCode).trim()) {
        promoEval = await evaluateCouponForOrder(tx, {
          code: String(couponCode),
          buyerId: targetRequest.buyerId,
          sellerId: targetQuote.sellerId,
          orderType: 'CUSTOM',
          subtotal: subtotalAmount,
          isClearance: false,
        });
        if (!promoEval.valid) {
          const promoErr: any = new Error(promoEval.error || 'Coupon cannot be applied to this quote.');
          promoErr.statusCode = promoEval.statusCode || 400;
          throw promoErr;
        }
      }

      const discountAmount = promoEval ? promoEval.discountAmount : 0;
      const platformSubsidyAmount = promoEval ? promoEval.platformSubsidyAmount : 0;
      const sellerDiscountAmount = promoEval ? promoEval.sellerDiscountAmount : 0;
      const buyerPayable = Math.max(1, subtotalAmount - discountAmount);
      const payoutAmount = Math.max(0, subtotalAmount - sellerDiscountAmount);

      await tx.customRequest.update({
        where: { id: requestId },
        data: { status: 'ACCEPTED', nextWaveAt: null },
      });

      const createdOrder = await tx.order.create({
        data: {
          orderType: 'CUSTOM',
          requestId: targetRequest.id,
          quoteId: targetQuote.id,
          deliveryPincode: targetRequest.pincode,
          buyerId: targetRequest.buyerId,
          sellerId: targetQuote.sellerId,
          sellerName: targetQuote.sellerName,
          subtotalAmount,
          discountAmount,
          couponCode: promoEval ? promoEval.coupon.code : null,
          couponFundedBy: promoEval ? promoEval.coupon.fundedBy : null,
          platformSubsidyAmount,
          sellerDiscountAmount,
          artisanPayoutAmount: payoutAmount,
          totalAmount: buyerPayable,
          orderStatus: 'CONFIRMED',
          productionStatus: 'CONFIRMED',
          paymentStatus: 'PAYMENT_HELD',
          shipmentStatus: 'NOT_DISPATCHED',
        },
      });

      if (promoEval) {
        await commitCouponRedemption(tx, {
          coupon: promoEval.coupon,
          orderId: createdOrder.id,
          buyerId: targetRequest.buyerId,
          sellerId: targetQuote.sellerId,
          subtotal: subtotalAmount,
          discountAmount,
          platformSubsidyAmount,
          sellerDiscountAmount,
        });
      }

      return { order: createdOrder, appliedPromo: promoEval };
    });

    const payoutAmount = order.artisanPayoutAmount ?? order.totalAmount;
    const promoSummary = appliedPromo
      ? ` (Coupon ${appliedPromo.coupon.code}: Buyer paid ₹${order.totalAmount}, Platform subsidy ₹${order.platformSubsidyAmount}, Your payout ₹${payoutAmount})`
      : '';

    await Promise.all([
      createNotification({
        recipientId: targetQuote.sellerId,
        recipientRole: 'SELLER',
        type: 'ORDER',
        title: 'Quote Accepted & Escrow Funded',
        message: `Order confirmed! Your secured payout is ₹${payoutAmount}${promoSummary}. Ready to craft & ship.`,
        referenceId: order.id,
      }),
      createNotification({
        recipientId: 'admin_master_01',
        recipientRole: 'ADMIN',
        type: 'ESCROW',
        title: 'New Escrow Hold Created',
        message: `₹${order.totalAmount} held in escrow for ${targetQuote.sellerName} (Order ${order.id.slice(0, 8)})${promoSummary}.`,
        referenceId: order.id,
      }),
    ]);

    res.status(201).json({ message: 'Quote accepted! Payment locked in escrow.', order });
  } catch (error: any) {
    if (error?.statusCode === 400 || error?.statusCode === 409) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error(error);
    res.status(500).json({ error: 'Failed to accept quote.' });
  }
});

app.post('/api/orders/direct', async (req: Request, res: Response) => {
  try {
    const {
      productId,
      productName,
      sellerId,
      sellerName,
      unitPrice,
      quantity,
      deliveryPincode,
      buyerId,
      couponCode,
    } = req.body;

    const qty = Math.max(1, Math.floor(Number(quantity) || 1));
    if (!productName || !deliveryPincode) {
      return res.status(400).json({
        error: 'Valid product name and delivery pincode are required.',
      });
    }

    const resolvedBuyerId = buyerId || 'buyer_test_01';
    let resolvedSellerId = sellerId || 'seller_artisan_01';
    let resolvedSellerName = sellerName || 'Jaipur Heritage Studio';
    let resolvedProductName = String(productName).trim();
    let parsedUnitPrice = parsePriceToNumber(unitPrice);
    let isClearanceItem = false;

    const { order, totalAmount, artisanPayoutAmount, appliedPromo } = await prisma.$transaction(
      async (tx) => {
        if (productId) {
          const catalogItem = await tx.product.findUnique({ where: { id: String(productId) } });
          if (catalogItem) {
            parsedUnitPrice = parsePriceToNumber(catalogItem.price);
            resolvedSellerId = catalogItem.sellerId || resolvedSellerId;
            resolvedSellerName = catalogItem.seller || resolvedSellerName;
            resolvedProductName = catalogItem.name || resolvedProductName;
            isClearanceItem =
              catalogItem.type === 'Deals/Clearance' || Boolean(catalogItem.deal);

            if (catalogItem.type !== 'Custom Order') {
              const stockUpdate = await tx.product.updateMany({
                where: { id: catalogItem.id, availableQuantity: { gte: qty } },
                data: { availableQuantity: { decrement: qty } },
              });
              if (stockUpdate.count === 0) {
                const fresh = await tx.product.findUnique({ where: { id: catalogItem.id } });
                const left = fresh?.availableQuantity ?? 0;
                const stockErr: any = new Error(
                  left <= 0
                    ? 'Sorry, this handcrafted piece is currently out of stock.'
                    : `Only ${left} unit(s) remaining in stock. Please reduce your quantity.`
                );
                stockErr.statusCode = 409;
                throw stockErr;
              }
            }
          }
        }

        if (parsedUnitPrice <= 0) {
          const priceErr: any = new Error('Valid numeric product price is required.');
          priceErr.statusCode = 400;
          throw priceErr;
        }

        const subtotalAmount = parsedUnitPrice * qty;
        let promoEval: any = null;

        if (couponCode && String(couponCode).trim()) {
          promoEval = await evaluateCouponForOrder(tx, {
            code: String(couponCode),
            buyerId: resolvedBuyerId,
            sellerId: resolvedSellerId,
            orderType: 'CATALOG',
            subtotal: subtotalAmount,
            isClearance: isClearanceItem,
          });
          if (!promoEval.valid) {
            const promoErr: any = new Error(promoEval.error || 'Coupon cannot be applied.');
            promoErr.statusCode = promoEval.statusCode || 400;
            throw promoErr;
          }
        }

        const discountAmount = promoEval ? promoEval.discountAmount : 0;
        const platformSubsidyAmount = promoEval ? promoEval.platformSubsidyAmount : 0;
        const sellerDiscountAmount = promoEval ? promoEval.sellerDiscountAmount : 0;
        const buyerPayable = Math.max(1, subtotalAmount - discountAmount);
        const payoutAmount = Math.max(0, subtotalAmount - sellerDiscountAmount);

        const createdOrder = await tx.order.create({
          data: {
            orderType: 'CATALOG',
            productId: productId || null,
            productName: qty > 1 ? `${resolvedProductName} (×${qty})` : resolvedProductName,
            quantity: qty,
            deliveryPincode: String(deliveryPincode).trim(),
            giftWrap: Boolean(req.body?.giftWrap),
            giftNote: req.body?.giftNote ? String(req.body.giftNote).trim().slice(0, 300) : null,
            buyerId: resolvedBuyerId,
            sellerId: resolvedSellerId,
            sellerName: resolvedSellerName,
            subtotalAmount,
            discountAmount,
            couponCode: promoEval ? promoEval.coupon.code : null,
            couponFundedBy: promoEval ? promoEval.coupon.fundedBy : null,
            platformSubsidyAmount,
            sellerDiscountAmount,
            artisanPayoutAmount: payoutAmount,
            totalAmount: buyerPayable,
            orderStatus: 'CONFIRMED',
            productionStatus: 'CONFIRMED',
            paymentStatus: 'PAYMENT_HELD',
            shipmentStatus: 'NOT_DISPATCHED',
          },
        });

        if (promoEval) {
          await commitCouponRedemption(tx, {
            coupon: promoEval.coupon,
            orderId: createdOrder.id,
            buyerId: resolvedBuyerId,
            sellerId: resolvedSellerId,
            subtotal: subtotalAmount,
            discountAmount,
            platformSubsidyAmount,
            sellerDiscountAmount,
          });
        }

        return {
          order: createdOrder,
          totalAmount: buyerPayable,
          artisanPayoutAmount: payoutAmount,
          appliedPromo: promoEval,
        };
      }
    );

    const sellerPromoNote = appliedPromo
      ? appliedPromo.platformSubsidyAmount > 0
        ? ` (Coupon ${appliedPromo.coupon.code}: Buyer paid ₹${totalAmount} + ₹${appliedPromo.platformSubsidyAmount} platform subsidy → Your payout: ₹${artisanPayoutAmount})`
        : ` (Studio Coupon ${appliedPromo.coupon.code}: −₹${appliedPromo.discountAmount} → Your payout: ₹${artisanPayoutAmount})`
      : '';

    const adminPromoNote = appliedPromo
      ? ` [Coupon ${appliedPromo.coupon.code} (${appliedPromo.coupon.fundedBy}): −₹${appliedPromo.discountAmount}, Platform subsidy: ₹${appliedPromo.platformSubsidyAmount}]`
      : '';

    await Promise.all([
      createNotification({
        recipientId: resolvedSellerId,
        recipientRole: 'SELLER',
        type: 'ORDER',
        title: 'New Catalog Order Received',
        message: `${order.productName} ordered (Pincode: ${order.deliveryPincode}). Your secured payout: ₹${artisanPayoutAmount}${sellerPromoNote}.`,
        referenceId: order.id,
      }),
      createNotification({
        recipientId: 'admin_master_01',
        recipientRole: 'ADMIN',
        type: 'ESCROW',
        title: 'Direct Catalog Escrow Funded',
        message: `₹${totalAmount} locked in escrow for ${resolvedSellerName} (${order.productName})${adminPromoNote}.`,
        referenceId: order.id,
      }),
    ]);

    res.status(201).json({
      message: 'Order placed! Payment is safely held in escrow until delivery.',
      order,
    });
  } catch (error: any) {
    if (error?.statusCode === 409 || error?.statusCode === 400) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error('Error creating direct order:', error);
    res.status(500).json({ error: 'Failed to place direct order.' });
  }
});

app.get('/api/orders', async (req: Request, res: Response) => {
  try {
    const sellerId = req.query.sellerId ? String(req.query.sellerId) : undefined;
    const where: any = {};
    if (sellerId) where.sellerId = sellerId;

    const [orders, reviews] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { request: true, quote: true },
      }),
      prisma.review.findMany(),
    ]);

    const reviewByOrderId = new Map(reviews.map((r) => [r.orderId, r]));

    const enriched = orders.map((ord) => {
      const review = reviewByOrderId.get(ord.id) || null;
      return {
        ...ord,
        hasReview: Boolean(review),
        review,
      };
    });

    res.json(enriched);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});

app.patch('/api/orders/:id/status', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { orderStatus, trackingNumber, carrier } = req.body;

    const dataToUpdate: any = {};
    if (orderStatus) {
      dataToUpdate.orderStatus = orderStatus;
      dataToUpdate.productionStatus =
        orderStatus === 'IN_PRODUCTION'
          ? 'IN_PRODUCTION'
          : orderStatus === 'SHIPPED'
          ? 'COMPLETED_AND_DISPATCHED'
          : orderStatus;
    }

    if (orderStatus === 'SHIPPED') {
      dataToUpdate.shipmentStatus = 'IN_TRANSIT';
      dataToUpdate.trackingNumber = trackingNumber || 'TRK-IND-8921';
      dataToUpdate.carrier = carrier || 'India Post / BlueDart';
    }

    const order = await prisma.order.update({
      where: { id },
      data: dataToUpdate,
    });

    await createNotification({
      recipientId: order.buyerId,
      recipientRole: 'BUYER',
      type: 'ORDER',
      title: orderStatus === 'SHIPPED' ? 'Order Dispatched!' : `Order Status: ${orderStatus}`,
      message:
        orderStatus === 'SHIPPED'
          ? `${order.sellerName} shipped your order via ${order.carrier} (Tracking: ${order.trackingNumber}).`
          : `Your order with ${order.sellerName} moved to ${orderStatus}.`,
      referenceId: order.id,
    });

    res.json({ message: 'Order status updated successfully', order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

app.post('/api/orders/:id/confirm-delivery', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const deliveryDate = new Date();
    const eligibleDate = new Date(deliveryDate.getTime() + 10 * 24 * 60 * 60 * 1000);

    const order = await prisma.order.update({
      where: { id },
      data: {
        orderStatus: 'DELIVERED',
        productionStatus: 'COMPLETED',
        shipmentStatus: 'DELIVERED',
        escrowReleaseEligibleAt: eligibleDate,
      },
    });

    await createNotification({
      recipientId: order.sellerId,
      recipientRole: 'SELLER',
      type: 'ESCROW',
      title: 'Buyer Confirmed Delivery',
      message: `Delivery confirmed for ₹${order.totalAmount}. 10-day buyer protection window is active before payout.`,
      referenceId: order.id,
    });

    res.json({
      message: 'Delivery confirmed! 10-day buyer protection period initiated.',
      order,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to confirm delivery.' });
  }
});

// ==========================================
// ESCROW SETTLEMENT WORKER
// ==========================================
export async function processEligibleEscrowReleases() {
  const now = new Date();

  const eligibleOrders = await prisma.order.findMany({
    where: {
      orderStatus: 'DELIVERED',
      paymentStatus: 'PAYMENT_HELD',
      escrowReleaseEligibleAt: {
        lte: now,
      },
    },
  });

  if (eligibleOrders.length === 0) {
    return { releasedCount: 0, orders: [] };
  }

  const updatedOrders = [];
  for (const ord of eligibleOrders) {
    const updated = await prisma.order.update({
      where: { id: ord.id },
      data: {
        paymentStatus: 'RELEASED_TO_SELLER',
      },
    });

    await Promise.all([
      createNotification({
        recipientId: updated.sellerId,
        recipientRole: 'SELLER',
        type: 'ESCROW',
        title: 'Escrow Funds Released!',
        message: `₹${updated.totalAmount} has been released to your artisan payout account.`,
        referenceId: updated.id,
      }),
      createNotification({
        recipientId: updated.buyerId,
        recipientRole: 'BUYER',
        type: 'ESCROW',
        title: 'Buyer Protection Window Completed',
        message: `Escrow of ₹${updated.totalAmount} was settled with ${updated.sellerName}.`,
        referenceId: updated.id,
      }),
    ]);

    updatedOrders.push(updated);
  }

  return { releasedCount: updatedOrders.length, orders: updatedOrders };
}

setInterval(async () => {
  try {
    await processEligibleEscrowReleases();
  } catch (err) {
    console.error('[ESCROW WORKER ERROR]:', err);
  }
}, 60000);

app.post('/api/escrow/process-releases', async (req: Request, res: Response) => {
  try {
    const result = await processEligibleEscrowReleases();
    res.json({
      message: 'Escrow settlement scan executed.',
      ...result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to process escrow releases.' });
  }
});

app.post('/api/orders/:id/simulate-expire-protection', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const pastDate = new Date(Date.now() - 1000 * 60 * 60 * 24);

    const order = await prisma.order.update({
      where: { id },
      data: {
        escrowReleaseEligibleAt: pastDate,
      },
    });

    res.json({
      message: 'Order protection window simulated to expired state.',
      order,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to simulate expiration.' });
  }
});

// ==========================================
// DISPUTES & ADMIN MEDIATION
// ==========================================

app.post('/api/orders/:id/raise-dispute', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'A valid dispute reason is required.' });
    }

    const targetOrder = await prisma.order.findUnique({ where: { id } });

    if (!targetOrder) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (targetOrder.orderStatus !== 'DELIVERED') {
      return res.status(400).json({ error: 'Disputes can only be raised after delivery confirmation.' });
    }

    if (targetOrder.paymentStatus === 'RELEASED_TO_SELLER') {
      return res.status(400).json({ error: 'Protection window expired; funds already released to artisan.' });
    }

    const disputedOrder = await prisma.order.update({
      where: { id },
      data: {
        orderStatus: 'DISPUTED',
        paymentStatus: 'DISPUTED',
        disputeReason: reason.trim(),
        disputedAt: new Date(),
      },
    });

    await Promise.all([
      createNotification({
        recipientId: disputedOrder.sellerId,
        recipientRole: 'SELLER',
        type: 'DISPUTE',
        title: 'Dispute Raised on Order',
        message: `Buyer raised a dispute (₹${disputedOrder.totalAmount} frozen): "${reason.trim().slice(0, 70)}"`,
        referenceId: id,
      }),
      createNotification({
        recipientId: 'admin_master_01',
        recipientRole: 'ADMIN',
        type: 'DISPUTE',
        title: 'Escrow Dispute Requires Mediation',
        message: `Order ${id.slice(0, 8)} (₹${disputedOrder.totalAmount}) disputed: "${reason.trim().slice(0, 70)}"`,
        referenceId: id,
      }),
    ]);

    res.json({
      message: 'Dispute recorded. Escrow payout is suspended pending mediation.',
      order: disputedOrder,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to record dispute.' });
  }
});

app.post('/api/orders/:id/resolve-dispute', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { action, notes } = req.body;

    if (!notes || !notes.trim()) {
      return res.status(400).json({ error: 'Resolution notes are required for audit trail.' });
    }

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (order.orderStatus !== 'DISPUTED') {
      return res.status(400).json({ error: 'Order is not in DISPUTED status.' });
    }

    let updatedPaymentStatus: string;
    let updatedOrderStatus: string;

    if (action === 'REFUND_BUYER') {
      updatedPaymentStatus = 'REFUNDED';
      updatedOrderStatus = 'CANCELLED';
    } else if (action === 'RELEASE_TO_SELLER') {
      updatedPaymentStatus = 'RELEASED_TO_SELLER';
      updatedOrderStatus = 'DELIVERED';
    } else {
      return res.status(400).json({ error: 'Invalid action. Must be REFUND_BUYER or RELEASE_TO_SELLER' });
    }

    const resolvedOrder = await prisma.order.update({
      where: { id },
      data: {
        paymentStatus: updatedPaymentStatus,
        orderStatus: updatedOrderStatus,
        resolutionNotes: notes.trim(),
        resolvedAt: new Date(),
        resolvedByRole: 'PLATFORM_MANAGER',
        disputeDecision: action === 'REFUND_BUYER' ? 'BUYER_REFUNDED' : 'SELLER_PAID',
      },
    });

    const outcomeText =
      action === 'REFUND_BUYER'
        ? `Admin refunded ₹${order.totalAmount} to buyer.`
        : `Admin released ₹${order.totalAmount} to artisan.`;

    await Promise.all([
      createNotification({
        recipientId: order.buyerId,
        recipientRole: 'BUYER',
        type: 'DISPUTE',
        title: 'Dispute Resolved by Admin',
        message: `${outcomeText} Note: ${notes.trim().slice(0, 70)}`,
        referenceId: id,
      }),
      createNotification({
        recipientId: order.sellerId,
        recipientRole: 'SELLER',
        type: 'DISPUTE',
        title: 'Dispute Resolved by Admin',
        message: `${outcomeText} Note: ${notes.trim().slice(0, 70)}`,
        referenceId: id,
      }),
    ]);

    return res.json({ message: 'Dispute resolved successfully', order: resolvedOrder });
  } catch (error: any) {
    console.error('Error resolving dispute:', error);
    return res.status(500).json({ error: 'Internal server error resolving dispute' });
  }
});

// ==========================================
// ADMIN MODULE: USER ACCOUNT MANAGEMENT
// ==========================================

app.get('/api/admin/users', async (req: Request, res: Response) => {
  try {
    const { role, status } = req.query;
    const where: any = {};
    if (role) where.role = String(role);
    if (status) where.status = String(status);

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch user accounts.' });
  }
});

app.post('/api/admin/users', async (req: Request, res: Response) => {
  try {
    const { name, email, role } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'A user with this email already exists.' });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        role: role || 'BUYER',
        status: 'ACTIVE',
      },
    });
    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user.' });
  }
});

app.patch('/api/admin/users/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, email, role, status } = req.body;

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(role !== undefined && { role }),
        ...(status !== undefined && { status }),
      },
    });
    res.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

app.delete('/api/admin/users/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const user = await prisma.user.update({
      where: { id },
      data: { status: 'DEACTIVATED' },
    });
    res.json({ message: 'User account deactivated.', user });
  } catch (error) {
    console.error('Error deactivating user:', error);
    res.status(500).json({ error: 'Failed to deactivate user.' });
  }
});

// ==========================================
// ADMIN PRODUCT MODERATION
// ==========================================

app.get('/api/admin/products', async (req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(products);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to fetch platform products' });
  }
});

app.patch('/api/admin/products/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, price, type, category, seller } = req.body;

    const updatedProduct = await prisma.product.upsert({
      where: { id },
      update: {
        ...(name && { name }),
        ...(price && { price }),
        ...(type && { type }),
        ...(category && { category }),
      },
      create: {
        id,
        name: name || 'Handcrafted Item',
        price: price || '₹1,000',
        seller: seller || 'Jaipur Heritage Studio',
        type: type || 'Normal',
        category: category || 'Woodwork',
      },
    });

    await createNotification({
      recipientId: 'seller_artisan_01',
      recipientRole: 'SELLER',
      type: 'MODERATION',
      title: 'Catalog Listing Updated by Admin',
      message: `"${updatedProduct.name}" details/price (${updatedProduct.price}) were moderated by Admin.`,
      referenceId: id,
    });

    res.json(updatedProduct);
  } catch (error: any) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ADMIN ESCROW DISPUTE MEDIATION QUEUE
// ==========================================

app.get('/api/admin/disputes', async (req: Request, res: Response) => {
  try {
    const mockDisputes = [
      {
        id: 'ord-1082',
        item: 'Custom Teakwood Carved Nameplate',
        buyer: 'Rohan Sharma',
        seller: 'Jaipur Heritage Studio',
        amount: '₹3,200',
        escrowStatus: 'HELD_IN_ESCROW',
        reason: 'Dimensions differ by 4 inches from custom quote specifications.',
        evidenceProvided: 'Photo uploaded showing tape measure disparity.',
        createdAt: '2026-10-24',
      },
      {
        id: 'ord-1085',
        item: 'Brass Vintage Oil Lamp (Pair)',
        buyer: 'Ananya Roy',
        seller: 'Kumbakonam Brass Works',
        amount: '₹2,598',
        escrowStatus: 'HELD_IN_ESCROW',
        reason: 'Courier tracking shows transit delay over 14 days without artisan reply.',
        evidenceProvided: 'Courier tracking ticket #DL-9942.',
        createdAt: '2026-10-22',
      },
    ];

    res.json(mockDisputes);
  } catch (error: any) {
    console.error('Error fetching disputes:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/disputes/:id/resolve', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { action, resolutionNote } = req.body;

    const outcome =
      action === 'REFUND_BUYER'
        ? `Escrow refunded back to buyer for Order ${id}.`
        : `Escrow funds released to artisan account for Order ${id}.`;

    await Promise.all([
      createNotification({
        recipientId: 'buyer_test_01',
        recipientRole: 'BUYER',
        type: 'DISPUTE',
        title: 'Escrow Mediation Decision',
        message: `${outcome} ${resolutionNote ? `(${resolutionNote})` : ''}`,
        referenceId: id,
      }),
      createNotification({
        recipientId: 'seller_artisan_01',
        recipientRole: 'SELLER',
        type: 'DISPUTE',
        title: 'Escrow Mediation Decision',
        message: `${outcome} ${resolutionNote ? `(${resolutionNote})` : ''}`,
        referenceId: id,
      }),
    ]);

    res.json({
      success: true,
      message: outcome,
      orderId: id,
      action,
    });
  } catch (error: any) {
    console.error('Error resolving dispute:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/users/seed', async (req: Request, res: Response) => {
  try {
    const defaultUsers = [
      { id: 'buyer_test_01', name: 'Rohan Sharma', email: 'rohan@example.com', role: 'BUYER', status: 'ACTIVE' },
      { id: 'seller_artisan_01', name: 'Jaipur Heritage Studio', email: 'jaipur.studio@example.com', role: 'SELLER', status: 'ACTIVE' },
      { id: 'admin_master_01', name: 'Admin Manager', email: 'admin@craftmarket.com', role: 'ADMIN', status: 'ACTIVE' },
    ];

    for (const u of defaultUsers) {
      await prisma.user.upsert({
        where: { email: u.email },
        update: {},
        create: u,
      });
    }

    res.json({ message: 'Default users seeded successfully.' });
  } catch (error) {
    console.error('Error seeding users:', error);
    res.status(500).json({ error: 'Failed to seed users.' });
  }
});

// === CRAFT ASSISTANT ENDPOINT START ===
const ASSISTANT_CATEGORIES = ['Pottery', 'Jewelry', 'Textiles', 'Metalcraft', 'Woodwork', 'Handicrafts'];

const CATEGORY_SYNONYMS: Record<string, string[]> = {
  Pottery: ['pottery', 'clay', 'terracotta', 'ceramic', 'diya', 'diyas', 'mug', 'pot', 'pots', 'vase', 'earthen'],
  Jewelry: ['jewelry', 'jewellery', 'necklace', 'earring', 'earrings', 'bangle', 'bangles', 'ring', 'bracelet', 'bead', 'silver', 'ornament'],
  Textiles: ['textile', 'textiles', 'fabric', 'handloom', 'silk', 'cotton', 'saree', 'sari', 'shawl', 'scarf', 'embroid', 'weave', 'woven', 'cloth', 'nameplate'],
  Metalcraft: ['metal', 'metalcraft', 'brass', 'copper', 'bronze', 'lamp', 'idol', 'statue', 'bell', 'utensil', 'iron'],
  Woodwork: ['wood', 'woodwork', 'wooden', 'carved', 'carving', 'temple', 'mandir', 'sculpture', 'sheesham', 'teak', 'furniture', 'frame'],
  Handicrafts: ['handicraft', 'handicrafts', 'craft', 'crafts', 'candle', 'candles', 'basket', 'bamboo', 'decor', 'gift', 'bouquet', 'chocolate', 'handmade'],
};

const OCCASION_SYNONYMS: Record<string, string[]> = {
  Festivals: ['festival', 'festivals', 'diwali', 'pongal', 'puja', 'pooja', 'navratri', 'festive', 'temple', 'diya'],
  Birthdays: ['birthday', 'birthdays', 'bday', 'anniversary', 'gift', 'gifting', 'present', 'mom', 'dad', 'friend', 'daughter', 'son', 'wife', 'husband'],
  Weddings: ['wedding', 'weddings', 'marriage', 'bride', 'groom', 'favor', 'favors', 'return gift', 'bulk', 'engagement'],
  Cultural: ['cultural', 'culture', 'heritage', 'traditional', 'home', 'decor', 'living room', 'housewarming', 'vintage'],
};

function parseRupeeNumber(raw?: string | number | null): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (!raw) return null;
  const cleaned = String(raw).replace(/,/g, '');
  const m = cleaned.match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

function parseStudioCategories(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

function detectCategoryFromText(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [cat, words] of Object.entries(CATEGORY_SYNONYMS)) {
    if (words.some((w) => lower.includes(w))) return cat;
  }
  return null;
}

function detectOccasionFromText(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [occ, words] of Object.entries(OCCASION_SYNONYMS)) {
    if (words.some((w) => lower.includes(w))) return occ;
  }
  return null;
}

function detectBudgetFromText(text: string): { min: number | null; max: number | null } | null {
  const lower = text.toLowerCase().replace(/,/g, '');
  const rangeMatch = lower.match(/(?:rs\.?|₹)?\s*(\d{2,6})\s*(?:-|to)\s*(?:rs\.?|₹)?\s*(\d{2,6})/);
  if (rangeMatch) {
    return { min: Number(rangeMatch[1]), max: Number(rangeMatch[2]) };
  }
  const underMatch = lower.match(/(?:under|below|less than|within|upto|up to|max|budget)\s*(?:rs\.?|₹)?\s*(\d{2,6})/);
  if (underMatch) {
    return { min: null, max: Number(underMatch[1]) };
  }
  const aboveMatch = lower.match(/(?:above|over|more than|min|starting)\s*(?:rs\.?|₹)?\s*(\d{2,6})/);
  if (aboveMatch) {
    return { min: Number(aboveMatch[1]), max: null };
  }
  const rupeeOnly = lower.match(/(?:rs\.?|₹)\s*(\d{2,6})/);
  if (rupeeOnly) {
    return { min: null, max: Number(rupeeOnly[1]) };
  }
  return null;
}

function normalizeCityAlias(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bpondy\b/g, 'puducherry')
    .replace(/\bpondicherry\b/g, 'puducherry')
    .replace(/\btrichy\b/g, 'tiruchirappalli')
    .replace(/\bbangalore\b/g, 'bengaluru')
    .trim();
}

app.post('/api/assistant/query', async (req: Request, res: Response) => {
  try {
    const role = String(req.body?.role || 'buyer').toLowerCase();
    const buyerId = String(req.body?.buyerId || 'buyer_test_01');
    const rawMessage = String(req.body?.message || '').trim();
    const action = String(req.body?.action || '').trim().toUpperCase();
    const payload = (req.body?.payload && typeof req.body.payload === 'object') ? req.body.payload : {};
    const prevCtx = (req.body?.context && typeof req.body.context === 'object') ? req.body.context : {};

    const [products, artisans, orders, customRequests] = await Promise.all([
      prisma.product.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.artisanProfile.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.order.findMany({
        include: { request: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customRequest.findMany({
        include: { quotes: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    let coupons: any[] = [];
    try {
      coupons = await (prisma as any).coupon.findMany();
    } catch {
      coupons = [];
    }

    // Helper: enrich studio with product counts & parsed categories
    const studioDirectory = artisans.map((a) => {
      const studioProducts = products.filter((p) => p.sellerId === a.sellerId);
      const catsFromProfile = parseStudioCategories(a.craftCategories);
      const catsFromProducts = studioProducts.map((p) => p.category).filter(Boolean);
      const allCats = Array.from(new Set([...catsFromProfile, ...catsFromProducts]));
      return {
        sellerId: a.sellerId,
        studioName: a.studioName,
        city: a.city || 'India',
        pincode: a.pincode || '',
        yearsExperience: a.yearsExperience || 5,
        craftCategories: allCats,
        productCount: studioProducts.length,
      };
    });

    // Helper: count studios & products per category
    const getCategorySupply = () => {
      return ASSISTANT_CATEGORIES.map((cat) => {
        const matchingProducts = products.filter(
          (p) => p.category.toLowerCase() === cat.toLowerCase()
        );
        const sellerIds = new Set<string>();
        matchingProducts.forEach((p) => sellerIds.add(p.sellerId));
        studioDirectory.forEach((s) => {
          if (s.craftCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
            sellerIds.add(s.sellerId);
          }
        });
        return {
          category: cat,
          productCount: matchingProducts.length,
          studioCount: sellerIds.size,
        };
      });
    };

    // ========================================================================
    // ADMIN INSIGHTS & OPS TRACKER MODE
    // ========================================================================
    if (role === 'admin') {
      const lower = rawMessage.toLowerCase();

      const disputedOrders = orders.filter(
        (o) => o.orderStatus === 'DISPUTED' || Boolean(o.disputedAt && !o.resolvedAt)
      );
      const escrowHeldOrders = orders.filter((o) => o.paymentStatus === 'PAYMENT_HELD');
      const escrowHeldAmount = escrowHeldOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
      const totalGmv = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
      const openReqCount = customRequests.filter((r) => r.status === 'OPEN_FOR_QUOTES').length;
      const pendingPitches = coupons.filter(
        (c) => c.approvalStatus === 'PENDING_APPROVAL' && !c.isArchived
      );

      const adminQuickChips = [
        { label: '📦 Orders & Escrow', action: 'ADMIN_ORDERS' },
        { label: '📊 Category Demand', action: 'ADMIN_DEMAND' },
        { label: '🗺️ Geo Supply Gaps', action: 'ADMIN_GEO' },
        { label: `⚖️ Disputes (${disputedOrders.length})`, action: 'ADMIN_DISPUTES' },
        { label: `🎟️ Coupon Pitches (${pendingPitches.length})`, action: 'ADMIN_PITCHES' },
      ];

      // 1) Order ID direct lookup
      if (!action && rawMessage.length >= 5) {
        const tokens = rawMessage.split(/[\s,#]+/).filter((t) => t.length >= 5);
        const matchedOrder = orders.find((o) =>
          tokens.some((tok) => o.id.toLowerCase().includes(tok.toLowerCase()))
        );
        if (matchedOrder) {
          return res.json({
            reply:
              `Found Order #${matchedOrder.id.slice(0, 10)} (${matchedOrder.orderType}):\n` +
              `• Item: ${matchedOrder.productName || matchedOrder.request?.requirement || 'Custom Commission'}\n` +
              `• Studio: ${matchedOrder.sellerName} • Buyer: ${matchedOrder.buyerId}\n` +
              `• Amount: ₹${Number(matchedOrder.totalAmount || 0).toLocaleString('en-IN')}${matchedOrder.couponCode ? ` (Coupon: ${matchedOrder.couponCode})` : ''}\n` +
              `• Status: ${matchedOrder.orderStatus} | Production: ${matchedOrder.productionStatus} | Shipment: ${matchedOrder.shipmentStatus}\n` +
              `• Escrow: ${matchedOrder.paymentStatus}${matchedOrder.deliveryPincode ? ` | Delivery Pin: ${matchedOrder.deliveryPincode}` : ''}` +
              (matchedOrder.disputeReason ? `\n• Dispute Reason: ${matchedOrder.disputeReason}` : ''),
            context: prevCtx,
            metrics: [
              { label: 'Order Value', value: `₹${Number(matchedOrder.totalAmount || 0).toLocaleString('en-IN')}`, tone: 'primary' },
              { label: 'Escrow', value: matchedOrder.paymentStatus.replace(/_/g, ' '), tone: matchedOrder.paymentStatus === 'PAYMENT_HELD' ? 'warning' : 'success' },
              { label: 'Shipment', value: matchedOrder.shipmentStatus.replace(/_/g, ' '), tone: 'neutral' },
              { label: 'Status', value: matchedOrder.orderStatus, tone: matchedOrder.orderStatus === 'DISPUTED' ? 'danger' : 'success' },
            ],
            handoffs:
              matchedOrder.orderStatus === 'DISPUTED'
                ? [{ label: 'Open Disputes →', type: 'OPEN_ADMIN_TAB', payload: { section: 'disputes' }, style: 'primary' }]
                : [{ label: 'Inspect Listings →', type: 'OPEN_ADMIN_TAB', payload: { section: 'products' }, style: 'secondary' }],
            quickReplies: adminQuickChips,
          });
        }
      }

      // 2) Welcome / Executive Overview
      if (action === 'START' || action === 'ADMIN_OVERVIEW') {
        return res.json({
          reply:
            `Welcome to Admin Ops Insights. Here is your live marketplace snapshot across ${studioDirectory.length} verified studios and ${products.length} catalog listings.\n\nAsk me to track orders (or paste an Order ID), rank category demand, or spot geographic supply gaps.`,
          context: {},
          metrics: [
            { label: 'Total Orders', value: String(orders.length), tone: 'primary' },
            { label: 'Locked in Escrow', value: `₹${Math.round(escrowHeldAmount).toLocaleString('en-IN')}`, tone: 'warning' },
            { label: 'Active Disputes', value: String(disputedOrders.length), tone: disputedOrders.length > 0 ? 'danger' : 'success' },
            { label: 'Open Requests', value: String(openReqCount), tone: 'neutral' },
          ],
          quickReplies: adminQuickChips,
          handoffs: [
            ...(disputedOrders.length > 0
              ? [{ label: 'Open Disputes →', type: 'OPEN_ADMIN_TAB', payload: { section: 'disputes' }, style: 'primary' }]
              : []),
            ...(pendingPitches.length > 0
              ? [{ label: 'Review Pitches →', type: 'OPEN_ADMIN_TAB', payload: { section: 'coupons' }, style: 'secondary' }]
              : []),
          ],
        });
      }

      // 3) Order & Escrow Tracker
      if (action === 'ADMIN_ORDERS' || /(order|escrow|ship|deliver|production|track|gmv|revenue|payout)/i.test(lower)) {
        const inProd = orders.filter((o) => o.productionStatus === 'IN_PRODUCTION' || (o.orderStatus === 'CONFIRMED' && o.shipmentStatus === 'NOT_DISPATCHED')).length;
        const shipped = orders.filter((o) => o.shipmentStatus === 'SHIPPED').length;
        const delivered = orders.filter((o) => o.orderStatus === 'DELIVERED' || o.shipmentStatus === 'DELIVERED').length;
        const recentLines = orders.slice(0, 4).map(
          (o) =>
            `• #${o.id.slice(0, 8)} — ${o.productName || o.request?.requirement || 'Custom Craft'} (₹${Number(o.totalAmount || 0).toLocaleString('en-IN')}) · ${o.orderStatus} / ${o.shipmentStatus}`
        );

        return res.json({
          reply:
            `Live Order & Escrow Tracker (Total GMV: ₹${Math.round(totalGmv).toLocaleString('en-IN')} across ${orders.length} orders):\n` +
            `• Confirmed / In Production: ${inProd}\n` +
            `• Shipped in Transit: ${shipped}\n` +
            `• Delivered: ${delivered}\n` +
            `• Disputed: ${disputedOrders.length}\n` +
            `• Currently Held in Escrow: ₹${Math.round(escrowHeldAmount).toLocaleString('en-IN')} (${escrowHeldOrders.length} orders)\n\n` +
            (recentLines.length > 0
              ? `Latest Orders (paste any ID to inspect):\n${recentLines.join('\n')}`
              : 'No orders placed yet.'),
          context: prevCtx,
          metrics: [
            { label: 'In Production', value: String(inProd), tone: 'neutral' },
            { label: 'Shipped', value: String(shipped), tone: 'primary' },
            { label: 'Delivered', value: String(delivered), tone: 'success' },
            { label: 'Escrow Held', value: `₹${Math.round(escrowHeldAmount).toLocaleString('en-IN')}`, tone: 'warning' },
          ],
          handoffs: [
            { label: 'Open Disputes →', type: 'OPEN_ADMIN_TAB', payload: { section: 'disputes' }, style: 'primary' },
            { label: 'Inspect Listings →', type: 'OPEN_ADMIN_TAB', payload: { section: 'products' }, style: 'secondary' },
          ],
          quickReplies: adminQuickChips,
        });
      }

      // 4) Category Demand Breakdown
      if (action === 'ADMIN_DEMAND' || /(demand|category|categories|popular|trending|top craft|budget)/i.test(lower)) {
        const productById = new Map(products.map((p) => [p.id, p]));
        const stats: Record<string, { directOrders: number; customRequests: number; budgets: number[]; studios: number }> = {};
        const supply = getCategorySupply();
        for (const s of supply) {
          stats[s.category] = { directOrders: 0, customRequests: 0, budgets: [], studios: s.studioCount };
        }

        for (const r of customRequests) {
          const cat = r.category || 'Handicrafts';
          if (!stats[cat]) stats[cat] = { directOrders: 0, customRequests: 0, budgets: [], studios: 0 };
          stats[cat].customRequests += 1;
          const b = parseRupeeNumber(r.budget);
          if (b && b > 0) stats[cat].budgets.push(b);
        }

        for (const o of orders) {
          let cat = o.request?.category || '';
          if (!cat && o.productId && productById.has(o.productId)) {
            cat = productById.get(o.productId)!.category;
          }
          if (!cat) cat = 'Handicrafts';
          if (!stats[cat]) stats[cat] = { directOrders: 0, customRequests: 0, budgets: [], studios: 0 };
          stats[cat].directOrders += 1;
          if (o.totalAmount > 0) stats[cat].budgets.push(Number(o.totalAmount));
        }

        const ranked = Object.entries(stats)
          .map(([cat, v]) => {
            const total = v.directOrders + v.customRequests;
            const avgBudget = v.budgets.length > 0
              ? Math.round(v.budgets.reduce((a, b) => a + b, 0) / v.budgets.length)
              : 0;
            return { cat, ...v, total, avgBudget };
          })
          .sort((a, b) => b.total - a.total);

        const lines = ranked.map(
          (r, idx) =>
            `${idx + 1}. ${r.cat}: ${r.total} signals (${r.directOrders} orders, ${r.customRequests} custom reqs) · Avg ₹${r.avgBudget.toLocaleString('en-IN')} · ${r.studios} studio(s)`
        );

        const top = ranked[0];
        const underserved = ranked.find((r) => r.total > 0 && r.studios === 0);

        return res.json({
          reply:
            `Buyer Category Demand (Orders + Custom Requests):\n${lines.join('\n')}` +
            (underserved
              ? `\n\n⚠️ Supply Alert: "${underserved.cat}" has ${underserved.total} buyer demand signals but 0 verified studios.`
              : ''),
          context: prevCtx,
          metrics: top
            ? [
                { label: 'Top Category', value: top.cat, tone: 'primary' },
                { label: 'Demand Signals', value: String(top.total), tone: 'success' },
                { label: 'Top Avg Value', value: `₹${top.avgBudget.toLocaleString('en-IN')}`, tone: 'warning' },
                { label: 'Studios Active', value: String(studioDirectory.length), tone: 'neutral' },
              ]
            : [],
          handoffs: [
            { label: 'Inspect Listings →', type: 'OPEN_ADMIN_TAB', payload: { section: 'products' }, style: 'primary' },
            { label: 'Review Pitches →', type: 'OPEN_ADMIN_TAB', payload: { section: 'coupons' }, style: 'secondary' },
          ],
          quickReplies: adminQuickChips,
        });
      }

      // 5) Geographic Demand & Supply Gaps (also handles specific pincode or city drill-down)
      const adminPinMatch = rawMessage.match(/\b(\d{6})\b/);
      if (action === 'ADMIN_GEO' || Boolean(adminPinMatch) || /(geo|location|pincode|pin|city|region|area|gap|recruit|where)/i.test(lower)) {
        const pinMap: Record<string, { requests: number; orders: number; categories: Record<string, number> }> = {};
        for (const r of customRequests) {
          const pin = (r.pincode || 'Unknown').trim();
          if (!pinMap[pin]) pinMap[pin] = { requests: 0, orders: 0, categories: {} };
          pinMap[pin].requests += 1;
          const c = r.category || 'Handicrafts';
          pinMap[pin].categories[c] = (pinMap[pin].categories[c] || 0) + 1;
        }
        for (const o of orders) {
          const pin = (o.deliveryPincode || o.request?.pincode || '').trim();
          if (!pin) continue;
          if (!pinMap[pin]) pinMap[pin] = { requests: 0, orders: 0, categories: {} };
          pinMap[pin].orders += 1;
        }

        if (adminPinMatch) {
          const pin = adminPinMatch[1];
          const entry = pinMap[pin] || { requests: 0, orders: 0, categories: {} };
          const localStudios = studioDirectory.filter((s) => s.pincode === pin);
          const nearbyStudios = studioDirectory.filter(
            (s) => s.pincode !== pin && s.pincode.slice(0, 3) === pin.slice(0, 3)
          );
          const topCats = Object.entries(entry.categories)
            .sort((a, b) => b[1] - a[1])
            .map(([c, n]) => `${c} (${n})`)
            .join(', ');

          return res.json({
            reply:
              `Location Drill-Down for Pincode ${pin}:\n` +
              `• Buyer Custom Requests: ${entry.requests}\n` +
              `• Orders Delivered / Booked: ${entry.orders}\n` +
              `• Categories Requested: ${topCats || 'None recorded yet'}\n` +
              `• Registered Studios in ${pin}: ${localStudios.length}${localStudios.length > 0 ? ` (${localStudios.map((s) => s.studioName).join(', ')})` : ''}\n` +
              `• Nearby Region Studios (${pin.slice(0, 3)}xxx): ${nearbyStudios.length}`,
            context: prevCtx,
            metrics: [
              { label: 'Pincode', value: pin, tone: 'primary' },
              { label: 'Buyer Signals', value: String(entry.requests + entry.orders), tone: 'warning' },
              { label: 'Exact Studios', value: String(localStudios.length), tone: localStudios.length === 0 ? 'danger' : 'success' },
              { label: 'Nearby Studios', value: String(nearbyStudios.length), tone: 'neutral' },
            ],
            handoffs: [
              { label: 'Manage Users →', type: 'OPEN_ADMIN_TAB', payload: { section: 'users' }, style: 'secondary' },
              { label: 'Inspect Listings →', type: 'OPEN_ADMIN_TAB', payload: { section: 'products' }, style: 'primary' },
            ],
            quickReplies: adminQuickChips,
          });
        }

        const geoRanked = Object.entries(pinMap)
          .map(([pin, v]) => {
            const localStudios = studioDirectory.filter((s) => s.pincode === pin);
            const totalDemand = v.requests + v.orders;
            const topCat = Object.entries(v.categories).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Mixed';
            return { pin, ...v, totalDemand, studioCount: localStudios.length, topCat };
          })
          .sort((a, b) => b.totalDemand - a.totalDemand);

        const gapCount = geoRanked.filter((g) => g.totalDemand > 0 && g.studioCount === 0).length;
        const lines = geoRanked.slice(0, 6).map(
          (g) =>
            `• Pin ${g.pin}: ${g.totalDemand} buyer signals (${g.requests} reqs, ${g.orders} orders · Top: ${g.topCat}) vs ${g.studioCount} local studio(s)${g.studioCount === 0 ? ' ⚠️ GAP' : ''}`
        );

        return res.json({
          reply:
            `Geographic Demand vs. Artisan Supply (type any 6-digit pincode to drill down):\n` +
            (lines.length > 0 ? lines.join('\n') : 'No pincode-tagged demand recorded yet.') +
            `\n\nRegistered Studios by City: ${studioDirectory.map((s) => `${s.studioName} (${s.city} - ${s.pincode})`).join(' · ') || 'None'}`,
          context: prevCtx,
          metrics: [
            { label: 'Active Pincodes', value: String(geoRanked.length), tone: 'primary' },
            { label: 'Supply Gap Pins', value: String(gapCount), tone: gapCount > 0 ? 'danger' : 'success' },
            { label: 'Total Studios', value: String(studioDirectory.length), tone: 'success' },
            { label: 'Top Pin', value: geoRanked[0]?.pin || '—', tone: 'neutral' },
          ],
          handoffs: [
            { label: 'Manage Users →', type: 'OPEN_ADMIN_TAB', payload: { section: 'users' }, style: 'secondary' },
            { label: 'Inspect Listings →', type: 'OPEN_ADMIN_TAB', payload: { section: 'products' }, style: 'primary' },
          ],
          quickReplies: adminQuickChips,
        });
      }

      // 6) Active Disputes
      if (action === 'ADMIN_DISPUTES' || /(dispute|refund|mediat|complaint|issue)/i.test(lower)) {
        const disputeVal = disputedOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        const lines = disputedOrders.slice(0, 5).map(
          (o) =>
            `• #${o.id.slice(0, 8)} — ₹${Number(o.totalAmount || 0).toLocaleString('en-IN')} (${o.sellerName}) · ${o.disputeReason || 'Escalated for mediation'}`
        );
        return res.json({
          reply:
            disputedOrders.length === 0
              ? 'All clear — there are currently 0 unresolved escrow disputes.'
              : `${disputedOrders.length} active dispute(s) totaling ₹${Math.round(disputeVal).toLocaleString('en-IN')} need mediation:\n${lines.join('\n')}`,
          context: prevCtx,
          metrics: [
            { label: 'Open Disputes', value: String(disputedOrders.length), tone: disputedOrders.length > 0 ? 'danger' : 'success' },
            { label: 'Amount at Stake', value: `₹${Math.round(disputeVal).toLocaleString('en-IN')}`, tone: 'warning' },
          ],
          handoffs: [
            { label: 'Open Disputes →', type: 'OPEN_ADMIN_TAB', payload: { section: 'disputes' }, style: 'primary' },
          ],
          quickReplies: adminQuickChips,
        });
      }

      // 7) Pending Coupon Pitches
      if (action === 'ADMIN_PITCHES' || /(coupon|pitch|promo|discount|campaign)/i.test(lower)) {
        const lines = pendingPitches.slice(0, 5).map(
          (c) => `• ${c.code} — ${c.title || 'Co-Funded Pitch'} (${c.discountValue}${c.discountType === 'FLAT' ? '₹' : '%'} OFF)`
        );
        return res.json({
          reply:
            pendingPitches.length === 0
              ? `No seller co-funded coupon pitches are waiting for approval right now (${coupons.length} total campaigns on platform).`
              : `${pendingPitches.length} seller coupon pitch(es) waiting for Admin review:\n${lines.join('\n')}`,
          context: prevCtx,
          handoffs: [
            { label: 'Review Pitches →', type: 'OPEN_ADMIN_TAB', payload: { section: 'coupons' }, style: 'primary' },
          ],
          quickReplies: adminQuickChips,
        });
      }

      // Admin off-topic guardrail
      return res.json({
        reply:
          'I am your Craft Marketplace Admin Ops assistant. I only handle live marketplace telemetry: Order & Escrow tracking (or paste any Order ID), Category demand rankings, Geographic supply gaps (or any 6-digit pincode), Disputes, and Coupon pitches. Pick a metric below:',
        context: prevCtx,
        quickReplies: adminQuickChips,
      });
    }

    // ========================================================================
    // BUYER GUIDED DISCOVERY & SHOPPING CONCIERGE MODE
    // ========================================================================
    const ctx: {
      occasion?: string | null;
      category?: string | null;
      budgetMin?: number | null;
      budgetMax?: number | null;
      location?: string | null;
    } = {
      occasion: payload.occasion !== undefined ? payload.occasion : (prevCtx.occasion || null),
      category: payload.category !== undefined ? payload.category : (prevCtx.category || null),
      budgetMin: payload.budgetMin !== undefined ? payload.budgetMin : (prevCtx.budgetMin ?? null),
      budgetMax: payload.budgetMax !== undefined ? payload.budgetMax : (prevCtx.budgetMax ?? null),
      location: payload.location !== undefined ? payload.location : (prevCtx.location || null),
    };

    const lower = rawMessage.toLowerCase();
    const normMsg = normalizeCityAlias(rawMessage);
    const supply = getCategorySupply();

    // Helper: detect location (6-digit pincode OR matching known studio city / common Indian cities)
    const pinMatch = rawMessage.match(/\b(\d{6})\b/);
    let detectedLocation: string | null = pinMatch ? pinMatch[1] : null;
    if (!detectedLocation && rawMessage) {
      const knownCityTokens = Array.from(
        new Set([
          ...studioDirectory.flatMap((s) =>
            normalizeCityAlias(s.city)
              .split(/[,\s]+/)
              .filter((w) => w.length >= 4)
          ),
          'puducherry',
          'chennai',
          'jaipur',
          'kumbakonam',
          'thanjavur',
          'bengaluru',
          'mumbai',
          'delhi',
          'hyderabad',
          'kochi',
          'madurai',
          'tiruchirappalli',
          'coimbatore',
          'rajasthan',
          'tamil',
          'kerala',
          'karnataka',
        ])
      );
      const hit = knownCityTokens.find((city) => normMsg.includes(city));
      if (hit) {
        detectedLocation = hit.charAt(0).toUpperCase() + hit.slice(1);
      }
    }

    const detectedCat = rawMessage ? detectCategoryFromText(rawMessage) : null;
    const detectedOcc = rawMessage ? detectOccasionFromText(rawMessage) : null;
    const detectedBudget = rawMessage ? detectBudgetFromText(rawMessage) : null;

    if (detectedCat) ctx.category = detectedCat;
    if (detectedOcc) ctx.occasion = detectedOcc;
    if (detectedBudget) {
      ctx.budgetMin = detectedBudget.min;
      ctx.budgetMax = detectedBudget.max;
    }
    if (detectedLocation) ctx.location = detectedLocation;

    const categoryQuickChips = supply.map((s) => ({
      label: `${s.category} (${s.studioCount} studios · ${s.productCount})`,
      action: 'PICK_CATEGORY',
      payload: { category: s.category },
    }));

    const budgetQuickChips = [
      { label: 'Under ₹500', action: 'PICK_BUDGET', payload: { budgetMin: null, budgetMax: 500 } },
      { label: '₹500 – ₹2,000', action: 'PICK_BUDGET', payload: { budgetMin: 500, budgetMax: 2000 } },
      { label: '₹2,000+', action: 'PICK_BUDGET', payload: { budgetMin: 2000, budgetMax: null } },
      { label: 'Any Budget', action: 'PICK_BUDGET', payload: { budgetMin: null, budgetMax: null } },
      { label: '📍 Filter by City/Pin', action: 'ASK_LOCATION' },
    ];

    const buildRecommendationsResponse = (headlinePrefix?: string) => {
      // Match products
      let matchedProducts = products.filter((p) => {
        if (ctx.category && p.category.toLowerCase() !== ctx.category.toLowerCase()) return false;
        const priceNum = parseRupeeNumber(p.price);
        if (ctx.budgetMax != null && priceNum != null && priceNum > ctx.budgetMax) return false;
        if (ctx.budgetMin != null && priceNum != null && priceNum < ctx.budgetMin) return false;
        return true;
      });

      // Soft-sort by occasion match and availability
      matchedProducts.sort((a, b) => {
        const aOcc = ctx.occasion && a.occasion?.toLowerCase() === ctx.occasion.toLowerCase() ? 1 : 0;
        const bOcc = ctx.occasion && b.occasion?.toLowerCase() === ctx.occasion.toLowerCase() ? 1 : 0;
        if (bOcc !== aOcc) return bOcc - aOcc;
        return (b.availableQuantity || 0) - (a.availableQuantity || 0);
      });

      // Match studios by category & location
      const locNorm = ctx.location ? normalizeCityAlias(ctx.location) : '';
      const isPin = /^\d{6}$/.test(locNorm);

      let matchedStudios = studioDirectory
        .filter((s) => {
          if (!ctx.category) return true;
          return s.craftCategories.some((c) => c.toLowerCase() === ctx.category!.toLowerCase());
        })
        .map((s) => {
          let isLocalMatch = false;
          if (locNorm) {
            if (isPin) {
              isLocalMatch = s.pincode === locNorm || s.pincode.slice(0, 3) === locNorm.slice(0, 3);
            } else {
              isLocalMatch = normalizeCityAlias(s.city).includes(locNorm);
            }
          }
          return { ...s, isLocalMatch };
        })
        .sort((a, b) => Number(b.isLocalMatch) - Number(a.isLocalMatch) || b.productCount - a.productCount);

      const localStudios = matchedStudios.filter((s) => s.isLocalMatch);

      // If location is set, bubble products from local studios to top
      if (localStudios.length > 0) {
        const localIds = new Set(localStudios.map((s) => s.sellerId));
        matchedProducts.sort((a, b) => Number(localIds.has(b.sellerId)) - Number(localIds.has(a.sellerId)));
      }

      const summaryBits: string[] = [];
      if (ctx.category) summaryBits.push(ctx.category);
      if (ctx.occasion) summaryBits.push(`for ${ctx.occasion}`);
      if (ctx.budgetMin != null && ctx.budgetMax != null) {
        summaryBits.push(`₹${ctx.budgetMin}–₹${ctx.budgetMax}`);
      } else if (ctx.budgetMax != null) {
        summaryBits.push(`under ₹${ctx.budgetMax}`);
      } else if (ctx.budgetMin != null) {
        summaryBits.push(`₹${ctx.budgetMin}+`);
      }
      if (ctx.location) summaryBits.push(`near ${ctx.location}`);

      let reply = headlinePrefix ? `${headlinePrefix}\n\n` : '';
      const filterDesc = summaryBits.length > 0 ? summaryBits.join(' · ') : 'all categories';

      if (ctx.location) {
        reply +=
          localStudios.length > 0
            ? `📍 Found ${localStudios.length} verified studio(s) directly serving ${ctx.location} (plus ${Math.max(0, matchedStudios.length - localStudios.length)} more shipping nationwide).`
            : `📍 There are 0 studios registered directly in ${ctx.location} for ${ctx.category || 'this craft'}, but ${matchedStudios.length} verified studio(s) ship nationwide to ${ctx.location}!`;
        reply += '\n';
      }

      if (matchedProducts.length > 0) {
        reply += `Here are the top ready-made matches (${filterDesc}) — tap any craft to view & order, or visit a studio profile directly:`;
      } else {
        reply += `No ready-made listing matches ${filterDesc} right now, but ${matchedStudios.length || studioDirectory.length} verified studio(s) can craft this to order! Tap "+ Custom Request" below and I will pre-fill your brief.`;
      }

      const handoffs: any[] = [];
      if (ctx.category) {
        handoffs.push({
          label: `Filter Catalog: ${ctx.category} →`,
          type: 'FILTER_CATALOG',
          payload: { category: ctx.category, occasion: ctx.occasion || null, search: '' },
          style: 'secondary',
        });
      }
      handoffs.push({
        label: '+ Custom Request (Pre-filled) →',
        type: 'OPEN_CUSTOM_REQUEST',
        payload: {
          category: ctx.category || 'Handicrafts',
          budget: ctx.budgetMax ? String(ctx.budgetMax) : (ctx.budgetMin ? String(ctx.budgetMin) : ''),
          pincode: ctx.location && /^\d{6}$/.test(ctx.location) ? ctx.location : '',
          requirement: [
            ctx.category ? `Handmade ${ctx.category}` : 'Bespoke handmade craft',
            ctx.occasion ? `for ${ctx.occasion}` : '',
          ]
            .filter(Boolean)
            .join(' '),
        },
        style: matchedProducts.length === 0 ? 'primary' : 'secondary',
      });

      return res.json({
        reply,
        context: ctx,
        products: matchedProducts.slice(0, 3).map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          category: p.category,
          sellerId: p.sellerId,
          seller: p.seller,
          occasion: p.occasion,
          deal: p.deal,
          imageUrl: p.imageUrl,
          availableQuantity: p.availableQuantity,
          stockStatus: p.availableQuantity <= 0 ? 'OUT_OF_STOCK' : p.availableQuantity <= 3 ? 'LOW_STOCK' : 'IN_STOCK',
        })),
        studios: matchedStudios.slice(0, 3),
        handoffs,
        quickReplies: [
          { label: '🔄 Change Category', action: 'ASK_CATEGORY' },
          { label: '💰 Change Budget', action: 'ASK_BUDGET' },
          { label: '📍 Check Another Location', action: 'ASK_LOCATION' },
          { label: '📦 My Orders', action: 'MY_ORDERS' },
        ],
      });
    };

    // 1) Greeting / Reset
    if (action === 'START') {
      const totalListings = products.length;
      const totalStudios = studioDirectory.length;
      return res.json({
        reply:
          `Namaste! I'm your Craft Marketplace Guide. We have ${totalListings} handcrafted pieces from ${totalStudios} verified studios across India.\n\nNot sure what to order yet? Tell me the occasion, craft, budget, or your pincode — or pick an option below:`,
        context: {},
        quickReplies: [
          { label: '🤷 Not sure — help me choose', action: 'ASK_OCCASION' },
          { label: '🏺 Browse by Craft Category', action: 'ASK_CATEGORY' },
          { label: '📍 Find Studios by Location', action: 'ASK_LOCATION' },
          { label: '✨ Request a Custom Piece', action: 'START_CUSTOM' },
          { label: '📦 Check My Orders', action: 'MY_ORDERS' },
        ],
      });
    }

    // 2) Guided Discovery Step 1: Occasion / Purpose
    if (action === 'ASK_OCCASION') {
      return res.json({
        reply: 'No worries at all — let us narrow it down in 2 quick taps! What are you shopping for today?',
        context: ctx,
        quickReplies: [
          { label: '🎁 Birthday / Personal Gift', action: 'PICK_OCCASION', payload: { occasion: 'Birthdays' } },
          { label: '🪔 Festival & Puja', action: 'PICK_OCCASION', payload: { occasion: 'Festivals' } },
          { label: '💍 Wedding & Bulk Favors', action: 'PICK_OCCASION', payload: { occasion: 'Weddings' } },
          { label: '🏡 Home & Cultural Decor', action: 'PICK_OCCASION', payload: { occasion: 'Cultural' } },
          { label: '✨ Something Custom-Made', action: 'START_CUSTOM' },
        ],
      });
    }

    // 3) Occasion Picked -> Show Live Category Supply
    if (action === 'PICK_OCCASION') {
      const occ = ctx.occasion || 'Cultural';
      const occNote: Record<string, string> = {
        Birthdays: 'Jewelry, Pottery, and Textiles are our top picks for memorable gifts.',
        Festivals: 'Metalcraft brass lamps, Woodwork temples, and Terracotta Pottery are festival favorites.',
        Weddings: 'Handloom Textiles, bespoke Handicrafts, and Brass Metalcraft work great for weddings & favors.',
        Cultural: 'Woodwork, Pottery, and Metalcraft bring timeless heritage warmth to any room.',
      };
      return res.json({
        reply:
          `Lovely! ${occNote[occ] || 'Here are our verified craft categories.'}\n\nWhich craft category catches your eye? (Showing live verified studio & listing counts):`,
        context: ctx,
        quickReplies: categoryQuickChips,
      });
    }

    // 4) Ask Category directly
    if (action === 'ASK_CATEGORY') {
      return res.json({
        reply: 'Which craft category would you like to explore? Each button shows live verified studios and ready crafts:',
        context: ctx,
        quickReplies: categoryQuickChips,
      });
    }

    // 5) Category Picked -> Report Supply + Ask Budget & Location (or recommend immediately if budget/loc already set)
    if (action === 'PICK_CATEGORY') {
      const catInfo = supply.find((s) => s.category.toLowerCase() === String(ctx.category || '').toLowerCase());
      if (ctx.budgetMax != null || ctx.budgetMin != null || ctx.location) {
        return buildRecommendationsResponse(
          `${ctx.category}: ${catInfo?.studioCount || 0} verified studio(s) and ${catInfo?.productCount || 0} ready craft(s) available.`
        );
      }
      return res.json({
        reply:
          `Great pick! We currently have ${catInfo?.studioCount || 0} verified studio(s) and ${catInfo?.productCount || 0} ready listing(s) in ${ctx.category}.\n\nWhat budget range works best for you? (Or type your city/6-digit pincode to find nearby studios)`,
        context: ctx,
        quickReplies: budgetQuickChips,
        handoffs: [
          {
            label: `Explore All ${ctx.category} Now →`,
            type: 'FILTER_CATALOG',
            payload: { category: ctx.category, occasion: ctx.occasion || null, search: '' },
            style: 'secondary',
          },
        ],
      });
    }

    // 6) Ask Budget / Budget Picked
    if (action === 'ASK_BUDGET') {
      return res.json({
        reply: 'Pick a budget range and I will match the best crafts for you:',
        context: ctx,
        quickReplies: budgetQuickChips,
      });
    }
    if (action === 'PICK_BUDGET') {
      return buildRecommendationsResponse();
    }

    // 7) Ask Location
    if (action === 'ASK_LOCATION') {
      const uniqueCities = Array.from(
        new Set(studioDirectory.map((s) => s.city.split(',')[0].trim()).filter(Boolean))
      ).slice(0, 4);
      const cityChips = uniqueCities.map((c) => ({
        label: `📍 ${c}`,
        action: 'PICK_LOCATION',
        payload: { location: c },
      }));
      return res.json({
        reply:
          `Type your city, state, or 6-digit pincode (e.g., 605001, Pondicherry, Jaipur, Kumbakonam) and I will tell you how many craft studios serve that location!\n\nOr tap one of our active studio hubs below:`,
        context: ctx,
        quickReplies: [
          ...cityChips,
          { label: '🏺 Browse All Categories', action: 'ASK_CATEGORY' },
        ],
      });
    }

    // 8) Location Picked
    if (action === 'PICK_LOCATION') {
      if (ctx.category) {
        return buildRecommendationsResponse();
      }
      const locNorm = normalizeCityAlias(String(ctx.location || ''));
      const isPin = /^\d{6}$/.test(locNorm);
      const localStudios = studioDirectory.filter((s) =>
        isPin
          ? s.pincode === locNorm || s.pincode.slice(0, 3) === locNorm.slice(0, 3)
          : normalizeCityAlias(s.city).includes(locNorm)
      );

      const localCats = Array.from(new Set(localStudios.flatMap((s) => s.craftCategories)));
      const reply =
        localStudios.length > 0
          ? `📍 ${ctx.location} is served directly by ${localStudios.length} verified craft studio(s)${localCats.length > 0 ? ` specializing in ${localCats.join(', ')}` : ''}, plus ${studioDirectory.length - localStudios.length} studios shipping nationwide!\n\nTap a studio below to view their profile & crafts, or choose a craft category:`
          : `📍 We don't have a workshop physically inside ${ctx.location} yet, but all ${studioDirectory.length} verified studios on Craft Marketplace ship nationwide to ${ctx.location}!\n\nWhich craft category are you looking for?`;

      return res.json({
        reply,
        context: ctx,
        studios: (localStudios.length > 0 ? localStudios : studioDirectory).slice(0, 3).map((s) => ({
          ...s,
          isLocalMatch: localStudios.some((l) => l.sellerId === s.sellerId),
        })),
        quickReplies: categoryQuickChips,
        handoffs: [
          {
            label: '+ Custom Request for ' + ctx.location + ' →',
            type: 'OPEN_CUSTOM_REQUEST',
            payload: {
              category: localCats[0] || 'Handicrafts',
              pincode: isPin ? String(ctx.location) : '',
              requirement: '',
            },
            style: 'secondary',
          },
        ],
      });
    }

    // 9) Start Custom Commission
    if (action === 'START_CUSTOM') {
      return res.json({
        reply:
          'Custom commissions let you describe your exact size, color, engraving, or bulk quantity — nearby verified studios then send you competitive quotes protected by escrow.\n\nTap below to open your custom brief (or pick a craft category first so I can pre-fill it):',
        context: ctx,
        handoffs: [
          {
            label: '+ Open Custom Request Form →',
            type: 'OPEN_CUSTOM_REQUEST',
            payload: {
              category: ctx.category || 'Handicrafts',
              budget: ctx.budgetMax ? String(ctx.budgetMax) : '',
              pincode: ctx.location && /^\d{6}$/.test(ctx.location) ? ctx.location : '',
              requirement: ctx.category ? `Custom ${ctx.category} piece` : '',
            },
            style: 'primary',
          },
        ],
        quickReplies: categoryQuickChips.slice(0, 4),
      });
    }

    // 10) Track Buyer Orders & Open Requests
    if (action === 'MY_ORDERS' || /(my order|track|status|delivery|shipment|where is my|my request|quote)/i.test(lower)) {
      const buyerOrders = orders.filter((o) => o.buyerId === buyerId);
      const buyerReqs = customRequests.filter((r) => r.buyerId === buyerId && r.status === 'OPEN_FOR_QUOTES');

      const orderLines = buyerOrders.slice(0, 4).map(
        (o) =>
          `• ${o.productName || o.request?.requirement || 'Custom Craft'} (₹${Number(o.totalAmount || 0).toLocaleString('en-IN')}) — ${o.orderStatus} · Shipment: ${o.shipmentStatus}${o.trackingNumber ? ` (${o.carrier || 'Courier'}: ${o.trackingNumber})` : ''}`
      );
      const reqLines = buyerReqs.slice(0, 3).map(
        (r) => `• "${r.requirement}" (${r.category}) — ${r.quotes?.length || 0} quote(s) received`
      );

      return res.json({
        reply:
          (buyerOrders.length > 0
            ? `You have ${buyerOrders.length} order(s):\n${orderLines.join('\n')}`
            : 'You have not placed any orders yet.') +
          (buyerReqs.length > 0
            ? `\n\nOpen Custom Requests (${buyerReqs.length}):\n${reqLines.join('\n')}`
            : ''),
        context: ctx,
        handoffs: [
          { label: 'Go to My Orders →', type: 'OPEN_BUYER_ORDERS', payload: {}, style: 'primary' },
        ],
        quickReplies: [
          { label: '🏺 Shop Another Craft', action: 'ASK_CATEGORY' },
          { label: '✨ New Custom Request', action: 'START_CUSTOM' },
        ],
      });
    }

    // 11) Free-text Buyer Query Handling (Strict App-Grounded)
    if (rawMessage) {
      // Check if user wants to order / buy / confused / greeting
      const isShoppingIntent =
        /(want to buy|want to order|looking for|need a|help me|confused|not sure|suggest|recommend|show me|browse|catalog|shop|price|cheap|deal|offer|coupon|studio|seller|artisan|custom|hello|hi|hey|namaste)/i.test(
          lower
        );

      // Direct product title or studio name search
      const directProducts = products.filter(
        (p) =>
          p.name.toLowerCase().includes(lower) ||
          (p.description || '').toLowerCase().includes(lower) ||
          p.seller.toLowerCase().includes(lower)
      );
      const directStudios = studioDirectory.filter((s) =>
        s.studioName.toLowerCase().includes(lower)
      );

      if (detectedCat || detectedOcc || detectedBudget || detectedLocation) {
        // If only location was given without category, show location studios + ask category
        if (detectedLocation && !ctx.category && !detectedBudget && !detectedOcc) {
          const locNorm = normalizeCityAlias(detectedLocation);
          const isPin = /^\d{6}$/.test(locNorm);
          const localStudios = studioDirectory.filter((s) =>
            isPin
              ? s.pincode === locNorm || s.pincode.slice(0, 3) === locNorm.slice(0, 3)
              : normalizeCityAlias(s.city).includes(locNorm)
          );
          const localCats = Array.from(new Set(localStudios.flatMap((s) => s.craftCategories)));
          return res.json({
            reply:
              localStudios.length > 0
                ? `📍 Found ${localStudios.length} craft studio(s) serving ${detectedLocation}${localCats.length > 0 ? ` (${localCats.join(', ')})` : ''}, plus ${studioDirectory.length - localStudios.length} shipping nationwide. Tap a studio to explore & buy, or pick a category below:`
                : `📍 Currently 0 studios are physically registered in ${detectedLocation}, but all ${studioDirectory.length} verified studios ship nationwide to ${detectedLocation}. Which craft category are you interested in?`,
            context: ctx,
            studios: (localStudios.length > 0 ? localStudios : studioDirectory).slice(0, 3).map((s) => ({
              ...s,
              isLocalMatch: localStudios.some((l) => l.sellerId === s.sellerId),
            })),
            quickReplies: categoryQuickChips,
          });
        }

        // If only occasion was given without category, guide to category
        if (detectedOcc && !ctx.category && !detectedBudget && !detectedLocation) {
          return res.json({
            reply: `Got it — shopping for ${detectedOcc}! Which craft category would you like to explore? (Showing live verified studios & products):`,
            context: ctx,
            quickReplies: categoryQuickChips,
          });
        }

        // Otherwise we have enough criteria -> show tailored product + studio recommendations!
        return buildRecommendationsResponse();
      }

      if (directProducts.length > 0 || directStudios.length > 0) {
        return res.json({
          reply: `I found ${directProducts.length} matching craft(s) and ${directStudios.length} matching studio(s) for "${rawMessage}":`,
          context: ctx,
          products: directProducts.slice(0, 3).map((p) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            category: p.category,
            sellerId: p.sellerId,
            seller: p.seller,
            occasion: p.occasion,
            deal: p.deal,
            imageUrl: p.imageUrl,
            availableQuantity: p.availableQuantity,
            stockStatus: p.availableQuantity <= 0 ? 'OUT_OF_STOCK' : p.availableQuantity <= 3 ? 'LOW_STOCK' : 'IN_STOCK',
          })),
          studios: directStudios.slice(0, 3),
          handoffs: [
            {
              label: `Search "${rawMessage}" in Catalog →`,
              type: 'FILTER_CATALOG',
              payload: { category: 'All', search: rawMessage },
              style: 'secondary',
            },
          ],
          quickReplies: [
            { label: '🏺 Browse Categories', action: 'ASK_CATEGORY' },
            { label: '✨ Custom Request', action: 'START_CUSTOM' },
          ],
        });
      }

      if (/(coupon|offer|discount|promo)/i.test(lower)) {
        const publicCoupons = coupons.filter(
          (c) => c.isActive && !c.isArchived && (c.approvalStatus || 'APPROVED') === 'APPROVED' && c.visibility === 'PUBLIC'
        );
        return res.json({
          reply:
            publicCoupons.length > 0
              ? `Active public offers you can apply at checkout:\n` +
                publicCoupons
                  .slice(0, 5)
                  .map(
                    (c) =>
                      `• Code ${c.code}: ${c.discountType === 'FLAT' ? '₹' + c.discountValue : c.discountValue + '%'} OFF — ${c.title || 'Marketplace Offer'}`
                  )
                  .join('\n')
              : 'There are no public coupon codes running right now, though studios may share private promo codes on custom quotes.',
          context: ctx,
          quickReplies: [
            { label: '🏺 Browse Crafts', action: 'ASK_CATEGORY' },
            { label: '🤷 Help Me Choose', action: 'ASK_OCCASION' },
          ],
        });
      }

      if (isShoppingIntent) {
        return res.json({
          reply:
            'I would love to help you find the exact handmade piece you need! Let us take it one easy step at a time — start by telling me the occasion, or pick a craft category below:',
          context: ctx,
          quickReplies: [
            { label: '🎁 Pick by Occasion / Gift', action: 'ASK_OCCASION' },
            { label: '🏺 Pick a Craft Category', action: 'ASK_CATEGORY' },
            { label: '📍 Check Studios Near Me', action: 'ASK_LOCATION' },
            { label: '✨ Post a Custom Request', action: 'START_CUSTOM' },
          ],
        });
      }

      // Strict off-topic guardrail for Buyer
      return res.json({
        reply:
          'I am your Craft Marketplace guide, so I can only assist with discovering handmade crafts, checking verified studios by category or city/pincode, starting a custom commission, or tracking your orders.\n\nWould you like help picking a craft today?',
        context: ctx,
        quickReplies: [
          { label: '🤷 Help Me Choose a Craft', action: 'ASK_OCCASION' },
          { label: '🏺 Browse by Category', action: 'ASK_CATEGORY' },
          { label: '📍 Studios by Location', action: 'ASK_LOCATION' },
          { label: '📦 Check My Orders', action: 'MY_ORDERS' },
        ],
      });
    }

    return res.json({
      reply: 'How can I help you explore Craft Marketplace today?',
      context: ctx,
      quickReplies: [
        { label: '🤷 Not sure — help me choose', action: 'ASK_OCCASION' },
        { label: '🏺 Browse by Category', action: 'ASK_CATEGORY' },
        { label: '📍 Find Studios Near Me', action: 'ASK_LOCATION' },
      ],
    });
  } catch (error: any) {
    console.error('Assistant query error:', error);
    res.status(500).json({ error: 'Assistant could not process request.' });
  }
});
// === CRAFT ASSISTANT ENDPOINT END ===


// ----------------------------------------------------------------------------
// PASS A: CATEGORY RETURN & PACKING POLICIES + MEDIA EVIDENCE VAULT
// ----------------------------------------------------------------------------
const DEFAULT_CATEGORY_POLICIES = [
  {
    category: 'Pottery',
    returnWindowDays: 3,
    allowReturn: true,
    allowReplacement: true,
    allowChangedMind: false,
    allowNoReturnFragile: true,
    allowPartialRefund: true,
    requireBuyerClaimMedia: true,
    requireSellerPackingProof: true,
    returnShippingPaidBy: 'ARTISAN',
    maxReplacementsPerOrder: 1,
    sellerResponseSlaHours: 48,
    packingVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    packingTutorialTitle: 'Double-Box Cushioning for Terracotta & Ceramic Pottery',
    packingChecklistJson: JSON.stringify([
      'Wrap each piece in 2+ layers of bubble wrap with sealed seams',
      'Add corrugated or foam dividers so items cannot touch walls',
      'Perform a gentle no-rattle shake test before taping',
      'Capture clear pre-dispatch photo/video evidence inside the box',
    ]),
    requirePackingTutorialAck: true,
    isActive: true,
  },
  {
    category: 'Jewelry',
    returnWindowDays: 5,
    allowReturn: true,
    allowReplacement: true,
    allowChangedMind: false,
    allowNoReturnFragile: false,
    allowPartialRefund: true,
    requireBuyerClaimMedia: true,
    requireSellerPackingProof: true,
    returnShippingPaidBy: 'ARTISAN',
    maxReplacementsPerOrder: 1,
    sellerResponseSlaHours: 48,
    packingVideoUrl: '',
    packingTutorialTitle: 'Tamper-Evident Pouch & Box Packing for Handcrafted Jewelry',
    packingChecklistJson: JSON.stringify([
      'Place piece inside anti-tarnish zip pouch and padded jewelry box',
      'Seal outer mailer with tamper-evident tape across all flaps',
      'Record close-up of clasp/stone finish prior to sealing',
    ]),
    requirePackingTutorialAck: false,
    isActive: true,
  },
  {
    category: 'Textiles',
    returnWindowDays: 7,
    allowReturn: true,
    allowReplacement: true,
    allowChangedMind: true,
    allowNoReturnFragile: false,
    allowPartialRefund: true,
    requireBuyerClaimMedia: true,
    requireSellerPackingProof: false,
    returnShippingPaidBy: 'BUYER',
    maxReplacementsPerOrder: 1,
    sellerResponseSlaHours: 48,
    packingVideoUrl: '',
    packingTutorialTitle: 'Moisture-Safe Folding & Weave Protection for Handloom Textiles',
    packingChecklistJson: JSON.stringify([
      'Fold along natural weave lines with acid-free tissue paper',
      'Seal inside a moisture-proof poly sleeve before outer box',
      'Keep original tags/labels intact for return eligibility',
    ]),
    requirePackingTutorialAck: false,
    isActive: true,
  },
  {
    category: 'Metalcraft',
    returnWindowDays: 5,
    allowReturn: true,
    allowReplacement: true,
    allowChangedMind: false,
    allowNoReturnFragile: false,
    allowPartialRefund: true,
    requireBuyerClaimMedia: true,
    requireSellerPackingProof: true,
    returnShippingPaidBy: 'ARTISAN',
    maxReplacementsPerOrder: 1,
    sellerResponseSlaHours: 48,
    packingVideoUrl: '',
    packingTutorialTitle: 'Edge & Corner Guard Packing for Brass & Bronze Crafts',
    packingChecklistJson: JSON.stringify([
      'Pad sharp edges and raised motifs with thick foam/bubble wrap',
      'Use heavy-duty corrugated board to prevent corner dents',
      'Photograph finish and weight/dimensions before dispatch',
    ]),
    requirePackingTutorialAck: true,
    isActive: true,
  },
  {
    category: 'Woodwork',
    returnWindowDays: 5,
    allowReturn: true,
    allowReplacement: true,
    allowChangedMind: false,
    allowNoReturnFragile: false,
    allowPartialRefund: true,
    requireBuyerClaimMedia: true,
    requireSellerPackingProof: true,
    returnShippingPaidBy: 'ARTISAN',
    maxReplacementsPerOrder: 1,
    sellerResponseSlaHours: 48,
    packingVideoUrl: '',
    packingTutorialTitle: 'Surface & Joint Protection for Hand-Carved Woodwork',
    packingChecklistJson: JSON.stringify([
      'Protect polished wood grain with soft paper + bubble wrap',
      'Reinforce protruding handles or carvings with extra void fill',
      'Keep away from damp floors prior to courier pickup',
    ]),
    requirePackingTutorialAck: false,
    isActive: true,
  },
  {
    category: 'Handicrafts',
    returnWindowDays: 5,
    allowReturn: true,
    allowReplacement: true,
    allowChangedMind: false,
    allowNoReturnFragile: true,
    allowPartialRefund: true,
    requireBuyerClaimMedia: true,
    requireSellerPackingProof: true,
    returnShippingPaidBy: 'ARTISAN',
    maxReplacementsPerOrder: 1,
    sellerResponseSlaHours: 48,
    packingVideoUrl: '',
    packingTutorialTitle: 'Safe Packaging Standards for Regional & Mixed Handicrafts',
    packingChecklistJson: JSON.stringify([
      'Cushion all delicate projections with bubble or corrugated wrap',
      'Fill empty voids so the craft cannot shift inside the carton',
      'Upload pre-dispatch packing proof before marking shipped',
    ]),
    requirePackingTutorialAck: false,
    isActive: true,
  },
];

async function ensureDefaultReturnPolicies() {
  const db = prisma as any;
  if (!db.categoryReturnPolicy) return [];
  const existing = await db.categoryReturnPolicy.findMany({ orderBy: { category: 'asc' } });
  if (existing.length === 0) {
    for (const pol of DEFAULT_CATEGORY_POLICIES) {
      await db.categoryReturnPolicy.upsert({
        where: { category: pol.category },
        update: {},
        create: pol,
      });
    }
    return db.categoryReturnPolicy.findMany({ orderBy: { category: 'asc' } });
  }
  return existing;
}

app.get('/api/return-policies', async (_req: Request, res: Response) => {
  try {
    const policies = await ensureDefaultReturnPolicies();
    res.json({ policies });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load return policies' });
  }
});

app.put('/api/return-policies/:category', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const rawCat = decodeURIComponent(String(req.params.category || '')).trim();
    if (!rawCat) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const b = req.body || {};
    const checklistArray = Array.isArray(b.packingChecklist)
      ? b.packingChecklist.map((s: any) => String(s).trim()).filter(Boolean)
      : typeof b.packingChecklistJson === 'string'
      ? b.packingChecklistJson
      : undefined;

    const dataPayload: any = {
      returnWindowDays: Math.max(1, Math.min(30, Math.floor(Number(b.returnWindowDays ?? 5)))),
      allowReturn: b.allowReturn !== undefined ? Boolean(b.allowReturn) : true,
      allowReplacement: b.allowReplacement !== undefined ? Boolean(b.allowReplacement) : true,
      allowChangedMind: b.allowChangedMind !== undefined ? Boolean(b.allowChangedMind) : false,
      allowNoReturnFragile: b.allowNoReturnFragile !== undefined ? Boolean(b.allowNoReturnFragile) : true,
      allowPartialRefund: b.allowPartialRefund !== undefined ? Boolean(b.allowPartialRefund) : true,
      requireBuyerClaimMedia: b.requireBuyerClaimMedia !== undefined ? Boolean(b.requireBuyerClaimMedia) : true,
      requireSellerPackingProof: b.requireSellerPackingProof !== undefined ? Boolean(b.requireSellerPackingProof) : true,
      returnShippingPaidBy: ['ARTISAN', 'BUYER', 'PLATFORM'].includes(String(b.returnShippingPaidBy || '').toUpperCase())
        ? String(b.returnShippingPaidBy).toUpperCase()
        : 'ARTISAN',
      defectShippingPaidBy: ['ARTISAN', 'PLATFORM'].includes(String(b.defectShippingPaidBy || '').toUpperCase())
        ? String(b.defectShippingPaidBy).toUpperCase()
        : 'ARTISAN',
      remorseShippingPaidBy: ['BUYER', 'PLATFORM'].includes(String(b.remorseShippingPaidBy || '').toUpperCase())
        ? String(b.remorseShippingPaidBy).toUpperCase()
        : 'BUYER',
      autoEscalateOnSlaBreach:
        b.autoEscalateOnSlaBreach !== undefined ? Boolean(b.autoEscalateOnSlaBreach) : true,
      maxReplacementsPerOrder: Math.max(0, Math.min(5, Math.floor(Number(b.maxReplacementsPerOrder ?? 1)))),
      sellerResponseSlaHours: Math.max(12, Math.min(168, Math.floor(Number(b.sellerResponseSlaHours ?? 48)))),
      packingVideoUrl: b.packingVideoUrl !== undefined ? String(b.packingVideoUrl || '').trim() : '',
      packingTutorialTitle: b.packingTutorialTitle !== undefined ? String(b.packingTutorialTitle || '').trim() : '',
      requirePackingTutorialAck:
        b.requirePackingTutorialAck !== undefined ? Boolean(b.requirePackingTutorialAck) : false,
      isActive: b.isActive !== undefined ? Boolean(b.isActive) : true,
    };

    if (checklistArray !== undefined) {
      dataPayload.packingChecklistJson =
        typeof checklistArray === 'string' ? checklistArray : JSON.stringify(checklistArray);
    }

    const policy = await db.categoryReturnPolicy.upsert({
      where: { category: rawCat },
      update: dataPayload,
      create: { category: rawCat, ...dataPayload },
    });

    res.json({ policy });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to save return policy' });
  }
});

app.post('/api/evidence/upload', upload.single('media'), async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const b = req.body || {};
    const orderId = String(b.orderId || '').trim();
    const stage = String(b.stage || 'BUYER_CLAIM').trim().toUpperCase();
    const uploadedByRole = String(b.uploadedByRole || 'BUYER').trim().toUpperCase();

    if (!orderId) {
      return res.status(400).json({ error: 'orderId is required' });
    }

    const uploadedFile = req.file;
    if (uploadedFile && uploadedFile.originalname && !path.extname(uploadedFile.filename)) {
      const origExt = path.extname(uploadedFile.originalname).toLowerCase();
      if (origExt && /^\.[a-z0-9]{1,6}$/.test(origExt)) {
        const oldPath = uploadedFile.path;
        const newFilename = `${uploadedFile.filename}${origExt}`;
        const newPath = path.join(path.dirname(oldPath), newFilename);
        try {
          fs.renameSync(oldPath, newPath);
          uploadedFile.filename = newFilename;
          uploadedFile.path = newPath;
        } catch {}
      }
    }
    const mediaUrl = uploadedFile
      ? `http://localhost:5000/uploads/${uploadedFile.filename}`
      : String(b.mediaUrl || '').trim();

    if (!mediaUrl) {
      return res.status(400).json({ error: 'Provide a media file or mediaUrl' });
    }

    const isVideo =
      (uploadedFile?.mimetype && uploadedFile.mimetype.startsWith('video/')) ||
      /\.(mp4|mov|webm|m4v)(\?|$)/i.test(mediaUrl) ||
      String(b.mediaType || '').toUpperCase() === 'VIDEO';

    const evidence = await db.orderEvidence.create({
      data: {
        orderId,
        returnRequestId: b.returnRequestId ? String(b.returnRequestId).trim() : null,
        stage,
        uploadedByRole,
        uploadedById: b.uploadedById ? String(b.uploadedById).trim() : null,
        mediaType: isVideo ? 'VIDEO' : 'IMAGE',
        mediaUrl,
        caption: b.caption ? String(b.caption).trim() : null,
      },
    });

    /* NOTIF_V2_EVIDENCE */
    if (orderId) {
      const ordRec = await (prisma as any).order.findUnique({ where: { id: String(orderId) } }).catch(() => null);
      if (ordRec) {
        if (stage === 'PRE_DISPATCH') {
          await emitRoleNotification({
            recipientRole: 'BUYER',
            recipientId: ordRec.buyerId,
            type: 'ORDER',
            title: '📦 Pre-Dispatch Packing Proof Added',
            message: `Artisan archived pre-dispatch packing proof for Order #${String(orderId).slice(-8)}.`,
            referenceId: orderId,
          });
        } else {
          await emitRoleNotification({
            recipientRole: 'SELLER',
            recipientId: ordRec.sellerId || ordRec.artisanId,
            type: 'DISPUTE',
            title: '📷 Buyer Attached Claim Proof',
            message: `Buyer uploaded photo/video evidence for Order #${String(orderId).slice(-8)}.`,
            referenceId: orderId,
          });
        }
      }
    }
    res.json({ evidence });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to store evidence media' });
  }
});

app.get('/api/orders/:id/evidence', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const evidence = await db.orderEvidence.findMany({
      where: { orderId: String(req.params.id) },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ evidence });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load order evidence' });
  }
});


// ----------------------------------------------------------------------------
// PASS B1: RETURN & REPLACEMENT LIFECYCLE + LOGISTICS WEBHOOK API
// ----------------------------------------------------------------------------
const DEFECT_REASON_CODES = new Set([
  'DAMAGED_IN_TRANSIT',
  'DEFECTIVE_QUALITY',
  'WRONG_ITEM',
  'NOT_AS_DESCRIBED',
  'LATE_DELIVERY',
]);

app.get('/api/return-requests', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const where: any = {};
    if (req.query.buyerId) where.buyerId = String(req.query.buyerId);
    if (req.query.sellerId) where.sellerId = String(req.query.sellerId);
    if (req.query.orderId) where.orderId = String(req.query.orderId);
    if (req.query.status) where.status = String(req.query.status);

    const requests = await db.returnRequest.findMany({
      where,
      include: {
        order: true,
        policy: true,
        evidenceItems: { orderBy: { createdAt: 'desc' } },
        shipments: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ returnRequests: requests });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load return requests' });
  }
});

// 1. BUYER RAISES RETURN OR REPLACEMENT
app.post('/api/orders/:id/return-request', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const orderId = String(req.params.id);
    const b = req.body || {};
    const requestType = String(b.requestType || 'RETURN').toUpperCase() === 'REPLACEMENT' ? 'REPLACEMENT' : 'RETURN';
    const reasonCode = String(b.reasonCode || 'DAMAGED_IN_TRANSIT').toUpperCase();
    const buyerNote = String(b.buyerNote || '').trim();
    const category = String(b.category || 'Handicrafts').trim();

    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const policies = await ensureDefaultReturnPolicies();
    const policy =
      policies.find((p: any) => p.category.toLowerCase() === category.toLowerCase()) || policies[0] || null;

    const isDefectClaim = DEFECT_REASON_CODES.has(reasonCode);

    // Legal guardrail: Defect/Damaged/Wrong/Late is ALWAYS protected; Change-of-mind is policy-gated
    if (!isDefectClaim) {
      if (order.orderType === 'CUSTOM') {
        return res.status(400).json({
          error: 'Custom commissions only qualify for damaged, defective, wrong, or late delivery claims.',
        });
      }
      if (policy && !policy.allowChangedMind) {
        return res.status(400).json({
          error: `Change-of-mind returns are not enabled for ${policy.category}. Damaged/defective items remain protected.`,
        });
      }
    }

    // Check replacement cap
    if (requestType === 'REPLACEMENT') {
      if (policy && !policy.allowReplacement) {
        return res.status(400).json({ error: `Replacements are disabled for ${policy.category}; please request a Return.` });
      }
      const existingReplacements = await db.returnRequest.count({
        where: { orderId, requestType: 'REPLACEMENT' },
      });
      const maxRep = policy?.maxReplacementsPerOrder ?? 1;
      if (existingReplacements >= maxRep) {
        return res.status(400).json({
          error: `Replacement limit (${maxRep}) reached for this order. Please request a Return or escalate to Admin.`,
        });
      }
    }

    const returnReq = await db.returnRequest.create({
      data: {
        orderId,
        policyId: policy?.id || null,
        buyerId: String(order.buyerId || ''),
        sellerId: String(order.sellerId || order.artisanId || ""),
        requestType,
        status: 'REQUESTED',
        reasonCode,
        buyerNote: buyerNote || null,
      },
    });

    // Optional inline evidence URLs
    if (Array.isArray(b.evidenceUrls)) {
      for (const url of b.evidenceUrls) {
        const cleanUrl = String(url || '').trim();
        if (!cleanUrl) continue;
        await db.orderEvidence.create({
          data: {
            orderId,
            returnRequestId: returnReq.id,
            stage: 'BUYER_CLAIM',
            uploadedByRole: 'BUYER',
            uploadedById: order.buyerId,
            mediaType: /\.(mp4|mov|webm|m4v)(\?|$)/i.test(cleanUrl) ? 'VIDEO' : 'IMAGE',
            mediaUrl: cleanUrl,
            caption: buyerNote || reasonCode,
          },
        });
      }
    }

    // Freeze escrow while return/replacement is active
    await db.order.update({
      where: { id: orderId },
      data: { paymentStatus: 'PAYMENT_HELD' },
    });

    const fullReq = await db.returnRequest.findUnique({
      where: { id: returnReq.id },
      include: { evidenceItems: true, shipments: true, order: true },
    });
    /* NOTIF_V2_RETURN_CREATED */
    await emitRoleNotification({
      recipientRole: 'SELLER',
      recipientId: (order as any).sellerId || (order as any).artisanId,
      type: 'DISPUTE',
      title: `↩️ New ${requestType} Claim`,
      message: `Buyer requested a ${String(requestType).toLowerCase()} on Order #${String(orderId).slice(-8)} (${reasonCode}). Escrow is frozen pending your triage.`,
      referenceId: orderId,
    });
    await emitRoleNotification({
      recipientRole: 'BUYER',
      recipientId: (order as any).buyerId,
      type: 'ESCROW',
      title: `🛡️ ${requestType} Claim Submitted`,
      message: `Escrow frozen on Order #${String(orderId).slice(-8)} while the artisan reviews your claim.`,
      referenceId: orderId,
    });
    res.json({ returnRequest: fullReq });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to create return/replacement request' });
  }
});

// 2. ARTISAN / SELLER TRIAGE
app.post('/api/return-requests/:id/seller-triage', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const id = String(req.params.id);
    const b = req.body || {};
    const action = String(b.action || '').toUpperCase();
    const sellerNote = String(b.sellerNote || '').trim();

    const existing = await db.returnRequest.findUnique({ where: { id }, include: { order: true } });
    if (!existing) return res.status(404).json({ error: 'Return request not found' });

    let updateData: any = {
      sellerNote: sellerNote || existing.sellerNote,
      sellerRespondedAt: new Date(),
    };

    if (action === 'APPROVE_RETURN') {
      const preferNoReturn = Boolean(b.preferNoReturn);
      updateData.preferNoReturn = preferNoReturn;
      updateData.status = preferNoReturn ? 'REFUNDED' : 'APPROVED_RETURN';
      if (preferNoReturn) {
        updateData.resolvedAt = new Date();
        await db.order.update({
          where: { id: existing.orderId },
          data: { paymentStatus: 'REFUNDED', orderStatus: 'REFUNDED' },
        });
      }
    } else if (action === 'APPROVE_REPLACEMENT') {
      updateData.preferNoReturn = Boolean(b.preferNoReturn);
      updateData.remakeEtaDays = b.remakeEtaDays !== undefined ? Math.max(0, Math.floor(Number(b.remakeEtaDays))) : 0;
      updateData.status = 'APPROVED_REPLACEMENT';
    } else if (action === 'OFFER_PARTIAL_REFUND') {
      const amt = Number(b.partialRefundAmount || 0);
      if (amt <= 0) return res.status(400).json({ error: 'partialRefundAmount must be greater than 0' });
      updateData.partialRefundAmount = amt;
      updateData.status = 'PARTIAL_OFFERED';
    } else if (action === 'CONTEST') {
      updateData.status = 'ESCALATED_ADMIN';
      await db.order.update({
        where: { id: existing.orderId },
        data: { orderStatus: 'DISPUTED', paymentStatus: 'PAYMENT_HELD', disputeReason: existing.buyerNote || existing.reasonCode || 'Escalated return/replacement claim' },
      });
    } else {
      return res.status(400).json({ error: 'Invalid triage action' });
    }

    const updated = await db.returnRequest.update({
      where: { id },
      data: updateData,
      include: { order: true, evidenceItems: true, shipments: true },
    });
    /* NOTIF_V2_SELLER_TRIAGE */
    const triageMsgs: Record<string, string> = {
      APPROVE_RETURN: 'Artisan approved your return — please log reverse pickup.',
      APPROVE_REPLACEMENT: 'Artisan approved a replacement craft for your order.',
      OFFER_PARTIAL_REFUND: 'Artisan offered a partial refund so you can keep the craft.',
      CONTEST: 'Artisan contested the claim and escalated it to Admin Mediation.',
    };
    await emitRoleNotification({
      recipientRole: 'BUYER',
      recipientId: existing.buyerId,
      type: action === 'OFFER_PARTIAL_REFUND' ? 'ESCROW' : 'DISPUTE',
      title: `↩️ Return Update: ${String(action).replace(/_/g, ' ')}`,
      message: `Order #${String(existing.orderId).slice(-8)}: ${triageMsgs[action] || 'Claim status updated.'}`,
      referenceId: existing.orderId,
    });
    if (action === 'CONTEST') {
      await emitRoleNotification({
        recipientRole: 'ADMIN',
        type: 'DISPUTE',
        title: '🚨 Escalated Return Dispute',
        message: `Artisan contested ${existing.requestType} on Order #${String(existing.orderId).slice(-8)}. Review PRE_DISPATCH vs BUYER_CLAIM evidence.`,
        referenceId: existing.orderId,
      });
    }
    res.json({ returnRequest: updated });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to process seller triage' });
  }
});

// 3. BUYER FOLLOW-UP ACTIONS (PARTIAL OFFER, REVERSE TRACKING, CONFIRM REPLACEMENT, ESCALATE)
app.post('/api/return-requests/:id/buyer-response', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const id = String(req.params.id);
    const b = req.body || {};
    const action = String(b.action || '').toUpperCase();

    const existing = await db.returnRequest.findUnique({ where: { id }, include: { order: true } });
    if (!existing) return res.status(404).json({ error: 'Return request not found' });

    let updateData: any = {};

    if (action === 'ACCEPT_PARTIAL') {
      updateData = { status: 'COMPLETED', resolvedAt: new Date() };
      await db.order.update({
        where: { id: existing.orderId },
        data: { paymentStatus: 'RELEASED', orderStatus: 'DELIVERED' },
      });
    } else if (action === 'REJECT_PARTIAL' || action === 'ESCALATE_ADMIN') {
      updateData = { status: 'ESCALATED_ADMIN', buyerNote: b.buyerNote ? String(b.buyerNote) : existing.buyerNote };
      await db.order.update({
        where: { id: existing.orderId },
        data: { orderStatus: 'DISPUTED', paymentStatus: 'PAYMENT_HELD', disputeReason: existing.buyerNote || existing.reasonCode || 'Escalated return/replacement claim' },
      });
    } else if (action === 'LOG_RETURN_SHIPMENT') {
      updateData = {
        status: 'RETURN_IN_TRANSIT',
        returnCourier: String(b.returnCourier || 'Partner Courier').trim(),
        returnTrackingId: String(b.returnTrackingId || '').trim(),
      };
    } else if (action === 'CONFIRM_REPLACEMENT_RECEIVED') {
      updateData = { status: 'COMPLETED', resolvedAt: new Date() };
      await db.order.update({
        where: { id: existing.orderId },
        data: { paymentStatus: 'RELEASED', orderStatus: 'DELIVERED' },
      });
    } else {
      return res.status(400).json({ error: 'Invalid buyer action' });
    }

    const updated = await db.returnRequest.update({
      where: { id },
      data: updateData,
      include: { order: true, evidenceItems: true, shipments: true },
    });
    /* NOTIF_V2_BUYER_RESPONSE */
    const buyerMsgs: Record<string, string> = {
      ACCEPT_PARTIAL: 'Buyer accepted your partial refund offer.',
      REJECT_PARTIAL: 'Buyer rejected the partial refund offer and escalated to Admin.',
      LOG_RETURN_SHIPMENT: 'Buyer logged reverse return shipment pickup.',
      CONFIRM_REPLACEMENT_RECEIVED: 'Buyer confirmed replacement received — escrow released.',
      ESCALATE_ADMIN: 'Buyer escalated the claim to Admin Mediation.',
    };
    await emitRoleNotification({
      recipientRole: 'SELLER',
      recipientId: existing.sellerId,
      type: 'DISPUTE',
      title: `↩️ Buyer Update: ${String(action).replace(/_/g, ' ')}`,
      message: `Order #${String(existing.orderId).slice(-8)}: ${buyerMsgs[action] || 'Buyer responded to claim.'}`,
      referenceId: existing.orderId,
    });
    if (action === 'ESCALATE_ADMIN' || action === 'REJECT_PARTIAL') {
      await emitRoleNotification({
        recipientRole: 'ADMIN',
        type: 'DISPUTE',
        title: '🚨 Buyer Escalated Claim',
        message: `Buyer escalated Order #${String(existing.orderId).slice(-8)} (${String(action).replace(/_/g, ' ')}) to Admin Mediation.`,
        referenceId: existing.orderId,
      });
    }
    res.json({ returnRequest: updated });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to process buyer response' });
  }
});

// 4. ARTISAN RETURN INSPECTION / REPLACEMENT DISPATCH
app.post('/api/return-requests/:id/seller-fulfill', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const id = String(req.params.id);
    const b = req.body || {};
    const action = String(b.action || '').toUpperCase();

    const existing = await db.returnRequest.findUnique({ where: { id }, include: { order: true } });
    if (!existing) return res.status(404).json({ error: 'Return request not found' });

    let updateData: any = {};

    if (action === 'CONFIRM_RETURN_REFUND') {
      const restock = Boolean(b.restockCatalogItem);
      updateData = {
        status: 'REFUNDED',
        restockCatalogItem: restock,
        resolvedAt: new Date(),
      };
      await db.order.update({
        where: { id: existing.orderId },
        data: { paymentStatus: 'REFUNDED', orderStatus: 'REFUNDED' },
      });
      if (restock && existing.order?.productId) {
        await db.product.update({
          where: { id: existing.order.productId },
          data: { availableQuantity: { increment: 1 } },
        }).catch(() => {});
      }
    } else if (action === 'DISPATCH_REPLACEMENT') {
      const courier = String(b.replacementCourier || 'Partner Courier').trim();
      const trackingId = String(b.replacementTrackingId || `REP-${Date.now().toString().slice(-6)}`).trim();
      updateData = {
        status: 'REPLACEMENT_SHIPPED',
        replacementCourier: courier,
        replacementTrackingId: trackingId,
      };
      await db.shipment.create({
        data: {
          orderId: existing.orderId,
          returnRequestId: existing.id,
          direction: 'REPLACEMENT',
          provider: courier,
          awbNumber: trackingId,
          status: 'IN_TRANSIT',
          trackingEventsJson: JSON.stringify([{ status: 'PICKED_UP', at: new Date().toISOString(), note: 'Replacement dispatched by artisan' }]),
        },
      });
    } else if (action === 'CONTEST_RETURN') {
      updateData = {
        status: 'ESCALATED_ADMIN',
        sellerNote: String(b.sellerNote || 'Returned item failed inspection').trim(),
      };
      await db.order.update({
        where: { id: existing.orderId },
        data: { orderStatus: 'DISPUTED', paymentStatus: 'PAYMENT_HELD', disputeReason: existing.buyerNote || existing.reasonCode || 'Escalated return/replacement claim' },
      });
    } else {
      return res.status(400).json({ error: 'Invalid seller fulfill action' });
    }

    const updated = await db.returnRequest.update({
      where: { id },
      data: updateData,
      include: { order: true, evidenceItems: true, shipments: true },
    });
    /* NOTIF_V2_SELLER_FULFILL */
    const fulfillMsgs: Record<string, string> = {
      CONFIRM_RETURN_REFUND: 'Artisan confirmed return receipt and issued your refund.',
      DISPATCH_REPLACEMENT: 'Artisan dispatched your replacement craft.',
      CONTEST_RETURN: 'Artisan contested the returned condition and escalated to Admin.',
    };
    await emitRoleNotification({
      recipientRole: 'BUYER',
      recipientId: existing.buyerId,
      type: action === 'CONFIRM_RETURN_REFUND' ? 'ESCROW' : 'ORDER',
      title: `↩️ Claim Update: ${String(action).replace(/_/g, ' ')}`,
      message: `Order #${String(existing.orderId).slice(-8)}: ${fulfillMsgs[action] || 'Updated by artisan.'}`,
      referenceId: existing.orderId,
    });
    if (action === 'CONTEST_RETURN') {
      await emitRoleNotification({
        recipientRole: 'ADMIN',
        type: 'DISPUTE',
        title: '🚨 Returned Item Contested',
        message: `Artisan contested returned craft on Order #${String(existing.orderId).slice(-8)}.`,
        referenceId: existing.orderId,
      });
    }
    res.json({ returnRequest: updated });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to update return fulfillment' });
  }
});

// 5. ADMIN MEDIATION FOR ESCALATED RETURN / REPLACEMENT
app.post('/api/admin/return-requests/:id/resolve', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const id = String(req.params.id);
    const b = req.body || {};
    const resolution = String(b.resolution || '').toUpperCase();
    const adminNote = String(b.adminNote || '').trim();

    const existing = await db.returnRequest.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Return request not found' });

    let status = 'COMPLETED';
    let orderPaymentStatus = 'RELEASED';
    let orderStatus = 'DELIVERED';

    if (resolution === 'FULL_REFUND') {
      status = 'REFUNDED';
      orderPaymentStatus = 'REFUNDED';
      orderStatus = 'REFUNDED';
    } else if (resolution === 'PARTIAL_REFUND') {
      status = 'COMPLETED';
      orderPaymentStatus = 'RELEASED';
      orderStatus = 'DELIVERED';
    } else if (resolution === 'RELEASE_SELLER') {
      status = 'REJECTED';
      orderPaymentStatus = 'RELEASED';
      orderStatus = 'DELIVERED';
    } else {
      return res.status(400).json({ error: 'Resolution must be FULL_REFUND, PARTIAL_REFUND, or RELEASE_SELLER' });
    }

    await db.order.update({
      where: { id: existing.orderId },
      data: { paymentStatus: orderPaymentStatus, orderStatus },
    });

    const updated = await db.returnRequest.update({
      where: { id },
      data: {
        status,
        adminNote: adminNote || null,
        partialRefundAmount:
          resolution === 'PARTIAL_REFUND' && b.partialRefundAmount
            ? Number(b.partialRefundAmount)
            : existing.partialRefundAmount,
        resolvedAt: new Date(),
      },
      include: { order: true, evidenceItems: true, shipments: true },
    });
    /* NOTIF_V2_ADMIN_RESOLVE */
    await emitRoleNotification({
      recipientRole: 'BUYER',
      recipientId: existing.buyerId,
      type: 'ESCROW',
      title: '⚖️ Admin Resolved Return Case',
      message: `Order #${String(existing.orderId).slice(-8)} resolved by Admin: ${String(resolution).replace(/_/g, ' ')}.`,
      referenceId: existing.orderId,
    });
    await emitRoleNotification({
      recipientRole: 'SELLER',
      recipientId: existing.sellerId,
      type: 'ESCROW',
      title: '⚖️ Admin Resolved Return Case',
      message: `Order #${String(existing.orderId).slice(-8)} resolved by Admin: ${String(resolution).replace(/_/g, ' ')}.`,
      referenceId: existing.orderId,
    });
    res.json({ returnRequest: updated });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to resolve return request' });
  }
});

// 6. OUTBOUND SHIPMENT DISPATCH & INBOUND LOGISTICS WEBHOOK
app.post('/api/shipments/dispatch', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const b = req.body || {};
    const orderId = String(b.orderId || '').trim();
    if (!orderId) return res.status(400).json({ error: 'orderId is required' });

    const direction = ['FORWARD', 'REVERSE_RETURN', 'REPLACEMENT'].includes(String(b.direction || '').toUpperCase())
      ? String(b.direction).toUpperCase()
      : 'FORWARD';
    const provider = String(b.provider || 'DELHIVERY_SANDBOX').trim();
    const awbNumber = String(b.awbNumber || `AWB${Date.now().toString().slice(-8)}`).trim();

    const shipment = await db.shipment.create({
      data: {
        orderId,
        returnRequestId: b.returnRequestId ? String(b.returnRequestId) : null,
        direction,
        provider,
        awbNumber,
        labelUrl: `http://localhost:5000/api/shipments/${awbNumber}/label`,
        status: 'PENDING_PICKUP',
        trackingEventsJson: JSON.stringify([
          { status: 'PENDING_PICKUP', at: new Date().toISOString(), note: `Manifested with ${provider}` },
        ]),
      },
    });

    res.json({ shipment });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to dispatch shipment' });
  }
});

app.post('/api/webhooks/logistics/:provider', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const provider = String(req.params.provider || 'LOGISTICS').toUpperCase();
    const b = req.body || {};
    const awbNumber = String(b.awbNumber || '').trim();
    const status = String(b.status || 'IN_TRANSIT').toUpperCase();
    const note = String(b.note || `Scan received from ${provider}`).trim();

    if (!awbNumber) return res.status(400).json({ error: 'awbNumber is required' });

    const shipment = await db.shipment.findFirst({ where: { awbNumber } });
    if (!shipment) return res.status(404).json({ error: `No shipment found for AWB ${awbNumber}` });

    let events: any[] = [];
    try {
      events = JSON.parse(shipment.trackingEventsJson || '[]');
    } catch {
      events = [];
    }
    events.push({ status, at: new Date().toISOString(), note, provider });

    const updatedShipment = await db.shipment.update({
      where: { id: shipment.id },
      data: { status, trackingEventsJson: JSON.stringify(events) },
    });

    // Automated lifecycle hooks on DELIVERED
    if (status === 'DELIVERED') {
      if (shipment.direction === 'FORWARD') {
        await db.order.update({
          where: { id: shipment.orderId },
          data: { shipmentStatus: 'DELIVERED', orderStatus: 'DELIVERED' },
        }).catch(() => {});
      } else if (shipment.direction === 'REVERSE_RETURN' && shipment.returnRequestId) {
        await db.returnRequest.update({
          where: { id: shipment.returnRequestId },
          data: { status: 'RETURN_RECEIVED' },
        }).catch(() => {});
      }
    }

    /* NOTIF_V2_LOGISTICS */
    if (shipment?.orderId) {
      const ordRec = await (prisma as any).order.findUnique({ where: { id: String(shipment.orderId) } }).catch(() => null);
      if (ordRec) {
        await emitRoleNotification({
          recipientRole: 'BUYER',
          recipientId: ordRec.buyerId,
          type: 'ORDER',
          title: `🚚 Shipment ${normalizedStatus}`,
          message: `Tracking ${awbNumber} for Order #${String(shipment.orderId).slice(-8)} is now ${normalizedStatus}.`,
          referenceId: shipment.orderId,
        });
        if (normalizedStatus === 'DELIVERED') {
          await emitRoleNotification({
            recipientRole: 'SELLER',
            recipientId: ordRec.sellerId || ordRec.artisanId,
            type: 'ORDER',
            title: '📦 Order Delivered',
            message: `Order #${String(shipment.orderId).slice(-8)} (AWB ${awbNumber}) was marked DELIVERED.`,
            referenceId: shipment.orderId,
          });
        }
      }
    }
    res.json({ ok: true, shipment: updatedShipment });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Webhook processing failed' });
  }
});


// ----------------------------------------------------------------------------
// PASS C1: 24-HR HYPERLOCAL EXPRESS DELIVERY (20KM GPS + 60-MIN ARTISAN SLA)
// ----------------------------------------------------------------------------
const EXPRESS_ORDER_FIELDS = new Set(["id","orderType","requestId","quoteId","productId","productName","quantity","deliveryPincode","buyerId","sellerId","sellerName","totalAmount","orderStatus","productionStatus","paymentStatus","shipmentStatus","carrier","trackingNumber","escrowReleaseEligibleAt","disputeReason","disputedAt","createdAt","resolutionNotes","resolvedAt","resolvedByRole","disputeDecision","subtotalAmount","discountAmount","couponCode","couponFundedBy","platformSubsidyAmount","sellerDiscountAmount","artisanPayoutAmount","request","quote","couponRedemption","policySnapshotJson","express24h","fulfillmentMode","expressAckStatus","expressAckDeadlineAt","returnRequests","evidenceItems","shipments","isExpress24Hr","expressFulfillmentMode","expressStatus","expressSlaExpiresAt","expressDeadlineAt","expressDistanceKm","buyerLat","buyerLng","expressRejectionReason"]);

function parseExpressPrice(val: any): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val || '').replace(/[^0-9.]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function expressHaversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

// Auto-seed realistic demo GPS offsets around buyer's test coordinates if studios have no lat/lng yet
async function ensureStudioCoordinates(anchorLat: number, anchorLng: number) {
  const db = prisma as any;
  const users = await db.user.findMany();
  const demoOffsets = [
    { dLat: 0.028, dLng: 0.022, addr: 'Heritage Craft Lane, 3.8 km away', fee: 120 },
    { dLat: -0.065, dLng: 0.045, addr: 'Artisan Studio Cluster, 8.6 km away', fee: 150 },
    { dLat: 0.115, dLng: -0.055, addr: 'Old Town Guild Quarter, 14.1 km away', fee: 180 },
    { dLat: 0.36, dLng: 0.25, addr: 'Outstation Craft Hub (>40 km, outside 20 km zone)', fee: 250 },
  ];
  let idx = 0;
  for (const u of users) {
    if (u.studioLat === null || u.studioLat === undefined || u.studioLng === null || u.studioLng === undefined) {
      const off = demoOffsets[idx % demoOffsets.length];
      await db.user.update({
        where: { id: u.id },
        data: {
          studioLat: Number((anchorLat + off.dLat).toFixed(5)),
          studioLng: Number((anchorLng + off.dLng).toFixed(5)),
          studioAddress: u.studioAddress || off.addr,
          express24HrEnabled: u.express24HrEnabled ?? true,
          expressPickupEnabled: u.expressPickupEnabled ?? true,
          expressRadiusKm: u.expressRadiusKm ?? 20,
          expressDeliveryFee: u.expressDeliveryFee ?? off.fee,
        },
      }).catch(() => {});
      idx++;
    }
  }
}

// Sweep any express orders whose 60-min Artisan SLA expired -> auto-refund & restore stock
async function sweepExpiredExpressOrders() {
  const db = prisma as any;
  const now = new Date();
  const expired = await db.order.findMany({
    where: {
      isExpress24Hr: true,
      expressStatus: 'AWAITING_ARTISAN',
      expressSlaExpiresAt: { lte: now },
    },
  });
  for (const ord of expired) {
    const updatePayload: any = {
      expressStatus: 'EXPIRED_AUTO_REFUND',
      expressRejectionReason: 'Artisan did not respond within 60-minute Express SLA; auto-refunded.',
    };
    if (EXPRESS_ORDER_FIELDS.has('paymentStatus')) updatePayload.paymentStatus = 'REFUNDED';
    if (EXPRESS_ORDER_FIELDS.has('orderStatus')) updatePayload.orderStatus = 'REFUNDED';

    await db.order.update({ where: { id: ord.id }, data: updatePayload }).catch(() => {});
    /* NOTIF_V2_SWEEP */
    await emitRoleNotification({
      recipientRole: 'BUYER',
      recipientId: ord.buyerId,
      type: 'ESCROW',
      title: '💸 24-Hr Express Auto-Refunded (60m SLA)',
      message: `Studio did not accept Order #${String(ord.id).slice(-8)} within 60 mins; your escrow was refunded.`,
      referenceId: ord.id,
    });
    await emitRoleNotification({
      recipientRole: 'SELLER',
      recipientId: ord.sellerId || ord.artisanId,
      type: 'ORDER',
      title: '⏱ 60-Min Express SLA Expired',
      message: `Express Order #${String(ord.id).slice(-8)} expired and was auto-refunded.`,
      referenceId: ord.id,
    });
    if (ord.productId) {
      const qty = Number(ord.quantity || 1);
      await db.product.update({
        where: { id: ord.productId },
        data: { availableQuantity: { increment: qty } },
      }).catch(() => {});
    }
  }
  return expired.length;
}

// 1. BUYER: NEARBY 20KM IN-STOCK EXPRESS CATALOG
app.get('/api/express/nearby-catalog', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const lat = Number(req.query.lat ?? 11.9416);
    const lng = Number(req.query.lng ?? 79.8083);
    const radiusKm = Math.min(50, Math.max(1, Number(req.query.radiusKm ?? 20)));

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required' });
    }

    await ensureStudioCoordinates(lat, lng);

    const [products, users] = await Promise.all([
      db.product.findMany(),
      db.user.findMany(),
    ]);

    const userById = new Map<string, any>();
    for (const u of users) userById.set(String(u.id), u);

    const items: any[] = [];
    for (const prod of products) {
      const stock = Number(prod.availableQuantity ?? 0);
      const numericPrice = parseExpressPrice(prod.price);
      if (stock <= 0 || prod.expressEligible === false) continue;
      if (String(prod.type || '').toLowerCase().includes('custom') || numericPrice <= 0) continue;

      const sellerId = String(prod.sellerId || '');
      const seller = userById.get(sellerId);
      if (!seller || seller.express24HrEnabled === false) continue;
      if (seller.studioLat == null || seller.studioLng == null) continue;

      const distanceKm = expressHaversineKm(lat, lng, Number(seller.studioLat), Number(seller.studioLng));
      const maxAllowed = Math.min(radiusKm, Number(seller.expressRadiusKm || 20));
      if (distanceKm > maxAllowed) continue;

      items.push({
        ...prod,
        distanceKm,
        sellerName: seller.name || prod.sellerName || 'Local Artisan Studio',
        studioAddress: seller.studioAddress || 'Verified Local Craft Studio',
        studioLat: seller.studioLat,
        studioLng: seller.studioLng,
        expressPickupEnabled: seller.expressPickupEnabled !== false,
        expressDeliveryFee: Number(seller.expressDeliveryFee ?? 150),
        numericPrice,
        estimatedHours: distanceKm <= 6 ? 6 : distanceKm <= 12 ? 12 : 24,
      });
    }

    items.sort((a, b) => a.distanceKm - b.distanceKm);
    res.json({
      buyerLocation: { lat, lng },
      radiusKm,
      count: items.length,
      items,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load nearby express catalog' });
  }
});

// 2. SELLER: UPDATE STUDIO GPS & 24-HR EXPRESS SETTINGS
app.get('/api/seller/express-settings', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const sellerId = req.query.sellerId ? String(req.query.sellerId) : '';
    let seller = sellerId ? await db.user.findUnique({ where: { id: sellerId } }) : null;
    if (!seller) {
      seller = await db.user.findFirst({ where: { role: 'SELLER' } }).catch(() => null);
    }
    if (!seller) {
      seller = await db.user.findFirst();
    }
    if (!seller) return res.status(404).json({ error: 'No seller account found' });

    res.json({
      settings: {
        sellerId: seller.id,
        name: seller.name,
        studioLat: seller.studioLat ?? 11.9696,
        studioLng: seller.studioLng ?? 79.8303,
        studioAddress: seller.studioAddress || 'Heritage Craft Studio',
        express24HrEnabled: seller.express24HrEnabled !== false,
        expressPickupEnabled: seller.expressPickupEnabled !== false,
        expressRadiusKm: Number(seller.expressRadiusKm ?? 20),
        expressDeliveryFee: Number(seller.expressDeliveryFee ?? 150),
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load express settings' });
  }
});

app.put('/api/seller/express-settings', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const b = req.body || {};
    let seller = b.sellerId ? await db.user.findUnique({ where: { id: String(b.sellerId) } }) : null;
    if (!seller) seller = await db.user.findFirst({ where: { role: 'SELLER' } }).catch(() => null);
    if (!seller) seller = await db.user.findFirst();
    if (!seller) return res.status(404).json({ error: 'Seller not found' });

    const updated = await db.user.update({
      where: { id: seller.id },
      data: {
        studioLat: b.studioLat !== undefined ? Number(b.studioLat) : seller.studioLat,
        studioLng: b.studioLng !== undefined ? Number(b.studioLng) : seller.studioLng,
        studioAddress: b.studioAddress !== undefined ? String(b.studioAddress).trim() : seller.studioAddress,
        express24HrEnabled:
          b.express24HrEnabled !== undefined ? Boolean(b.express24HrEnabled) : seller.express24HrEnabled,
        expressPickupEnabled:
          b.expressPickupEnabled !== undefined ? Boolean(b.expressPickupEnabled) : seller.expressPickupEnabled,
        expressRadiusKm:
          b.expressRadiusKm !== undefined
            ? Math.min(20, Math.max(1, Number(b.expressRadiusKm)))
            : seller.expressRadiusKm,
        expressDeliveryFee:
          b.expressDeliveryFee !== undefined ? Math.max(0, Number(b.expressDeliveryFee)) : seller.expressDeliveryFee,
      },
    });

    res.json({ settings: updated });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to save express settings' });
  }
});

// 3. BUYER: PLACE 24-HR EXPRESS ORDER (STUDIO PICKUP OR LOCAL DELIVERY)
app.post('/api/orders/express', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const b = req.body || {};
    const productId = String(b.productId || '').trim();
    const quantity = Math.max(1, Math.floor(Number(b.quantity || 1)));
    const fulfillmentMode =
      String(b.expressFulfillmentMode || 'LOCAL_DELIVERY').toUpperCase() === 'STUDIO_PICKUP'
        ? 'STUDIO_PICKUP'
        : 'LOCAL_DELIVERY';
    const buyerLat = Number(b.buyerLat ?? 11.9416);
    const buyerLng = Number(b.buyerLng ?? 79.8083);

    if (!productId) return res.status(400).json({ error: 'productId is required' });

    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) return res.status(404).json({ error: 'Catalog item not found' });

    const currentStock = Number(product.availableQuantity ?? 0);
    if (currentStock < quantity) {
      return res.status(400).json({ error: `Only ${currentStock} left in stock for 24-Hr Express.` });
    }
    if (product.expressEligible === false) {
      return res.status(400).json({ error: 'This item is not eligible for 24-Hr Express.' });
    }

    const sellerId = String(product.sellerId || '');
    const seller = sellerId ? await db.user.findUnique({ where: { id: sellerId } }) : null;
    if (!seller || seller.express24HrEnabled === false) {
      return res.status(400).json({ error: 'This artisan studio is currently offline for 24-Hr Express.' });
    }
    if (fulfillmentMode === 'STUDIO_PICKUP' && seller.expressPickupEnabled === false) {
      return res.status(400).json({ error: 'Studio Pickup is disabled by this artisan; select 24-Hr Local Delivery.' });
    }

    const distanceKm =
      seller.studioLat != null && seller.studioLng != null
        ? expressHaversineKm(buyerLat, buyerLng, Number(seller.studioLat), Number(seller.studioLng))
        : 5.0;
    const maxRadius = Math.min(20, Number(seller.expressRadiusKm || 20));
    if (distanceKm > maxRadius) {
      return res.status(400).json({
        error: `Studio is ${distanceKm} km away (outside the ${maxRadius} km hyperlocal 24-Hr Express radius).`,
      });
    }

    let buyer = b.buyerId ? await db.user.findUnique({ where: { id: String(b.buyerId) } }) : null;
    if (!buyer) buyer = await db.user.findFirst({ where: { role: 'BUYER' } }).catch(() => null);
    if (!buyer) buyer = await db.user.findFirst();

    const deliveryFee = fulfillmentMode === 'LOCAL_DELIVERY' ? Number(seller.expressDeliveryFee ?? 150) : 0;
    const unitPrice = parseExpressPrice(product.price);
    if (unitPrice <= 0) {
      return res.status(400).json({ error: 'Only fixed-price in-stock catalog items qualify for 24-Hr Express.' });
    }
    const totalAmount = unitPrice * quantity + deliveryFee;

    const now = new Date();
    const slaExpiresAt = new Date(now.getTime() + 60 * 60 * 1000); // 60 minutes
    const deadlineAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours

    const orderData: any = {
      buyerId: buyer?.id || 'demo-buyer',
      sellerId: seller.id,
      isExpress24Hr: true,
      expressFulfillmentMode: fulfillmentMode,
      expressStatus: 'AWAITING_ARTISAN',
      expressSlaExpiresAt: slaExpiresAt,
      expressDeadlineAt: deadlineAt,
      expressDistanceKm: distanceKm,
      buyerLat,
      buyerLng,
    };

    if (EXPRESS_ORDER_FIELDS.has('productId')) orderData.productId = product.id;
    if (EXPRESS_ORDER_FIELDS.has('productName')) orderData.productName = String(product.name || 'Handcrafted Item');
    if (EXPRESS_ORDER_FIELDS.has('title')) orderData.title = String(product.name || 'Handcrafted Item');
    if (EXPRESS_ORDER_FIELDS.has('sellerName')) orderData.sellerName = seller.name || 'Local Artisan Studio';
    if (EXPRESS_ORDER_FIELDS.has('buyerName')) orderData.buyerName = buyer?.name || 'Local Buyer';
    if (EXPRESS_ORDER_FIELDS.has('quantity')) orderData.quantity = quantity;
    if (EXPRESS_ORDER_FIELDS.has('totalAmount')) orderData.totalAmount = totalAmount;
    if (EXPRESS_ORDER_FIELDS.has('amount')) orderData.amount = totalAmount;
    if (EXPRESS_ORDER_FIELDS.has('orderType')) orderData.orderType = 'CATALOG';
    if (EXPRESS_ORDER_FIELDS.has('paymentStatus')) orderData.paymentStatus = 'PAYMENT_HELD';
    if (EXPRESS_ORDER_FIELDS.has('orderStatus')) orderData.orderStatus = 'CONFIRMED';
    if (EXPRESS_ORDER_FIELDS.has('productionStatus')) orderData.productionStatus = 'CONFIRMED';
    if (EXPRESS_ORDER_FIELDS.has('shipmentStatus')) orderData.shipmentStatus = 'NOT_DISPATCHED';
    if (EXPRESS_ORDER_FIELDS.has('deliveryPincode')) orderData.deliveryPincode = String(b.pincode || '605001');
    if (EXPRESS_ORDER_FIELDS.has('pincode')) orderData.pincode = String(b.pincode || '605001');
    if (EXPRESS_ORDER_FIELDS.has('shippingPincode')) orderData.shippingPincode = String(b.pincode || '605001');
    if (EXPRESS_ORDER_FIELDS.has('shippingAddress')) {
      orderData.shippingAddress =
        fulfillmentMode === 'STUDIO_PICKUP'
          ? `Studio Pickup: ${seller.studioAddress || seller.name}`
          : String(b.deliveryAddress || 'Local 24-Hr Delivery Address');
    }

    orderData.giftWrap = Boolean(b.giftWrap);
    orderData.giftNote = b.giftNote ? String(b.giftNote).trim().slice(0, 300) : null;
    const order = await db.order.create({ data: orderData });

    // Reserve stock immediately
    await db.product.update({
      where: { id: product.id },
      data: { availableQuantity: { decrement: quantity } },
    }).catch(() => {});

    /* NOTIF_V2_EXPRESS_CREATED */
    const expItemName = String((product as any).name || (product as any).title || 'Craft Item');
    await emitRoleNotification({
      recipientRole: 'SELLER',
      recipientId: seller.id,
      type: 'ORDER',
      title: '⚡ Urgent 24-Hr Express Order (60m SLA)',
      message: `New ${fulfillmentMode === 'STUDIO_PICKUP' ? 'Studio Pickup' : '24-Hr Local Delivery'} order for ${expItemName} (×${quantity}, ${distanceKm} km). Accept within 60 mins.`,
      referenceId: order.id,
    });
    await emitRoleNotification({
      recipientRole: 'BUYER',
      recipientId: buyer?.id,
      type: 'ESCROW',
      title: '⚡ 24-Hr Express Order Placed',
      message: `${expItemName} booked via ${fulfillmentMode === 'STUDIO_PICKUP' ? 'Studio Pickup' : '24-Hr Local Delivery'}. Studio has 60 mins to accept.`,
      referenceId: order.id,
    });
    res.json({
      order,
      expressSummary: {
        fulfillmentMode,
        distanceKm,
        deliveryFee,
        slaExpiresAt,
        deadlineAt,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to place 24-Hr Express order' });
  }
});

// 4. LIST EXPRESS ORDERS (WITH LIVE 60-MIN SLA EXPIRY SWEEP)
app.get('/api/orders/express', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const autoExpiredCount = await sweepExpiredExpressOrders();

    const where: any = { isExpress24Hr: true };
    if (req.query.buyerId) where.buyerId = String(req.query.buyerId);
    if (req.query.sellerId) where.sellerId = String(req.query.sellerId);

    const orders = await db.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ autoExpiredCount, orders });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to fetch express orders' });
  }
});

// 5. ARTISAN 60-MIN ACCEPT / REJECT / FULFILLMENT PROGRESSION
app.post('/api/orders/:id/express-decision', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const orderId = String(req.params.id);
    const b = req.body || {};
    const action = String(b.action || '').toUpperCase();

    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order || !order.isExpress24Hr) {
      return res.status(404).json({ error: 'Express order not found' });
    }

    const updateData: any = {};
    let nearbyAlternatives: any[] = [];

    if (action === 'ACCEPT') {
      if (order.expressStatus !== 'AWAITING_ARTISAN') {
        return res.status(400).json({ error: `Cannot accept order in state ${order.expressStatus}` });
      }
      if (order.expressSlaExpiresAt && new Date(order.expressSlaExpiresAt) < new Date()) {
        await sweepExpiredExpressOrders();
        return res.status(400).json({ error: '60-minute Artisan SLA has expired; order was auto-refunded.' });
      }
      updateData.expressStatus = 'ACCEPTED';
      updateData.expressDeadlineAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      if (EXPRESS_ORDER_FIELDS.has('orderStatus')) updateData.orderStatus = 'IN_PRODUCTION';
    } else if (action === 'REJECT' || action === 'SIMULATE_SLA_EXPIRE') {
      const isTimeout = action === 'SIMULATE_SLA_EXPIRE';
      updateData.expressStatus = isTimeout ? 'EXPIRED_AUTO_REFUND' : 'REJECTED';
      updateData.expressRejectionReason = isTimeout
        ? '60-minute Express SLA elapsed — instant auto-refund issued.'
        : String(b.reason || 'Studio at capacity for 24-Hr Express — instant auto-refund issued.').trim();
      if (EXPRESS_ORDER_FIELDS.has('paymentStatus')) updateData.paymentStatus = 'REFUNDED';
      if (EXPRESS_ORDER_FIELDS.has('orderStatus')) updateData.orderStatus = 'REFUNDED';

      // Restore stock
      if (order.productId) {
        await db.product.update({
          where: { id: order.productId },
          data: { availableQuantity: { increment: Number(order.quantity || 1) } },
        }).catch(() => {});
      }

      // Suggest nearby in-stock studios within 20km for buyer fallback
      if (order.buyerLat != null && order.buyerLng != null) {
        const [products, users] = await Promise.all([db.product.findMany(), db.user.findMany()]);
        const userMap = new Map<string, any>(users.map((u: any) => [String(u.id), u]));
        nearbyAlternatives = products
          .filter((p: any) => String(p.sellerId) !== String(order.sellerId) && Number(p.availableQuantity ?? 0) > 0 && p.expressEligible !== false)
          .map((p: any) => {
            const s = userMap.get(String(p.sellerId));
            if (!s || s.studioLat == null || s.studioLng == null || s.express24HrEnabled === false) return null;
            const d = expressHaversineKm(Number(order.buyerLat), Number(order.buyerLng), Number(s.studioLat), Number(s.studioLng));
            return d <= 20 ? { id: p.id, title: p.name, price: p.price, sellerName: s.name, distanceKm: d } : null;
          })
          .filter(Boolean)
          .slice(0, 3);
      }
    } else if (action === 'READY_FOR_PICKUP') {
      updateData.expressStatus = 'READY_FOR_PICKUP';
      if (EXPRESS_ORDER_FIELDS.has('shipmentStatus')) updateData.shipmentStatus = 'READY_FOR_PICKUP';
    } else if (action === 'OUT_FOR_DELIVERY') {
      updateData.expressStatus = 'OUT_FOR_DELIVERY';
      if (EXPRESS_ORDER_FIELDS.has('shipmentStatus')) updateData.shipmentStatus = 'IN_TRANSIT';
    } else if (action === 'MARK_COMPLETED') {
      updateData.expressStatus = 'COMPLETED';
      if (EXPRESS_ORDER_FIELDS.has('shipmentStatus')) updateData.shipmentStatus = 'DELIVERED';
      if (EXPRESS_ORDER_FIELDS.has('orderStatus')) updateData.orderStatus = 'DELIVERED';
      if (EXPRESS_ORDER_FIELDS.has('paymentStatus')) updateData.paymentStatus = 'RELEASED';
    } else {
      return res.status(400).json({ error: 'Invalid express decision action' });
    }

    const updated = await db.order.update({
      where: { id: orderId },
      data: updateData,
    });

    /* NOTIF_V2_EXPRESS_DECISION */
    const expTitle = String((order as any).productName || (order as any).title || 'Express Craft');
    if (action === 'ACCEPT') {
      await emitRoleNotification({
        recipientRole: 'BUYER',
        recipientId: (order as any).buyerId,
        type: 'ORDER',
        title: '✅ 24-Hr Express Accepted',
        message: `Studio accepted ${expTitle} (#${String(orderId).slice(-8)}) and started 24-hr prep.`,
        referenceId: orderId,
      });
    } else if (action === 'REJECT' || action === 'SIMULATE_SLA_EXPIRE') {
      await emitRoleNotification({
        recipientRole: 'BUYER',
        recipientId: (order as any).buyerId,
        type: 'ESCROW',
        title: '💸 24-Hr Express Auto-Refunded',
        message: `${expTitle} (#${String(orderId).slice(-8)}) was ${action === 'SIMULATE_SLA_EXPIRE' ? 'auto-refunded after 60m SLA expired' : 'declined by studio — instant refund issued'}.`,
        referenceId: orderId,
      });
      if (action === 'SIMULATE_SLA_EXPIRE') {
        await emitRoleNotification({
          recipientRole: 'SELLER',
          recipientId: (order as any).sellerId || (order as any).artisanId,
          type: 'ORDER',
          title: '⏱ 60-Min Express SLA Expired',
          message: `Express Order #${String(orderId).slice(-8)} (${expTitle}) timed out and was auto-refunded.`,
          referenceId: orderId,
        });
      }
    } else if (action === 'READY_FOR_PICKUP') {
      await emitRoleNotification({
        recipientRole: 'BUYER',
        recipientId: (order as any).buyerId,
        type: 'ORDER',
        title: '📦 Ready for Studio Pickup!',
        message: `${expTitle} (#${String(orderId).slice(-8)}) is ready for collection at the artisan studio.`,
        referenceId: orderId,
      });
    } else if (action === 'OUT_FOR_DELIVERY') {
      await emitRoleNotification({
        recipientRole: 'BUYER',
        recipientId: (order as any).buyerId,
        type: 'ORDER',
        title: '🛵 Out for 24-Hr Local Delivery!',
        message: `${expTitle} (#${String(orderId).slice(-8)}) is on the way to your address.`,
        referenceId: orderId,
      });
    } else if (action === 'MARK_COMPLETED') {
      await emitRoleNotification({
        recipientRole: 'BUYER',
        recipientId: (order as any).buyerId,
        type: 'ESCROW',
        title: '✅ 24-Hr Express Completed',
        message: `Handover confirmed for ${expTitle} (#${String(orderId).slice(-8)}).`,
        referenceId: orderId,
      });
      await emitRoleNotification({
        recipientRole: 'SELLER',
        recipientId: (order as any).sellerId || (order as any).artisanId,
        type: 'ESCROW',
        title: '💰 Express Handover Complete & Escrow Released',
        message: `${expTitle} (#${String(orderId).slice(-8)}) completed and funds settled.`,
        referenceId: orderId,
      });
    }
    res.json({ order: updated, nearbyAlternatives });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to update express order status' });
  }
});


/* CROSS_ROLE_NOTIF_V2 */
app.delete('/api/notifications', async (req: Request, res: Response) => {
  try {
    const role = String(req.query.role || req.body?.role || '').toUpperCase();
    const userId = String(req.query.userId || req.body?.userId || '').trim();
    const where: any = {};
    if (role) where.recipientRole = role;
    if (userId) where.recipientId = userId;
    if (!where.recipientRole && !where.recipientId) {
      return res.status(400).json({ error: 'role or userId is required to clear notifications.' });
    }
    const result = await prisma.notification.deleteMany({ where });
    res.json({ deletedCount: result.count });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({ error: 'Failed to clear notifications.' });
  }
});

async function emitRoleNotification(params: {
  recipientRole: 'BUYER' | 'SELLER' | 'ADMIN';
  recipientId?: string | null;
  type: 'QUOTE' | 'ORDER' | 'ESCROW' | 'DISPUTE' | 'MODERATION' | 'MESSAGE';
  title: string;
  message: string;
  referenceId?: string | null;
}) {
  try {
    let targetId = params.recipientId ? String(params.recipientId).trim() : '';
    if (!targetId) {
      const db = prisma as any;
      const byRole = await db.user.findFirst({ where: { role: params.recipientRole } }).catch(() => null);
      targetId =
        byRole?.id ||
        (params.recipientRole === 'BUYER'
          ? 'buyer_test_01'
          : params.recipientRole === 'SELLER'
          ? 'seller_artisan_01'
          : 'admin_01');
    }
    await prisma.notification.create({
      data: {
        recipientId: targetId,
        recipientRole: params.recipientRole,
        type: params.type,
        title: params.title,
        message: params.message,
        referenceId: params.referenceId ? String(params.referenceId) : null,
      },
    });
  } catch (err) {
    console.error('[emitRoleNotification ERROR]:', err);
  }
}


// ----------------------------------------------------------------------------
// PRODUCT VIEW COUNTER (BUYER CLICKS -> SELLER LISTING ANALYTICS)
// ----------------------------------------------------------------------------
const productViewCooldown = new Map<string, number>();

app.post('/api/products/:id/view', async (req: Request, res: Response) => {
  try {
    const db = prisma as any;
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Product id is required' });

    const role = String(req.body?.role || 'BUYER').toUpperCase();
    const viewerId = String(req.body?.viewerId || req.body?.buyerId || req.ip || 'guest').trim();

    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    // Only count Buyer views (ignore Seller/Admin previews)
    if (role !== 'BUYER') {
      return res.json({ id, viewCount: Number(existing.viewCount || 0), incremented: false });
    }

    // 30-second per-viewer debounce prevents accidental double-tap / re-render inflation
    const dedupKey = `${id}:${viewerId}`;
    const now = Date.now();
    const lastSeen = productViewCooldown.get(dedupKey) || 0;
    if (now - lastSeen < 30_000) {
      return res.json({ id, viewCount: Number(existing.viewCount || 0), incremented: false });
    }
    productViewCooldown.set(dedupKey, now);

    const updated = await db.product.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    res.json({ id: updated.id, viewCount: Number(updated.viewCount || 0), incremented: true });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to record product view' });
  }
});

app.listen(PORT, () => {
  console.log(`Craft Marketplace backend running on http://localhost:${PORT}`);
});