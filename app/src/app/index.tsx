import * as ImagePicker from 'expo-image-picker';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import NotificationBell, { AppNotification } from '../components/NotificationBell';
import CraftAssistantWidget from '../components/CraftAssistantWidget';
import {
  SellerProfileEditor,
  ArtisanPublicProfileModal,
  uploadImageToBackend,
  CRAFT_CATEGORIES,
  captureCurrentGPS,
} from '../components/ArtisanStudioProfile';
import {
  BRAND,
  COLORS,
  FONTS,
  TYPOGRAPHY,
  RADIUS,
  SPACING,
  SHADOWS,
} from '../constants/brandTheme';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Image,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  Animated,
  useWindowDimensions,
} from 'react-native';

const API_BASE = 'http://localhost:5000';

const EVENTS = [
  { id: 'ev-1', title: 'Festivals of India', subtitle: 'Handcrafted Puja & Festive items', tag: 'Festivals' },
  { id: 'ev-2', title: 'Birthdays & Anniversaries', subtitle: 'Curated personalized gifts', tag: 'Birthdays' },
  { id: 'ev-3', title: 'Weddings & Celebrations', subtitle: 'Bulk favors & custom crafts', tag: 'Weddings' },
  { id: 'ev-4', title: 'Regional Cultural Crafts', subtitle: 'Authentic artisan items', tag: 'Cultural' },
];

const LISTING_CATEGORIES = ['Woodwork', 'Pottery', 'Textiles', 'Jewelry', 'Metalcraft', 'Handicrafts'];
const LISTING_OCCASIONS = ['Festivals', 'Birthdays', 'Weddings', 'Cultural'];
const LISTING_TYPES = ['Normal', 'Deals/Clearance', 'Custom Order'] as const;

const DEFAULT_CATEGORY_IMAGES: Record<string, any> = {
  jewelry: require('../assets/defaults/jewelry.jpg'),
  pottery: require('../assets/defaults/pottery.jpg'),
  textiles: require('../assets/defaults/textiles.jpg'),
  metalcraft: require('../assets/defaults/metalcraft.jpg'),
  woodwork: require('../assets/defaults/woodwork.jpg'),
  handicrafts: require('../assets/defaults/handicrafts.jpg'),
};

function getDefaultCraftImage(category?: string | null) {
  const c = String(category || '').toLowerCase().trim();
  if (c.includes('jewel') || c.includes('bead') || c.includes('ornament')) {
    return DEFAULT_CATEGORY_IMAGES.jewelry;
  }
  if (c.includes('pottery') || c.includes('clay') || c.includes('ceramic') || c.includes('terracotta')) {
    return DEFAULT_CATEGORY_IMAGES.pottery;
  }
  if (
    c.includes('textile') ||
    c.includes('fabric') ||
    c.includes('handloom') ||
    c.includes('embroider') ||
    c.includes('silk') ||
    c.includes('weave')
  ) {
    return DEFAULT_CATEGORY_IMAGES.textiles;
  }
  if (c.includes('metal') || c.includes('brass') || c.includes('copper') || c.includes('bronze') || c.includes('iron')) {
    return DEFAULT_CATEGORY_IMAGES.metalcraft;
  }
  if (c.includes('wood') || c.includes('carv') || c.includes('bamboo') || c.includes('cane')) {
    return DEFAULT_CATEGORY_IMAGES.woodwork;
  }
  return DEFAULT_CATEGORY_IMAGES.handicrafts;
}

interface CatalogProduct {
  id: string;
  name: string;
  price: string;
  sellerId?: string;
  seller: string;
  type: string;
  category: string;
  occasion?: string;
  deal?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  sellerAverageRating?: number;
  sellerReviewCount?: number;
  sellerPositiveReviews?: number;
  activeBookingsCount?: number;
  isPriceLocked?: boolean;
  totalQuantity?: number;
  availableQuantity?: number;
  bookedPercent?: number;
  stockStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'MADE_TO_ORDER';
  viewCount?: number;
}

const FALLBACK_ITEMS: CatalogProduct[] = [
  {
    id: 'prod-1',
    name: 'Hand-carved Wooden Temple',
    price: '₹4,500',
    sellerId: 'seller_artisan_01',
    seller: 'Jaipur Heritage Studio',
    type: 'Normal',
    category: 'Woodwork',
    occasion: 'Festivals',
    description: 'Hand-chiselled seasoned Sheesham wood home mandir with brass bell accents.',
  },
  {
    id: 'prod-2',
    name: 'Terracotta Festive Diyas (Pack of 6)',
    price: '₹349',
    sellerId: 'seller_artisan_01',
    seller: 'Clay Art Studio',
    type: 'Deals/Clearance',
    category: 'Pottery',
    occasion: 'Festivals',
    deal: '40% OFF',
    description: 'Kiln-fired river clay diyas hand-painted with earth mineral pigments.',
  },
  {
    id: 'prod-3',
    name: 'Customized Embroidered Nameplate',
    price: 'Get Quote',
    sellerId: 'seller_artisan_01',
    seller: 'Artisans Guild',
    type: 'Custom Order',
    category: 'Textiles',
    occasion: 'Weddings',
    description: 'Bespoke Zardozi and mirror-work textile nameplate tailored to your family name.',
  },
  {
    id: 'prod-4',
    name: 'Brass Vintage Oil Lamp',
    price: '₹1,299',
    sellerId: 'seller_artisan_01',
    seller: 'Heritage Metals',
    type: 'Normal',
    category: 'Metalcraft',
    occasion: 'Cultural',
    description: 'Sand-cast antique-finish brass diya sculpted using lost-wax temple casting.',
  },
];

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  createdAt: string;
}

interface CouponItem {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  fundedBy: 'PLATFORM' | 'SELLER' | 'CO_FUNDED';
  platformSharePercent: number;
  sellerId?: string | null;
  sellerName?: string | null;
  optedInSellerList?: string[];
  discountType: 'PERCENTAGE' | 'FLAT';
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue: number;
  applicableOrderTypes: 'CATALOG_ONLY' | 'CUSTOM_ONLY' | 'BOTH';
  allowOnClearance: boolean;
  firstOrderOnly: boolean;
  visibility: 'PUBLIC' | 'PRIVATE';
  usageLimit?: number | null;
  perBuyerLimit: number;
  usedCount: number;
  maxTotalSpend?: number | null;
  totalDiscountSpent: number;
  totalPlatformSubsidy: number;
  expiresAt?: string | null;
  isActive: boolean;
  isArchived?: boolean;
  approvalStatus?: 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED';
  proposalNotes?: string | null;
  adminReviewNotes?: string | null;
  isLockedForEdit?: boolean;
  createdByRole: string;
}

interface EligibleCouponItem extends CouponItem {
  eligible: boolean;
  ineligibleReason?: string | null;
  previewDiscount: number;
  previewPayable: number;
  previewPlatformSubsidy: number;
  previewSellerDiscount: number;
}

function parsePriceNumber(price: string): number {
  const cleaned = String(price || '').replace(/[^0-9.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

const sessionMarkedRequestViews = new Set<string>();

export default function App() {
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 960;
  const isWideGrid = windowWidth >= 1180;
  const [activeRole, setActiveRole] = useState<'buyer' | 'seller' | 'admin'>('buyer');
  const [buyerTab, setBuyerTab] = useState<'catalog' | 'requests' | 'orders'>('catalog');
  const [sellerSubTab, setSellerSubTab] = useState<'requests' | 'orders' | 'listings' | 'coupons' | 'profile'>('requests');
  const [activeStudioName, setActiveStudioName] = useState('Jaipur Heritage Studio');
  const [activeSellerId, setActiveSellerId] = useState('seller_artisan_01');
  const [artisanDirectory, setArtisanDirectory] = useState<any[]>([]);

  // Public Artisan Profile Modal State (Buyer View)
  const [viewingArtisanId, setViewingArtisanId] = useState<string | null>(null);
  const [viewingArtisanName, setViewingArtisanName] = useState<string>('');

  // Interactive Catalog & Direct Checkout State
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>(FALLBACK_ITEMS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedOccasion, setSelectedOccasion] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [checkoutQuantity, setCheckoutQuantity] = useState(1);
  const [checkoutPincode, setCheckoutPincode] = useState('');
  const [isPlacingDirectOrder, setIsPlacingDirectOrder] = useState(false);
  const [editingBudgetRequestId, setEditingBudgetRequestId] = useState<string | null>(null);
  const [editBudgetInput, setEditBudgetInput] = useState('');
  const [isUpdatingBudget, setIsUpdatingBudget] = useState(false);

  // Coupon State (Buyer Checkout + Custom Quote + Seller & Admin Portals)
  const [checkoutCouponInput, setCheckoutCouponInput] = useState('');
  const [appliedCheckoutCoupon, setAppliedCheckoutCoupon] = useState<any | null>(null);
  const [checkoutCouponError, setCheckoutCouponError] = useState<string | null>(null);
  const [eligibleCheckoutCoupons, setEligibleCheckoutCoupons] = useState<EligibleCouponItem[]>([]);
  const [isValidatingCheckoutCoupon, setIsValidatingCheckoutCoupon] = useState(false);

  const [quoteCouponInputs, setQuoteCouponInputs] = useState<Record<string, string>>({});
  const [appliedQuoteCoupons, setAppliedQuoteCoupons] = useState<Record<string, any>>({});
  const [quoteCouponErrors, setQuoteCouponErrors] = useState<Record<string, string | null>>({});
  const [eligibleQuoteCouponsByQuote, setEligibleQuoteCouponsByQuote] = useState<
    Record<string, EligibleCouponItem[]>
  >({});

  const [allCoupons, setAllCoupons] = useState<CouponItem[]>([]);
  const [sellerCoupons, setSellerCoupons] = useState<CouponItem[]>([]);
  const [adminCouponFilter, setAdminCouponFilter] = useState<'ALL' | 'PLATFORM' | 'CO_FUNDED' | 'SELLER'>('ALL');
  const [isSavingCoupon, setIsSavingCoupon] = useState(false);

  // Seller Studio Coupon / Co-Funded Pitch Form
  const [sFundingMode, setSFundingMode] = useState<'SELLER' | 'CO_FUNDED'>('SELLER');
  const [sRequestedPlatformShare, setSRequestedPlatformShare] = useState('50');
  const [sProposalNotes, setSProposalNotes] = useState('');
  const [reviewBudgetCaps, setReviewBudgetCaps] = useState<Record<string, string>>({});
  const [reviewNotesMap, setReviewNotesMap] = useState<Record<string, string>>({});
  const [sCouponCode, setSCouponCode] = useState('');
  const [sCouponTitle, setSCouponTitle] = useState('');
  const [sDiscountType, setSDiscountType] = useState<'PERCENTAGE' | 'FLAT'>('PERCENTAGE');
  const [sDiscountValue, setSDiscountValue] = useState('10');
  const [sMaxDiscount, setSMaxDiscount] = useState('300');
  const [sMinOrder, setSMinOrder] = useState('500');
  const [sUsageLimit, setSUsageLimit] = useState('50');
  const [sPerBuyerLimit, setSPerBuyerLimit] = useState('1');
  const [sVisibility, setSVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [sAllowClearance, setSAllowClearance] = useState(false);
  const [sExpiryDays, setSExpiryDays] = useState('30');

  // Admin Platform / Co-Funded Campaign Form
  const [aCouponCode, setACouponCode] = useState('');
  const [aCouponTitle, setACouponTitle] = useState('');
  const [aFundedBy, setAFundedBy] = useState<'PLATFORM' | 'CO_FUNDED'>('PLATFORM');
  const [aPlatformShare, setAPlatformShare] = useState('50');
  const [aDiscountType, setADiscountType] = useState<'PERCENTAGE' | 'FLAT'>('FLAT');
  const [aDiscountValue, setADiscountValue] = useState('200');
  const [aMaxDiscount, setAMaxDiscount] = useState('500');
  const [aMinOrder, setAMinOrder] = useState('1000');
  const [aOrderTypes, setAOrderTypes] = useState<'BOTH' | 'CATALOG_ONLY' | 'CUSTOM_ONLY'>('BOTH');
  const [aUsageLimit, setAUsageLimit] = useState('100');
  const [aPerBuyerLimit, setAPerBuyerLimit] = useState('1');
  const [aMaxTotalSpend, setAMaxTotalSpend] = useState('25000');
  const [aVisibility, setAVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [aAllowClearance, setAAllowClearance] = useState(false);
  const [aFirstOrderOnly, setAFirstOrderOnly] = useState(false);
  const [aExpiryDays, setAExpiryDays] = useState('30');

  // Seller "+ List New Craft" / Edit Listing Modal State
  const [isNewListingVisible, setNewListingVisible] = useState(false);
  const [editingSellerProductId, setEditingSellerProductId] = useState<string | null>(null);
  const [isEditingLockedProduct, setIsEditingLockedProduct] = useState(false);
  const [newCraftQuantity, setNewCraftQuantity] = useState('10');
  const [newCraftName, setNewCraftName] = useState('');
  const [newCraftPrice, setNewCraftPrice] = useState('');
  const [newCraftType, setNewCraftType] = useState<'Normal' | 'Deals/Clearance' | 'Custom Order'>('Normal');
  const [newCraftCategory, setNewCraftCategory] = useState('Woodwork');
  const [newCraftOccasion, setNewCraftOccasion] = useState('Festivals');
  const [newCraftDeal, setNewCraftDeal] = useState('');
  const [newCraftDesc, setNewCraftDesc] = useState('');
  const [newCraftImageUrl, setNewCraftImageUrl] = useState<string | null>(null);
  const [uploadingListingPhoto, setUploadingListingPhoto] = useState(false);
  const [isPublishingListing, setIsPublishingListing] = useState(false);

  // Admin State
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminProducts, setAdminProducts] = useState<CatalogProduct[]>([]);
  const [adminSection, setAdminSection] = useState<'users' | 'products' | 'disputes' | 'coupons' | 'policies'>('users');
  const [disputes, setDisputes] = useState<any[]>([]);
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editName, setEditName] = useState('');
  const [adminRoleFilter, setAdminRoleFilter] = useState<string>('ALL');
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'BUYER' | 'SELLER'>('BUYER');

  // Messaging State
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [chatVisible, setChatVisible] = useState(false);
  const [activeChatOrderId, setActiveChatOrderId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessageText, setNewMessageText] = useState('');

  // Review & Rating State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewedOrderIds, setReviewedOrderIds] = useState<string[]>([]);
  const [selectedOrderForReview, setSelectedOrderForReview] = useState<any>(null);

  // Dispute State (Buyer Raising Dispute)
  const [disputeOrderId, setDisputeOrderId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  // Mediation Modal State (Admin / Platform Resolution)
  const [mediationModalVisible, setMediationModalVisible] = useState(false);
  const [selectedDisputeOrder, setSelectedDisputeOrder] = useState<any>(null);
  const [mediationNotes, setMediationNotes] = useState('');
  const [resolvingAction, setResolvingAction] = useState<'REFUND_BUYER' | 'RELEASE_TO_SELLER' | null>(null);
  const [isSubmittingResolution, setIsSubmittingResolution] = useState(false);

  // Buyer Custom Form State
  const [isCustomModalVisible, setCustomModalVisible] = useState(false);
  const [craftRequirement, setCraftRequirement] = useState('');
  const [targetBudget, setTargetBudget] = useState('');
  const [deliveryPincode, setDeliveryPincode] = useState('');
  const [craftCategory, setCraftCategory] = useState<string>('Pottery');
  const [buyerGps, setBuyerGps] = useState<{ latitude: number; longitude: number } | null>(null);
  const [capturingBuyerGps, setCapturingBuyerGps] = useState(false);
  const [buyerGpsMsg, setBuyerGpsMsg] = useState<string | null>(null);
  const [expandingRequestId, setExpandingRequestId] = useState<string | null>(null);

  // Seller Dashboard State
  const [openRequests, setOpenRequests] = useState<any[]>([]);
  const [selectedRequestForQuote, setSelectedRequestForQuote] = useState<any | null>(null);
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteDays, setQuoteDays] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');

  // Shipping Modal State
  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [carrier, setCarrier] = useState('BlueDart / India Post');

  // Buyer Quotes Review State
  const [selectedBuyerRequestQuotes, setSelectedBuyerRequestQuotes] = useState<any[]>([]);
  const [activeInspectingRequest, setActiveInspectingRequest] = useState<any | null>(null);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const base = ['All', 'Handicrafts', 'Woodwork', 'Pottery', 'Textiles', 'Jewelry', 'Metalcraft'];
    const dynamic = catalogProducts
      .map((p) => p.category)
      .filter((c): c is string => Boolean(c) && !base.includes(c));
    return [...base, ...Array.from(new Set(dynamic)), 'Clearance'];
  }, [catalogProducts]);

  const filteredCatalogProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogProducts.filter((item) => {
      if (selectedCategory === 'Clearance') {
        if (item.type !== 'Deals/Clearance' && !item.deal) return false;
      } else if (selectedCategory !== 'All') {
        if ((item.category || '').toLowerCase() !== selectedCategory.toLowerCase()) return false;
      }

      if (selectedOccasion) {
        if ((item.occasion || '').toLowerCase() !== selectedOccasion.toLowerCase()) return false;
      }

      if (q) {
        const haystack = [
          item.name,
          item.seller,
          item.category,
          item.occasion,
          item.type,
          item.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [catalogProducts, searchQuery, selectedCategory, selectedOccasion]);

  const sellerListings = useMemo(() => {
    return catalogProducts.filter(
      (item) => (item.sellerId || 'seller_artisan_01') === activeSellerId
    );
  }, [catalogProducts, activeSellerId]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== 'All' || selectedOccasion !== null;

  const resetCatalogFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedOccasion(null);
  };

  const openArtisanProfile = (sellerId?: string, sellerName?: string) => {
    setViewingArtisanId(sellerId || 'seller_artisan_01');
    setViewingArtisanName(sellerName || 'Artisan Studio');
  };

    const recordProductView = async (productId: string) => {
    if (!productId || activeRole !== 'buyer') return;
    try {
      const resp = await fetch(`${API_BASE}/api/products/${productId}/view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'BUYER', viewerId: 'buyer_test_01' }),
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (typeof data?.viewCount === 'number') {
        const nextCount = data.viewCount;
        const applyViewCount = (prev: any[]) =>
          Array.isArray(prev)
            ? prev.map((p: any) => (String(p?.id) === String(productId) ? { ...p, viewCount: nextCount } : p))
            : prev;
        setCatalogProducts(applyViewCount);
        setAdminProducts(applyViewCount);
        setExpressCatalog(applyViewCount);
        setSelectedProduct((prev: any) =>
          prev && String(prev.id) === String(productId) ? { ...prev, viewCount: nextCount } : prev
        );
      }
    } catch {
      // ignore transient analytics error
    }
  };

const openProductDetail = (item: CatalogProduct) => {
    if (activeRole === 'buyer' && item?.id) {
      recordProductView(String(item.id));
    }
    setSelectedProduct(item);
    setCheckoutQuantity(1);
    setCheckoutPincode('');
  };

  const handlePlaceDirectOrder = async () => {
    if (!selectedProduct) return;

    const unitPrice = parsePriceNumber(selectedProduct.price);
    if (unitPrice <= 0) {
      alert('This item requires a custom artisan quote.');
      return;
    }

    const maxStock = Math.max(0, selectedProduct.availableQuantity ?? selectedProduct.totalQuantity ?? 10);
    if (maxStock <= 0) {
      alert('This handcrafted item is currently out of stock.');
      return;
    }
    if (checkoutQuantity > maxStock) {
      alert(`Only ${maxStock} unit(s) available in stock. Please choose a quantity up to ${maxStock}.`);
      setCheckoutQuantity(maxStock);
      return;
    }

    if (!checkoutPincode.trim() || checkoutPincode.trim().length < 6) {
      alert('Please enter a valid 6-digit delivery pincode.');
      return;
    }

    try {
      setIsPlacingDirectOrder(true);
      const res = await fetch('http://localhost:5000/api/orders/direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          sellerId: selectedProduct.sellerId || 'seller_artisan_01',
          sellerName: selectedProduct.seller,
          unitPrice,
          quantity: checkoutQuantity,
          deliveryPincode: checkoutPincode.trim(),
          buyerId: 'buyer_test_01',
          couponCode: appliedCheckoutCoupon?.coupon?.code || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const paidAmt = Number(data.order?.totalAmount ?? unitPrice * checkoutQuantity);
        const savedAmt = Number(data.order?.discountAmount ?? 0);
        alert(
          savedAmt > 0
            ? `Order confirmed! Saved ${BRAND.currencySymbol}${savedAmt.toLocaleString('en-IN')} with ${data.order.couponCode}. ${BRAND.currencySymbol}${paidAmt.toLocaleString('en-IN')} is safely locked in escrow until delivery.`
            : `Order confirmed! ${BRAND.currencySymbol}${paidAmt.toLocaleString('en-IN')} is safely locked in escrow until delivery.`
        );
        setSelectedProduct(null);
        setCheckoutQuantity(1);
        setCheckoutPincode('');
        setAppliedCheckoutCoupon(null);
        setCheckoutCouponInput('');
        setCheckoutCouponError(null);
        await fetchOrders();
        await fetchCatalogProducts();
        await fetchAllCoupons();
        await fetchSellerCoupons();
        setBuyerTab('orders');
      } else {
        alert(data.error || 'Could not place order.');
        await fetchCatalogProducts();
      }
    } catch (err) {
      alert('Network error placing direct order.');
    } finally {
      setIsPlacingDirectOrder(false);
    }
  };

  const handleStartCustomFromProduct = (item: CatalogProduct) => {
    setSelectedProduct(null);
    setCraftRequirement(`Custom order based on "${item.name}" by ${item.seller}: `);
    setCustomModalVisible(true);
  };

  const handlePickListingPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
    });
    if (result.canceled) return;

    setUploadingListingPhoto(true);
    const uploadedUrl = await uploadImageToBackend(result.assets[0].uri);
    setUploadingListingPhoto(false);

    if (uploadedUrl) {
      setNewCraftImageUrl(uploadedUrl);
    } else {
      alert('Failed to upload craft photo. Ensure backend server is running.');
    }
  };

  const resetListingForm = () => {
    setEditingSellerProductId(null);
    setIsEditingLockedProduct(false);
    setNewCraftName('');
    setNewCraftPrice('');
    setNewCraftQuantity('10');
    setNewCraftType('Normal');
    setNewCraftCategory('Woodwork');
    setNewCraftOccasion('Festivals');
    setNewCraftDeal('');
    setNewCraftDesc('');
    setNewCraftImageUrl(null);
  };

  const openCreateListingModal = () => {
    resetListingForm();
    setNewListingVisible(true);
  };

  const openEditListingModal = (item: CatalogProduct, forceClearance = false) => {
    const locked = Boolean(item.isPriceLocked);
    if (locked && forceClearance) {
      alert(
        'This craft has active booked order(s) in escrow. Price and clearance status cannot be modified until settlement.'
      );
      return;
    }
    setEditingSellerProductId(item.id);
    setIsEditingLockedProduct(locked);
    setNewCraftName(item.name || '');
    const numericPrice = parsePriceNumber(item.price);
    setNewCraftPrice(numericPrice > 0 ? String(numericPrice) : '');
    setNewCraftQuantity(String(item.availableQuantity ?? item.totalQuantity ?? 10));
    const resolvedType: 'Normal' | 'Deals/Clearance' | 'Custom Order' =
      forceClearance && !locked
        ? 'Deals/Clearance'
        : item.type === 'Deals/Clearance' || item.type === 'Custom Order'
        ? item.type
        : 'Normal';
    setNewCraftType(resolvedType);
    setNewCraftCategory(item.category || 'Woodwork');
    setNewCraftOccasion(item.occasion || 'Festivals');
    setNewCraftDeal(forceClearance && !locked ? item.deal || '30% OFF' : item.deal || '');
    setNewCraftDesc(item.description || '');
    setNewCraftImageUrl(item.imageUrl || null);
    setNewListingVisible(true);
  };

  const closeListingModal = () => {
    setNewListingVisible(false);
    resetListingForm();
  };

  const handleCreateSellerListing = async () => {
    if (!newCraftName.trim()) {
      alert('Please enter a craft title.');
      return;
    }
    if (newCraftType !== 'Custom Order' && parsePriceNumber(newCraftPrice) <= 0) {
      alert('Please enter a valid price in ₹.');
      return;
    }

    const isEditing = Boolean(editingSellerProductId);
    const parsedQty = Math.floor(Number(newCraftQuantity));
    if (newCraftType !== 'Custom Order') {
      if (!Number.isFinite(parsedQty) || (isEditing ? parsedQty < 0 : parsedQty < 1)) {
        alert(
          isEditing
            ? 'Please enter a valid available stock quantity (0 or more).'
            : 'Please enter a valid stock quantity (at least 1 unit).'
        );
        return;
      }
    }

    const endpoint = isEditing
      ? `http://localhost:5000/api/seller/products/${editingSellerProductId}`
      : 'http://localhost:5000/api/seller/products';

    try {
      setIsPublishingListing(true);
      const res = await fetch(endpoint, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCraftName.trim(),
          price: newCraftType === 'Custom Order' ? 'Get Quote' : newCraftPrice.trim(),
          sellerId: activeSellerId,
          seller: activeStudioName,
          type: newCraftType,
          category: newCraftCategory,
          occasion: newCraftOccasion,
          deal: newCraftType === 'Deals/Clearance' ? newCraftDeal.trim() || 'CLEARANCE' : null,
          description: newCraftDesc.trim(),
          imageUrl: newCraftImageUrl,
          ...(newCraftType !== 'Custom Order'
            ? isEditing
              ? { availableQuantity: parsedQty }
              : { totalQuantity: parsedQty }
            : {}),
        }),
      });

      if (res.ok) {
        alert(
          isEditing
            ? newCraftType === 'Deals/Clearance'
              ? 'Listing updated & moved to Clearance! Buyers can now see it under Clearance.'
              : 'Craft listing updated! Changes are live in the Buyer Catalog.'
            : 'New craft published! It is now live in the Buyer Catalog.'
        );
        closeListingModal();
        await fetchCatalogProducts();
        await fetchAdminProducts();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || (isEditing ? 'Could not update craft listing.' : 'Could not publish craft listing.'));
      }
    } catch (err) {
      alert(isEditing ? 'Network error updating craft listing.' : 'Network error publishing craft listing.');
    } finally {
      setIsPublishingListing(false);
    }
  };

  const handleDeleteSellerListing = async (productId: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/seller/products/${productId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await fetchCatalogProducts();
        await fetchAdminProducts();
      } else {
        alert('Failed to remove listing.');
      }
    } catch (err) {
      alert('Network error removing listing.');
    }
  };

  const fetchCatalogProducts = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/products');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setCatalogProducts(data);
        }
      }
    } catch (err) {
      console.error('Failed to fetch catalog products:', err);
    }
  };

  const fetchAdminProducts = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/products');
      if (res.ok) {
        const data = await res.json();
        setAdminProducts(data);
      }
    } catch (err) {
      console.error('Failed to load products for admin:', err);
    }
  };

  const handleAdminUpdateProduct = async () => {
    if (!editingProduct) return;
    try {
      const formattedPrice = editPrice.trim().startsWith(BRAND.currencySymbol)
        ? editPrice.trim()
        : `${BRAND.currencySymbol}${editPrice.trim()}`;

      const res = await fetch(`http://localhost:5000/api/admin/products/${editingProduct.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          price: formattedPrice,
          seller: editingProduct.seller,
        }),
      });

      if (res.ok) {
        alert('Product updated successfully! Reflected across marketplace.');
        setEditingProduct(null);
        fetchAdminProducts();
        fetchCatalogProducts();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to update product: ${errData.error || res.statusText}`);
      }
    } catch (error) {
      console.error('Error updating product:', error);
    }
  };

  const fetchDisputes = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/disputes');
      if (res.ok) {
        const data = await res.json();
        setDisputes(data);
      }
    } catch (err) {
      console.error('Failed to load disputes:', err);
    }
  };

  const handleResolveDispute = async (orderId: string, action: 'REFUND_BUYER' | 'RELEASE_SELLER') => {
    try {
      const note =
        action === 'REFUND_BUYER'
          ? 'Refund authorized by Admin after disparity review'
          : 'Escrow released to artisan upon proof validation';

      const res = await fetch(`http://localhost:5000/api/admin/disputes/${orderId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, resolutionNote: note }),
      });

      if (res.ok) {
        const data = await res.json();
        alert(data.message);
        setDisputes((prev) => prev.filter((d) => d.id !== orderId));
        fetchOrders();
      } else {
        alert('Failed to execute resolution.');
      }
    } catch (err) {
      console.error('Error resolving dispute:', err);
    }
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  const submitReview = async (orderId: string, artisanId: string) => {
    try {
      const response = await fetch('http://localhost:5000/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          rating: Math.min(5, Math.max(1, Number(rating) || 5)),
          comment: reviewComment,
          reviewerId: 'buyer_test_01',
          artisanId: artisanId || 'seller_artisan_01',
        }),
      });

      if (response.ok) {
        alert('Review submitted! Studio ratings and wave priority have been updated.');
        setReviewedOrderIds((prev) => (prev.includes(orderId) ? prev : [...prev, orderId]));
        setShowReviewModal(false);
        setRating(5);
        setReviewComment('');
        fetchOrders();
        fetchCatalogProducts();
        fetchArtisanDirectory();
      } else {
        const err = await response.json().catch(() => ({}));
        alert(err.error || 'Failed to submit review.');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
    }
  };

  const fetchMessages = async (orderId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/messages/${orderId}`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessageText.trim() && !selectedImage) return;

    try {
      const senderId = activeRole === 'buyer' ? 'buyer_test_01' : activeSellerId;
      const receiverId = activeRole === 'buyer' ? activeSellerId : 'buyer_test_01';

      const formData = new FormData();
      formData.append('orderId', activeChatOrderId!);
      formData.append('senderId', senderId);
      formData.append('receiverId', receiverId);
      formData.append('content', newMessageText.trim());

      if (selectedImage) {
        if (Platform.OS === 'web') {
          const response = await fetch(selectedImage);
          const blob = await response.blob();
          formData.append('photo', blob, `photo-${Date.now()}.jpg`);
        } else {
          const localUri = selectedImage;
          const filename = localUri.split('/').pop() || 'photo.jpg';
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : 'image/jpeg';

          formData.append('photo', {
            uri: localUri,
            name: filename,
            type,
          } as any);
        }
      }

      const response = await fetch('http://localhost:5000/api/messages', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setNewMessageText('');
        setSelectedImage(null);
        fetchMessages(activeChatOrderId!);
      } else {
        console.error('Failed to send message');
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const openChat = (orderId: string) => {
    setActiveChatOrderId(orderId);
    setChatVisible(true);
    fetchMessages(orderId);
  };

  const fetchArtisanDirectory = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/artisans');
      if (res.ok) {
        const data = await res.json();
        setArtisanDirectory(Array.isArray(data) ? data : []);
        const current = data.find((s: any) => s.sellerId === activeSellerId);
        if (current?.studioName) setActiveStudioName(current.studioName);
      }
    } catch (err) {
      console.log('Error fetching artisan directory', err);
    }
  };

  const fetchOpenRequests = async () => {
    try {
      const url =
        activeRole === 'seller'
          ? `http://localhost:5000/api/custom-requests?sellerId=${encodeURIComponent(activeSellerId)}`
          : 'http://localhost:5000/api/custom-requests';
      const res = await fetch(url);
      const data = await res.json();
      setOpenRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log('Error fetching requests', err);
    }
  };

  const fetchOrders = async () => {
    try {
      const url =
        activeRole === 'seller'
          ? `http://localhost:5000/api/orders?sellerId=${encodeURIComponent(activeSellerId)}`
          : 'http://localhost:5000/api/orders';
      const res = await fetch(url);
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setActiveOrders(list);
      const reviewedFromDb = list.filter((o: any) => o.hasReview).map((o: any) => o.id);
      setReviewedOrderIds(reviewedFromDb);
    } catch (err) {
      console.log('Error fetching orders', err);
    }
  };

  const fetchAdminUsers = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setAdminUsers(data);
      }
    } catch (error) {
      console.error('Failed to load admin users:', error);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        fetchAdminUsers();
      }
    } catch (error) {
      console.error('Error toggling user status:', error);
    }
  };

  const handleCreateUser = async () => {
    if (!newUserName.trim() || !newUserEmail.trim()) {
      alert('Please enter both name and email.');
      return;
    }
    try {
      const res = await fetch('http://localhost:5000/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          role: newUserRole,
        }),
      });
      if (res.ok) {
        setNewUserName('');
        setNewUserEmail('');
        fetchAdminUsers();
        alert('User created successfully.');
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to create user');
      }
    } catch (error) {
      console.error('Error creating user:', error);
    }
  };

  const handleUpdateRequestBudget = async (reqItem: any) => {
    const parsed = Math.round(parsePriceNumber(editBudgetInput));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      alert('Please enter a valid budget greater than ₹0.');
      return;
    }

    try {
      setIsUpdatingBudget(true);
      const res = await fetch(`http://localhost:5000/api/custom-requests/${reqItem.id}/budget`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budget: String(parsed),
          buyerId: 'buyer_test_01',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.direction === 'INCREASED') {
          if (data.notificationCapReached) {
            alert(
              `Budget updated to ${BRAND.currencySymbol}${parsed.toLocaleString('en-IN')}. (Re-notification cap of 3 reached for this request.)`
            );
          } else if (data.notifiedSellerCount > 0) {
            alert(
              `Budget raised to ${BRAND.currencySymbol}${parsed.toLocaleString('en-IN')}! Notified ${data.notifiedSellerCount} studio(s) who viewed this request.`
            );
          } else {
            alert(
              `Budget raised to ${BRAND.currencySymbol}${parsed.toLocaleString('en-IN')}! No studios have viewed this request yet — incoming studios will see your updated offer.`
            );
          }
        } else {
          alert(
            `Budget revised to ${BRAND.currencySymbol}${parsed.toLocaleString('en-IN')} silently. Existing artisan quotes remain unchanged.`
          );
        }
        setEditingBudgetRequestId(null);
        setEditBudgetInput('');
        await fetchOpenRequests();
      } else {
        alert(data.error || 'Failed to update budget.');
      }
    } catch {
      alert('Network error updating budget.');
    } finally {
      setIsUpdatingBudget(false);
    }
  };

  // Record seller views automatically when a studio views Open Requests
  useEffect(() => {
    if (activeRole !== 'seller' || sellerSubTab !== 'requests' || openRequests.length === 0) {
      return;
    }
    const unrecordedIds = openRequests
      .filter((r: any) => {
        if (r.status !== 'OPEN_FOR_QUOTES') return false;
        const cacheKey = `${activeSellerId}:${r.id}`;
        if (sessionMarkedRequestViews.has(cacheKey)) return false;
        const alreadyInDb = Array.isArray(r.viewedSellerIds) && r.viewedSellerIds.includes(activeSellerId);
        if (alreadyInDb) {
          sessionMarkedRequestViews.add(cacheKey);
          return false;
        }
        return true;
      })
      .map((r: any) => r.id);

    if (unrecordedIds.length === 0) return;
    unrecordedIds.forEach((id: string) => sessionMarkedRequestViews.add(`${activeSellerId}:${id}`));

    fetch('http://localhost:5000/api/custom-requests/mark-viewed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sellerId: activeSellerId, requestIds: unrecordedIds }),
    }).catch(() => {
      // Allow retry on next view if request failed
      unrecordedIds.forEach((id: string) => sessionMarkedRequestViews.delete(`${activeSellerId}:${id}`));
    });
  }, [activeRole, sellerSubTab, activeSellerId, openRequests]);

  const [purposeBannerIdx, setPurposeBannerIdx] = useState(0);
  const purposeFadeAnim = useRef(new Animated.Value(1)).current;

  const purposeBannerItems = useMemo(() => {
    const slides: Array<{
      id: string;
      badge: string;
      message: string;
      bg: string;
      badgeBg: string;
      badgeText: string;
      ctaLabel?: string;
      onCta?: () => void;
    }> = [
      {
        id: 'direct-artisan',
        badge: 'DIRECT TO STUDIO',
        message: 'Handcrafted directly by verified Indian artisans — fair studio payouts, zero middlemen.',
        bg: COLORS.surfaceWarm,
        badgeBg: COLORS.primarySoft,
        badgeText: COLORS.primary,
      },
      {
        id: 'escrow-safe',
        badge: 'ESCROW PROTECTED',
        message: 'Every order stays protected in escrow until you receive & confirm your handmade piece.',
        bg: COLORS.surfaceWarm,
        badgeBg: COLORS.successBg,
        badgeText: COLORS.successText,
      },
      {
        id: 'custom-commissions',
        badge: 'BESPOKE CRAFTS',
        message: 'Need custom colors, engraving, or wedding favors? Broadcast a custom brief to nearby studios.',
        bg: COLORS.surfaceWarm,
        badgeBg: COLORS.secondarySoft,
        badgeText: COLORS.secondary,
        ctaLabel: 'Request →',
        onCta: () => setCustomModalVisible(true),
      },
    ];

    const livePublicCoupon = allCoupons.find(
      (c) =>
        c.isActive &&
        !c.isArchived &&
        (c.approvalStatus || 'APPROVED') === 'APPROVED' &&
        c.visibility === 'PUBLIC'
    );

    if (livePublicCoupon) {
      const discountLabel =
        livePublicCoupon.discountType === 'FLAT'
          ? `${BRAND.currencySymbol}${livePublicCoupon.discountValue} OFF`
          : `${livePublicCoupon.discountValue}% OFF`;
      const minText =
        Number(livePublicCoupon.minOrderValue || 0) > 0
          ? ` on orders ${BRAND.currencySymbol}${Number(livePublicCoupon.minOrderValue).toLocaleString('en-IN')}+`
          : '';
      slides.push({
        id: `promo-${livePublicCoupon.id}`,
        badge: 'LIVE OFFER',
        message: `Use code ${livePublicCoupon.code} for ${discountLabel}${minText} — ${livePublicCoupon.title}`,
        bg: '#FFFBEB',
        badgeBg: COLORS.warningBg,
        badgeText: COLORS.warningText,
      });
    }

    return slides;
  }, [allCoupons]);

  useEffect(() => {
    if (activeRole !== 'buyer' || purposeBannerItems.length <= 1) return;
    const timer = setTimeout(() => {
      Animated.timing(purposeFadeAnim, {
        toValue: 0.2,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => {
        setPurposeBannerIdx((prev) => (prev + 1) % purposeBannerItems.length);
        Animated.timing(purposeFadeAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      });
    }, 4500);

    return () => clearTimeout(timer);
  }, [activeRole, purposeBannerIdx, purposeBannerItems.length, purposeFadeAnim]);

  // Hamburger Drawer states & smooth slide animation
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [drawerOffersExpanded, setDrawerOffersExpanded] = useState(false);
  const [drawerEscrowExpanded, setDrawerEscrowExpanded] = useState(false);
  const [devStudioPickerOpen, setDevStudioPickerOpen] = useState(false);
  const drawerSlideAnim = useRef(new Animated.Value(-320)).current;
  const drawerBackdropAnim = useRef(new Animated.Value(0)).current;

  const openHamburgerDrawer = () => {
    setDrawerVisible(true);
    Animated.parallel([
      Animated.timing(drawerSlideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(drawerBackdropAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  };

  const closeHamburgerDrawer = (afterClose?: () => void) => {
    Animated.parallel([
      Animated.timing(drawerSlideAnim, {
        toValue: -320,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(drawerBackdropAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      setDrawerVisible(false);
      if (afterClose) afterClose();
    });
  };

  const publicActiveCoupons = useMemo(
    () =>
      allCoupons.filter(
        (c) =>
          c.isActive &&
          !c.isArchived &&
          (c.approvalStatus || 'APPROVED') === 'APPROVED' &&
          c.visibility === 'PUBLIC'
      ),
    [allCoupons]
  );

  const pendingPitchCount = useMemo(
    () => allCoupons.filter((c) => c.approvalStatus === 'PENDING_APPROVAL' && !c.isArchived).length,
    [allCoupons]
  );

  // Pass A: Admin Category Return & Packing Policy Configuration state
  const [returnPolicies, setReturnPolicies] = useState<any[]>([]);
  const [selectedPolicyCategory, setSelectedPolicyCategory] = useState<string>('Pottery');
  const [policyRoleTab, setPolicyRoleTab] = useState<'buyer' | 'artisan' | 'platform'>('buyer');
  const [policySaving, setPolicySaving] = useState<boolean>(false);
  const [policyBanner, setPolicyBanner] = useState<string>('');
  const [policyDraft, setPolicyDraft] = useState<any>({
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
    defectShippingPaidBy: 'ARTISAN',
    remorseShippingPaidBy: 'BUYER',
    autoEscalateOnSlaBreach: true,
    maxReplacementsPerOrder: 1,
    sellerResponseSlaHours: 48,
    packingVideoUrl: '',
    packingTutorialTitle: '',
    packingChecklistText: '',
    requirePackingTutorialAck: false,
    isActive: true,
  });

  const hydratePolicyDraft = (pol: any) => {
    let checklistItems: string[] = [];
    if (Array.isArray(pol?.packingChecklist)) {
      checklistItems = pol.packingChecklist;
    } else if (typeof pol?.packingChecklistJson === 'string' && pol.packingChecklistJson.trim()) {
      try {
        const parsed = JSON.parse(pol.packingChecklistJson);
        if (Array.isArray(parsed)) checklistItems = parsed.map((x: any) => String(x));
      } catch {
        checklistItems = pol.packingChecklistJson.split('\n').map((s: string) => s.trim()).filter(Boolean);
      }
    }
    const catName = String(pol?.category || 'Pottery');
    setSelectedPolicyCategory(catName);
    setPolicyDraft({
      category: catName,
      returnWindowDays: Number(pol?.returnWindowDays ?? 5),
      allowReturn: pol?.allowReturn === undefined ? true : Boolean(pol.allowReturn),
      allowReplacement: pol?.allowReplacement === undefined ? true : Boolean(pol.allowReplacement),
      allowChangedMind: pol?.allowChangedMind === undefined ? false : Boolean(pol.allowChangedMind),
      allowNoReturnFragile: pol?.allowNoReturnFragile === undefined ? true : Boolean(pol.allowNoReturnFragile),
      allowPartialRefund: pol?.allowPartialRefund === undefined ? true : Boolean(pol.allowPartialRefund),
      requireBuyerClaimMedia: pol?.requireBuyerClaimMedia === undefined ? true : Boolean(pol.requireBuyerClaimMedia),
      requireSellerPackingProof: pol?.requireSellerPackingProof === undefined ? true : Boolean(pol.requireSellerPackingProof),
      returnShippingPaidBy: String(pol?.returnShippingPaidBy || 'ARTISAN'),
      defectShippingPaidBy: String(pol?.defectShippingPaidBy || 'ARTISAN'),
      remorseShippingPaidBy: String(pol?.remorseShippingPaidBy || 'BUYER'),
      autoEscalateOnSlaBreach:
        pol?.autoEscalateOnSlaBreach === undefined ? true : Boolean(pol.autoEscalateOnSlaBreach),
      maxReplacementsPerOrder: Number(pol?.maxReplacementsPerOrder ?? 1),
      sellerResponseSlaHours: Number(pol?.sellerResponseSlaHours ?? 48),
      packingVideoUrl: String(pol?.packingVideoUrl || ''),
      packingTutorialTitle: String(pol?.packingTutorialTitle || ''),
      packingChecklistText: checklistItems.join('\n'),
      requirePackingTutorialAck:
        pol?.requirePackingTutorialAck === undefined ? false : Boolean(pol.requirePackingTutorialAck),
      isActive: pol?.isActive === undefined ? true : Boolean(pol.isActive),
    });
  };

  const fetchReturnPolicies = async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/return-policies`);
      if (!resp.ok) return;
      const data = await resp.json();
      const list = Array.isArray(data?.policies) ? data.policies : [];
      setReturnPolicies(list);
      if (list.length > 0) {
        const match = list.find((p: any) => p.category === selectedPolicyCategory) || list[0];
        hydratePolicyDraft(match);
      }
    } catch {
      // ignore transient network error
    }
  };

  const handleSaveReturnPolicy = async () => {
    setPolicySaving(true);
    setPolicyBanner('');
    try {
      const checklistLines = String(policyDraft.packingChecklistText || '')
        .split('\n')
        .map((l: string) => l.trim())
        .filter(Boolean);
      const resp = await fetch(
        `${API_BASE}/api/return-policies/${encodeURIComponent(policyDraft.category)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...policyDraft,
            packingChecklist: checklistLines,
          }),
        }
      );
      const data = await resp.json();
      if (!resp.ok) {
        setPolicyBanner(data?.error || 'Could not save policy');
      } else {
        setPolicyBanner(`Saved ${policyDraft.category} return & packing policy`);
        await fetchReturnPolicies();
      }
    } catch {
      setPolicyBanner('Network error while saving policy');
    } finally {
      setPolicySaving(false);
    }
  };

  useEffect(() => {
    if (activeRole === 'admin' || adminSection === 'policies') {
      fetchReturnPolicies();
    }
  }, [activeRole, adminSection]);

  // Pass B2: Return & Replacement, Evidence Vault & Logistics Webhook State
  const [returnRequests, setReturnRequests] = useState<any[]>([]);
  const [returnBanner, setReturnBanner] = useState<string>('');
  const [returnModalOrder, setReturnModalOrder] = useState<any | null>(null);
  const [previewEvidence, setPreviewEvidence] = useState<any | null>(null);

  // Pass C2: 24-Hr Hyperlocal Express State (20km GPS + 60-Min Artisan SLA)
  const [expressFilterOn, setExpressFilterOn] = useState<boolean>(false);
  const [buyerCoords, setBuyerCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: 11.9416,
    lng: 79.8083,
    label: 'Puducherry (20 km zone)',
  });
  const [expressCatalog, setExpressCatalog] = useState<any[]>([]);
  const [expressLoading, setExpressLoading] = useState<boolean>(false);
  const [expressOrders, setExpressOrders] = useState<any[]>([]);
  const [expressBanner, setExpressBanner] = useState<string>('');
  const [expressCheckoutItem, setExpressCheckoutItem] = useState<any | null>(null);
  const [expressCheckoutMode, setExpressCheckoutMode] = useState<'LOCAL_DELIVERY' | 'STUDIO_PICKUP'>('LOCAL_DELIVERY');
  const [expressCheckoutQty, setExpressCheckoutQty] = useState<number>(1);
  const [expressDeliveryAddress, setExpressDeliveryAddress] = useState<string>('12 Heritage Street, White Town');
  const [expressCheckoutSubmitting, setExpressCheckoutSubmitting] = useState<boolean>(false);
  const [expressCheckoutError, setExpressCheckoutError] = useState<string>('');
  const [expressAlternatives, setExpressAlternatives] = useState<any[]>([]);
  const [nowTick, setNowTick] = useState<number>(Date.now());

  const [sellerExpressSettings, setSellerExpressSettings] = useState<any>({
    sellerId: '',
    studioLat: '11.8766',
    studioLng: '79.8533',
    studioAddress: 'Artisan Studio Cluster, 8.6 km away',
    express24HrEnabled: true,
    expressPickupEnabled: true,
    expressRadiusKm: '20',
    expressDeliveryFee: '150',
  });
  const [sellerExpressSaving, setSellerExpressSaving] = useState<boolean>(false);
  const [sellerExpressBanner, setSellerExpressBanner] = useState<string>('');

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const formatSlaCountdown = (iso?: string) => {
    if (!iso) return '60m left';
    const diffMs = new Date(iso).getTime() - nowTick;
    if (diffMs <= 0) return 'SLA expired';
    const mins = Math.ceil(diffMs / 60000);
    return `${mins} min left`;
  };

  const fetchExpressCatalog = async (lat = buyerCoords.lat, lng = buyerCoords.lng) => {
    setExpressLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/express/nearby-catalog?lat=${lat}&lng=${lng}&radiusKm=20`);
      if (!resp.ok) return;
      const data = await resp.json();
      setExpressCatalog(Array.isArray(data?.items) ? data.items : []);
    } catch {
      // ignore transient error
    } finally {
      setExpressLoading(false);
    }
  };

  const fetchExpressOrders = async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/orders/express`);
      if (!resp.ok) return;
      const data = await resp.json();
      setExpressOrders(Array.isArray(data?.orders) ? data.orders : []);
    } catch {}
  };

  const fetchSellerExpressSettings = async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/seller/express-settings`);
      if (!resp.ok) return;
      const data = await resp.json();
      if (data?.settings) {
        setSellerExpressSettings({
          sellerId: data.settings.sellerId || '',
          studioLat: String(data.settings.studioLat ?? 11.8766),
          studioLng: String(data.settings.studioLng ?? 79.8533),
          studioAddress: String(data.settings.studioAddress || ''),
          express24HrEnabled: Boolean(data.settings.express24HrEnabled),
          expressPickupEnabled: Boolean(data.settings.expressPickupEnabled),
          expressRadiusKm: String(data.settings.expressRadiusKm ?? 20),
          expressDeliveryFee: String(data.settings.expressDeliveryFee ?? 150),
        });
      }
    } catch {}
  };

  useEffect(() => {
    fetchExpressCatalog(buyerCoords.lat, buyerCoords.lng);
    fetchExpressOrders();
    if (activeRole === 'seller') fetchSellerExpressSettings();
  }, [activeRole, buyerTab, sellerSubTab]);

  const handleUseBrowserGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setExpressBanner('Using default Puducherry coordinates (GPS unavailable in browser).');
      fetchExpressCatalog(buyerCoords.lat, buyerCoords.lng);
      return;
    }
    setExpressBanner('Detecting GPS location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: `Live GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        };
        setBuyerCoords(next);
        setExpressBanner(`GPS updated — showing studios within 20 km.`);
        fetchExpressCatalog(next.lat, next.lng);
      },
      () => {
        setExpressBanner('GPS permission denied — showing default 20 km hyperlocal zone.');
        fetchExpressCatalog(buyerCoords.lat, buyerCoords.lng);
      },
      { timeout: 6000 }
    );
  };

  const handlePlaceExpressOrder = async () => {
    if (!expressCheckoutItem) return;
    setExpressCheckoutSubmitting(true);
    setExpressCheckoutError('');
    setExpressBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/orders/express`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: expressCheckoutItem.id,
          quantity: expressCheckoutQty,
          expressFulfillmentMode: expressCheckoutMode,
          buyerLat: buyerCoords.lat,
          buyerLng: buyerCoords.lng,
          deliveryAddress: expressDeliveryAddress,
        }),
      });
      const raw = await resp.text();
      let data: any = {};
      try {
        data = JSON.parse(raw);
      } catch {}
      if (!resp.ok) {
        setExpressCheckoutError(data?.error || `Express order failed (${resp.status})`);
      } else {
        setExpressCheckoutItem(null);
        setExpressBanner(
          `⚡ 24-Hr Express order placed! Artisan has 60 mins to accept (${expressCheckoutMode === 'STUDIO_PICKUP' ? 'Studio Pickup' : '24-Hr Local Delivery'}).`,
        );
        await Promise.all([fetchExpressOrders(), fetchExpressCatalog(buyerCoords.lat, buyerCoords.lng)]);
        setBuyerTab('orders');
      }
    } catch (err: any) {
      setExpressCheckoutError(err?.message || 'Network error placing Express order');
    } finally {
      setExpressCheckoutSubmitting(false);
    }
  };

  const handleExpressDecision = async (
    orderId: string,
    action: 'ACCEPT' | 'REJECT' | 'SIMULATE_SLA_EXPIRE' | 'READY_FOR_PICKUP' | 'OUT_FOR_DELIVERY' | 'MARK_COMPLETED',
    reason?: string
  ) => {
    setExpressBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/orders/${orderId}/express-decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setExpressBanner(data?.error || 'Express action failed');
      } else {
        setExpressBanner(`⚡ Express order updated: ${data?.order?.expressStatus || action}`);
        if (Array.isArray(data?.nearbyAlternatives) && data.nearbyAlternatives.length > 0) {
          setExpressAlternatives(data.nearbyAlternatives);
        }
        await Promise.all([fetchExpressOrders(), fetchExpressCatalog(buyerCoords.lat, buyerCoords.lng)]);
      }
    } catch {
      setExpressBanner('Network error updating Express order');
    }
  };

  const handleSaveSellerExpressSettings = async () => {
    setSellerExpressSaving(true);
    setSellerExpressBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/seller/express-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: sellerExpressSettings.sellerId || undefined,
          studioLat: Number(sellerExpressSettings.studioLat),
          studioLng: Number(sellerExpressSettings.studioLng),
          studioAddress: sellerExpressSettings.studioAddress,
          express24HrEnabled: Boolean(sellerExpressSettings.express24HrEnabled),
          expressPickupEnabled: Boolean(sellerExpressSettings.expressPickupEnabled),
          expressRadiusKm: Math.min(20, Math.max(1, Number(sellerExpressSettings.expressRadiusKm) || 20)),
          expressDeliveryFee: Math.max(0, Number(sellerExpressSettings.expressDeliveryFee) || 0),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setSellerExpressBanner(data?.error || 'Could not save Studio Express settings');
      else {
        setSellerExpressBanner('Saved Studio GPS & 24-Hr Express settings!');
        await fetchExpressCatalog(buyerCoords.lat, buyerCoords.lng);
      }
    } catch {
      setSellerExpressBanner('Network error saving settings');
    } finally {
      setSellerExpressSaving(false);
    }
  };
  const [returnType, setReturnType] = useState<'RETURN' | 'REPLACEMENT'>('RETURN');
  const [returnReasonCode, setReturnReasonCode] = useState<string>('DAMAGED_IN_TRANSIT');
  const [returnBuyerNote, setReturnBuyerNote] = useState<string>('');
  const [returnEvidenceUrl, setReturnEvidenceUrl] = useState<string>('');
  const [returnEvidenceFile, setReturnEvidenceFile] = useState<any | null>(null);
  const [packingProofFile, setPackingProofFile] = useState<any | null>(null);

  const pickMediaFile = (onPicked: (file: any) => void) => {
    if (typeof document === 'undefined') {
      setReturnBanner('File picker is currently enabled for Web. Use Safari/Chrome to upload media.');
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,video/*';
    input.onchange = (e: any) => {
      const file = e?.target?.files?.[0];
      if (file) onPicked(file);
    };
    input.click();
  };
  const [returnSubmitting, setReturnSubmitting] = useState<boolean>(false);
  const [returnModalError, setReturnModalError] = useState<string>('');

  // Seller Pre-Dispatch Packing Proof state
  const [packingOrderId, setPackingOrderId] = useState<string>('');
  const [packingCategory, setPackingCategory] = useState<string>('Pottery');
  const [packingProofUrl, setPackingProofUrl] = useState<string>('');
  const [packingAckChecked, setPackingAckChecked] = useState<boolean>(false);
  const [packingSaving, setPackingSaving] = useState<boolean>(false);

  // Admin Logistics Webhook Simulator state
  const [webhookAwb, setWebhookAwb] = useState<string>('');
  const [webhookStatus, setWebhookStatus] = useState<'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED'>('DELIVERED');
  const [webhookBanner, setWebhookBanner] = useState<string>('');

  const fetchReturnRequests = async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/return-requests`);
      if (!resp.ok) return;
      const data = await resp.json();
      setReturnRequests(Array.isArray(data?.returnRequests) ? data.returnRequests : []);
    } catch {
      // ignore transient network error
    }
  };

  useEffect(() => {
    fetchReturnPolicies();
    fetchReturnRequests();
  }, [activeRole, buyerTab, sellerSubTab, adminSection]);

  const handleSubmitReturnRequest = async () => {
    if (!returnModalOrder) return;
    setReturnSubmitting(true);
    setReturnBanner('');
    setReturnModalError('');
    try {
      const resp = await fetch(`${API_BASE}/api/orders/${returnModalOrder.id}/return-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: returnType,
          reasonCode: returnReasonCode,
          buyerNote: returnBuyerNote,
          category: returnModalOrder.category || returnModalOrder.request?.category || 'Handicrafts',
          evidenceUrls: !returnEvidenceFile && returnEvidenceUrl.trim() ? [returnEvidenceUrl.trim()] : [],
        }),
      });
      const rawText = await resp.text();
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
      if (!resp.ok) {
        const msg =
          data?.error ||
          (resp.status === 404
            ? 'Backend route not loaded yet — restart your server (npm run dev) and try again.'
            : `Request failed (${resp.status}): ${rawText.slice(0, 120) || 'Unknown error'}`);
        setReturnModalError(msg);
        setReturnBanner(msg);
      } else {
        if (returnEvidenceFile && data?.returnRequest?.id) {
          const fd = new FormData();
          fd.append('media', returnEvidenceFile);
          fd.append('orderId', returnModalOrder.id);
          fd.append('returnRequestId', data.returnRequest.id);
          fd.append('stage', 'BUYER_CLAIM');
          fd.append('uploadedByRole', 'BUYER');
          fd.append('caption', returnBuyerNote || returnReasonCode);
          await fetch(`${API_BASE}/api/evidence/upload`, {
            method: 'POST',
            body: fd,
          });
        }
        setReturnBanner(`${returnType} request submitted & escrow frozen.`);
        setReturnModalOrder(null);
        setReturnModalError('');
        setReturnBuyerNote('');
        setReturnEvidenceUrl('');
        setReturnEvidenceFile(null);
        await fetchReturnRequests();
      }
    } catch (err: any) {
      const msg = err?.message || 'Network error while submitting request — check that backend port 5000 is running.';
      setReturnModalError(msg);
      setReturnBanner(msg);
    } finally {
      setReturnSubmitting(false);
    }
  };

  const handleSellerTriage = async (
    requestId: string,
    action: 'APPROVE_RETURN' | 'APPROVE_REPLACEMENT' | 'OFFER_PARTIAL_REFUND' | 'CONTEST',
    extra: Record<string, any> = {}
  ) => {
    setReturnBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/return-requests/${requestId}/seller-triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await resp.json();
      if (!resp.ok) setReturnBanner(data?.error || 'Triage action failed');
      else {
        setReturnBanner(`Updated request (${action.replace(/_/g, ' ')})`);
        await fetchReturnRequests();
      }
    } catch {
      setReturnBanner('Network error during seller triage');
    }
  };

  const handleBuyerReturnResponse = async (
    requestId: string,
    action: 'ACCEPT_PARTIAL' | 'REJECT_PARTIAL' | 'LOG_RETURN_SHIPMENT' | 'CONFIRM_REPLACEMENT_RECEIVED' | 'ESCALATE_ADMIN',
    extra: Record<string, any> = {}
  ) => {
    setReturnBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/return-requests/${requestId}/buyer-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await resp.json();
      if (!resp.ok) setReturnBanner(data?.error || 'Action failed');
      else {
        setReturnBanner(`Updated claim (${action.replace(/_/g, ' ')})`);
        await fetchReturnRequests();
      }
    } catch {
      setReturnBanner('Network error updating claim');
    }
  };

  const handleSellerReturnFulfill = async (
    requestId: string,
    action: 'CONFIRM_RETURN_REFUND' | 'DISPATCH_REPLACEMENT' | 'CONTEST_RETURN',
    extra: Record<string, any> = {}
  ) => {
    setReturnBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/return-requests/${requestId}/seller-fulfill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await resp.json();
      if (!resp.ok) setReturnBanner(data?.error || 'Fulfillment update failed');
      else {
        setReturnBanner(`Completed ${action.replace(/_/g, ' ')}`);
        await fetchReturnRequests();
      }
    } catch {
      setReturnBanner('Network error updating return fulfillment');
    }
  };

  const handleAdminResolveReturn = async (
    requestId: string,
    resolution: 'FULL_REFUND' | 'PARTIAL_REFUND' | 'RELEASE_SELLER',
    partialRefundAmount?: number
  ) => {
    setReturnBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/admin/return-requests/${requestId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resolution,
          partialRefundAmount,
          adminNote: `Resolved via Admin Evidence Mediation (${resolution})`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setReturnBanner(data?.error || 'Resolution failed');
      else {
        setReturnBanner(`Admin resolved case: ${resolution.replace(/_/g, ' ')}`);
        await fetchReturnRequests();
      }
    } catch {
      setReturnBanner('Network error resolving case');
    }
  };

  const handleSavePackingProof = async () => {
    if (!packingOrderId.trim() || (!packingProofFile && !packingProofUrl.trim())) {
      setReturnBanner('Enter an Order ID and choose a packing photo/video file first.');
      return;
    }
    setPackingSaving(true);
    setReturnBanner('');
    try {
      let resp: Response;
      if (packingProofFile) {
        const fd = new FormData();
        fd.append('media', packingProofFile);
        fd.append('orderId', packingOrderId.trim());
        fd.append('stage', 'PRE_DISPATCH');
        fd.append('uploadedByRole', 'SELLER');
        fd.append('caption', `Pre-dispatch packing proof (${packingCategory})`);
        resp = await fetch(`${API_BASE}/api/evidence/upload`, {
          method: 'POST',
          body: fd,
        });
      } else {
        resp = await fetch(`${API_BASE}/api/evidence/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: packingOrderId.trim(),
            stage: 'PRE_DISPATCH',
            uploadedByRole: 'SELLER',
            mediaUrl: packingProofUrl.trim(),
            caption: `Pre-dispatch packing proof (${packingCategory})`,
          }),
        });
      }
      const data = await resp.json();
      if (!resp.ok) setReturnBanner(data?.error || 'Failed to upload packing proof');
      else {
        setReturnBanner('Pre-dispatch packing proof saved to immutable Evidence Vault.');
        setPackingProofUrl('');
        setPackingProofFile(null);
        await fetchReturnRequests();
      }
    } catch {
      setReturnBanner('Network error uploading packing proof');
    } finally {
      setPackingSaving(false);
    }
  };

  const handleSimulateLogisticsWebhook = async () => {
    if (!webhookAwb.trim()) {
      setWebhookBanner('Enter an AWB / Tracking ID first.');
      return;
    }
    setWebhookBanner('');
    try {
      const resp = await fetch(`${API_BASE}/api/webhooks/logistics/DELHIVERY_SANDBOX`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          awbNumber: webhookAwb.trim(),
          status: webhookStatus,
          note: `Simulated ${webhookStatus} scan from Admin`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setWebhookBanner(data?.error || 'Webhook simulation failed');
      else {
        setWebhookBanner(`Webhook processed: ${webhookAwb.trim()} → ${webhookStatus}`);
        await fetchReturnRequests();
      }
    } catch {
      setWebhookBanner('Network error calling logistics webhook');
    }
  };

  // Pass 2: Seller request action filter & live Bento KPI metrics
  const [sellerReqFilter, setSellerReqFilter] = useState<'needs_quote' | 'quoted' | 'booked' | 'all'>('needs_quote');
  const [buyerReqFilter, setBuyerReqFilter] = useState<'all' | 'open' | 'booked'>('all');
  const [buyerOrderFilter, setBuyerOrderFilter] = useState<'all' | 'escrow' | 'shipped' | 'delivered' | 'disputed'>('all');
  const [sellerOrderFilter, setSellerOrderFilter] = useState<'all' | 'to_ship' | 'shipped' | 'delivered' | 'disputed'>('all');

  const matchesOrderStatusFilter = (
    ord: any,
    filter: 'all' | 'escrow' | 'to_ship' | 'shipped' | 'delivered' | 'disputed'
  ) => {
    if (filter === 'all') return true;
    const isDisputed = ord.orderStatus === 'DISPUTED' || Boolean(ord.disputedAt && !ord.resolvedAt);
    const isDelivered = ord.orderStatus === 'DELIVERED' || ord.shipmentStatus === 'DELIVERED';
    const isShipped = !isDelivered && ord.shipmentStatus === 'SHIPPED';
    if (filter === 'disputed') return isDisputed;
    if (filter === 'delivered') return isDelivered;
    if (filter === 'shipped') return isShipped;
    if (filter === 'escrow') return ord.paymentStatus === 'PAYMENT_HELD' && !isDelivered;
    if (filter === 'to_ship') {
      return !isDelivered && !isShipped && ord.orderStatus !== 'CANCELLED';
    }
    return true;
  };

  const buyerKpis = useMemo(() => {
    const openCount = openRequests.filter((r: any) => r.status !== 'ACCEPTED').length;
    const bookedCount = openRequests.filter((r: any) => r.status === 'ACCEPTED').length;
    const quotesCount = openRequests.reduce(
      (sum: number, r: any) => sum + (Array.isArray(r.quotes) ? r.quotes.length : 0),
      0
    );
    const escrowOrders = activeOrders.filter(
      (o: any) => o.paymentStatus === 'PAYMENT_HELD' && o.orderStatus !== 'DELIVERED'
    );
    const escrowAmount = escrowOrders.reduce((s: number, o: any) => s + Number(o.totalAmount || 0), 0);
    const shippedCount = activeOrders.filter(
      (o: any) => o.shipmentStatus === 'SHIPPED' && o.orderStatus !== 'DELIVERED'
    ).length;
    const deliveredCount = activeOrders.filter(
      (o: any) => o.orderStatus === 'DELIVERED' || o.shipmentStatus === 'DELIVERED'
    ).length;
    const disputedCount = activeOrders.filter(
      (o: any) => o.orderStatus === 'DISPUTED' || Boolean(o.disputedAt && !o.resolvedAt)
    ).length;

    return {
      openCount,
      bookedCount,
      quotesCount,
      escrowCount: escrowOrders.length,
      escrowAmount,
      shippedCount,
      deliveredCount,
      disputedCount,
    };
  }, [openRequests, activeOrders]);

  const sellerOrderCounts = useMemo(() => {
    return {
      all: activeOrders.length,
      to_ship: activeOrders.filter((o: any) => matchesOrderStatusFilter(o, 'to_ship')).length,
      shipped: activeOrders.filter((o: any) => matchesOrderStatusFilter(o, 'shipped')).length,
      delivered: activeOrders.filter((o: any) => matchesOrderStatusFilter(o, 'delivered')).length,
      disputed: activeOrders.filter((o: any) => matchesOrderStatusFilter(o, 'disputed')).length,
    };
  }, [activeOrders]);

  const adminKpis = useMemo(() => {
    const buyers = adminUsers.filter((u: any) => u.role === 'BUYER').length;
    const artisans = adminUsers.filter((u: any) => u.role === 'SELLER').length;
    return {
      totalUsers: adminUsers.length,
      buyers,
      artisans,
      totalListings: catalogProducts.length,
      activeDisputes: disputes.length,
      pendingPitches: pendingPitchCount,
      totalCoupons: allCoupons.length,
    };
  }, [adminUsers, catalogProducts, disputes, pendingPitchCount, allCoupons]);

  const renderBuyerBentoStrip = () => (
    <View style={[styles.bentoGrid, isDesktop && styles.bentoGridDesktop, { marginTop: 4 }]}>
      <TouchableOpacity
        style={[
          styles.bentoCard,
          buyerTab === 'requests' && styles.bentoCardBuyerActive,
        ]}
        activeOpacity={0.85}
        onPress={() => {
          setBuyerTab('requests');
          setBuyerReqFilter('open');
        }}
      >
        <Text style={styles.bentoLabel}>OPEN REQUESTS</Text>
        <View style={styles.bentoValRow}>
          <Text style={[styles.bentoValue, { color: COLORS.primary }]}>
            {buyerKpis.openCount}
          </Text>
          <Text style={styles.bentoSub}>active briefs</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.bentoCard}
        activeOpacity={0.85}
        onPress={() => {
          setBuyerTab('requests');
          setBuyerReqFilter('all');
        }}
      >
        <Text style={styles.bentoLabel}>QUOTES RECEIVED</Text>
        <View style={styles.bentoValRow}>
          <Text style={[styles.bentoValue, { color: COLORS.secondary }]}>
            {buyerKpis.quotesCount}
          </Text>
          <Text style={styles.bentoSub}>artisan bids</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.bentoCard,
          buyerTab === 'orders' && styles.bentoCardBuyerActive,
        ]}
        activeOpacity={0.85}
        onPress={() => {
          setBuyerTab('orders');
          setBuyerOrderFilter('escrow');
        }}
      >
        <Text style={styles.bentoLabel}>PROTECTED IN ESCROW</Text>
        <View style={styles.bentoValRow}>
          <Text style={styles.bentoValue} numberOfLines={1}>
            {BRAND.currencySymbol}
            {Math.round(buyerKpis.escrowAmount).toLocaleString('en-IN')}
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.bentoCard}
        activeOpacity={0.85}
        onPress={() => {
          setBuyerTab('orders');
          setBuyerOrderFilter('delivered');
        }}
      >
        <Text style={styles.bentoLabel}>DELIVERED CRAFTS</Text>
        <View style={styles.bentoValRow}>
          <Text style={[styles.bentoValue, { color: COLORS.successText }]}>
            {buyerKpis.deliveredCount}
          </Text>
          <Text style={styles.bentoSub}>of {activeOrders.length} orders</Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  const sellerKpis = useMemo(() => {
    let needsQuote = 0;
    let quoted = 0;
    let booked = 0;
    for (const r of openRequests) {
      if (r.status === 'ACCEPTED') booked += 1;
      else if (r.myDispatch?.status === 'QUOTED') quoted += 1;
      else needsQuote += 1;
    }

    const ordersToShip = activeOrders.filter(
      (o) =>
        o.orderStatus !== 'DELIVERED' &&
        o.orderStatus !== 'CANCELLED' &&
        o.shipmentStatus !== 'SHIPPED' &&
        o.shipmentStatus !== 'DELIVERED'
    ).length;

    const escrowLocked = activeOrders
      .filter((o) => o.paymentStatus === 'PAYMENT_HELD')
      .reduce((sum, o) => sum + Number(o.artisanPayoutAmount ?? o.totalAmount ?? 0), 0);

    const studioMeta = artisanDirectory.find((s) => s.sellerId === activeSellerId);
    const studioRating = studioMeta?.averageRating ? Number(studioMeta.averageRating).toFixed(1) : '5.0';

    return { needsQuote, quoted, booked, ordersToShip, escrowLocked, studioRating };
  }, [openRequests, activeOrders, artisanDirectory, activeSellerId]);

  const renderSidebarContent = (isDocked: boolean) => {
    const navigate = (action: () => void) => {
      if (isDocked) {
        action();
      } else {
        closeHamburgerDrawer(action);
      }
    };

    return (
      <View style={{ flex: 1 }}>
        {/* Brand & Identity Header */}
        <View style={[styles.drawerHeader, isDocked && styles.drawerHeaderDocked]}>
          <View style={{ flex: 1, paddingRight: isDocked ? 0 : 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Text style={styles.drawerBrandTitle}>{BRAND.name}</Text>
              <View
                style={[
                  styles.drawerRoleBadge,
                  {
                    backgroundColor:
                      activeRole === 'buyer'
                        ? COLORS.primarySoft
                        : activeRole === 'seller'
                        ? COLORS.secondarySoft
                        : COLORS.surfaceWarm,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.drawerRoleBadgeText,
                    {
                      color:
                        activeRole === 'buyer'
                          ? COLORS.primary
                          : activeRole === 'seller'
                          ? COLORS.secondary
                          : COLORS.textPrimary,
                    },
                  ]}
                >
                  {activeRole === 'buyer' ? 'BUYER' : activeRole === 'seller' ? 'SELLER' : 'ADMIN'}
                </Text>
              </View>
            </View>
            <Text style={styles.drawerIdentityText} numberOfLines={1}>
              {activeRole === 'buyer'
                ? 'buyer_test_01 • Escrow Protected'
                : activeRole === 'seller'
                ? activeStudioName
                : 'Platform Governance & Mediation'}
            </Text>
          </View>

          {!isDocked && (
            <TouchableOpacity
              style={styles.drawerCloseBtn}
              onPress={() => closeHamburgerDrawer()}
            >
              <Text style={styles.drawerCloseBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Scrollable Navigation Body */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.drawerScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.drawerSectionHeading}>NAVIGATION</Text>

          {activeRole === 'buyer' && (
            <>
              <TouchableOpacity
                style={[styles.drawerNavItem, buyerTab === 'catalog' && styles.drawerNavItemActive]}
                onPress={() => navigate(() => setBuyerTab('catalog'))}
              >
                <Text style={[styles.drawerNavText, buyerTab === 'catalog' && styles.drawerNavTextActive]}>
                  🏺  Explore Catalog
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, buyerTab === 'requests' && styles.drawerNavItemActive]}
                onPress={() => navigate(() => setBuyerTab('requests'))}
              >
                <Text style={[styles.drawerNavText, buyerTab === 'requests' && styles.drawerNavTextActive]}>
                  📣  Open Requests & Bids
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{openRequests.length}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, buyerTab === 'orders' && styles.drawerNavItemActive]}
                onPress={() => navigate(() => setBuyerTab('orders'))}
              >
                <Text style={[styles.drawerNavText, buyerTab === 'orders' && styles.drawerNavTextActive]}>
                  📦  My Orders
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{activeOrders.length}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerPrimaryActionBtn}
                onPress={() => navigate(() => setCustomModalVisible(true))}
              >
                <Text style={styles.drawerPrimaryActionText}>+ Post Custom Request</Text>
              </TouchableOpacity>

              <Text style={styles.drawerSectionHeading}>ACCOUNT & PERKS</Text>

              <TouchableOpacity
                style={styles.drawerNavItem}
                onPress={() => setDrawerOffersExpanded((v) => !v)}
              >
                <Text style={styles.drawerNavText}>
                  🎟️  Live Offers & Coupons {drawerOffersExpanded ? '▾' : '▸'}
                </Text>
                <View style={[styles.drawerCountPill, { backgroundColor: COLORS.warningBg }]}>
                  <Text style={[styles.drawerCountPillText, { color: COLORS.warningText }]}>
                    {publicActiveCoupons.length}
                  </Text>
                </View>
              </TouchableOpacity>

              {drawerOffersExpanded && (
                <View style={styles.drawerSubCard}>
                  {publicActiveCoupons.length === 0 ? (
                    <Text style={styles.drawerSubMuted}>No public coupon campaigns active right now.</Text>
                  ) : (
                    publicActiveCoupons.slice(0, 5).map((c) => (
                      <View key={c.id} style={styles.drawerCouponRow}>
                        <Text style={styles.drawerCouponCode}>{c.code}</Text>
                        <Text style={styles.drawerCouponMeta}>
                          {c.discountType === 'FLAT'
                            ? `${BRAND.currencySymbol}${c.discountValue} OFF`
                            : `${c.discountValue}% OFF`}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              )}

              <TouchableOpacity
                style={styles.drawerNavItem}
                onPress={() => setDrawerEscrowExpanded((v) => !v)}
              >
                <Text style={styles.drawerNavText}>
                  🛡️  Escrow Protection {drawerEscrowExpanded ? '▾' : '▸'}
                </Text>
              </TouchableOpacity>

              {drawerEscrowExpanded && (
                <View style={styles.drawerSubCard}>
                  <Text style={styles.drawerSubMuted}>
                    Payments stay protected in escrow until you confirm delivery (or the 10-day protection window closes).
                  </Text>
                </View>
              )}

              <Text style={styles.drawerSectionHeading}>COMING SOON</Text>
              <TouchableOpacity
                style={styles.drawerNavItem}
                onPress={() => navigate(() => setBuyerTab('orders'))}
              >
                <Text style={styles.drawerNavText}>↩️  Cancellations & Returns</Text>
                {expressOrders.length > 0 && (
                  <View style={[styles.orderCard, { borderLeftWidth: 4, borderLeftColor: '#D97706', marginBottom: 14 }]}>
                    <Text style={[styles.sectionTitle, { fontSize: 16, marginBottom: 6 }]}>
                      ⚡ 24-Hr Express Orders ({expressOrders.length})
                    </Text>
                    {expressOrders.map((eo: any) => {
                      const isRefunded = ['REJECTED', 'EXPIRED_AUTO_REFUND'].includes(eo.expressStatus);
                      return (
                        <View
                          key={eo.id}
                          style={{ borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, marginTop: 10, gap: 5 }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                            <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.textPrimary }}>
                              {eo.productName || eo.title || 'Express Craft'} · #{String(eo.id).slice(-8)}
                            </Text>
                            <View style={styles.infoPill}>
                              <Text style={styles.infoPillText}>{eo.expressStatus}</Text>
                            </View>
                          </View>
                          <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary }}>
                            {eo.expressFulfillmentMode === 'STUDIO_PICKUP' ? '🏠 Studio Pickup (Free)' : '🛵 24-Hr Local Delivery'}
                            {eo.expressDistanceKm ? ` · ${eo.expressDistanceKm} km away` : ''} · Total: ₹{eo.totalAmount}
                          </Text>
                          {eo.expressStatus === 'AWAITING_ARTISAN' && (
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: '#B45309' }}>
                              ⏳ Waiting for Artisan confirmation ({formatSlaCountdown(eo.expressSlaExpiresAt)} — auto-refunds if missed)
                            </Text>
                          )}
                          {eo.expressStatus === 'ACCEPTED' && (
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.secondary }}>
                              ✓ Accepted by Artisan — preparing your order within the 24-hr window
                            </Text>
                          )}
                          {eo.expressStatus === 'READY_FOR_PICKUP' && (
                            <View style={{ backgroundColor: COLORS.successBg, borderWidth: 1, borderColor: '#BBF7D0', borderRadius: 8, padding: 8, marginTop: 2, gap: 6 }}>
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.successText }}>
                                📦 Ready for Studio Pickup! Visit the artisan studio to collect your craft.
                              </Text>
                              {eo.shippingAddress ? (
                                <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textPrimary }}>
                                  📍 {eo.shippingAddress}
                                </Text>
                              ) : null}
                              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                <TouchableOpacity
                                  style={styles.buyerAcceptedBtnCompact}
                                  onPress={() => handleExpressDecision(eo.id, 'MARK_COMPLETED')}
                                >
                                  <Text style={styles.buyerAcceptedBtnCompactText}>✓ Confirm Picked Up</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}
                          {eo.expressStatus === 'OUT_FOR_DELIVERY' && (
                            <View style={{ backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 8, padding: 8, marginTop: 2, gap: 6 }}>
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: '#1D4ED8' }}>
                                🛵 Out for 24-Hr Local Delivery — arriving shortly!
                              </Text>
                              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                <TouchableOpacity
                                  style={styles.buyerAcceptedBtnCompact}
                                  onPress={() => handleExpressDecision(eo.id, 'MARK_COMPLETED')}
                                >
                                  <Text style={styles.buyerAcceptedBtnCompactText}>✓ Confirm Delivered</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}
                          {eo.expressStatus === 'COMPLETED' && (
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText }}>
                              ✅ Completed & Escrow Released
                            </Text>
                          )}
                          {eo.expressRejectionReason ? (
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.dangerText }}>
                              {eo.expressRejectionReason}
                            </Text>
                          ) : null}
                          {isRefunded && (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                              <TouchableOpacity
                                style={styles.buyerQuotesBtnCompact}
                                onPress={() => {
                                  setExpressFilterOn(true);
                                  setBuyerTab('catalog');
                                }}
                              >
                                <Text style={styles.buyerQuotesBtnCompactText}>⚡ Pick Another Nearby Studio</Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}

                {returnRequests.length > 0 && (
                  <View style={styles.drawerCountPill}>
                    <Text style={styles.drawerCountPillText}>{returnRequests.length}</Text>
                  </View>
                )}
              </TouchableOpacity>
              {['🛒  Cart & Wishlist', '📍  Saved Addresses'].map((label) => (
                <View key={label} style={styles.drawerSoonItem}>
                  <Text style={styles.drawerSoonText}>{label}</Text>
                  <View style={styles.drawerSoonPill}>
                    <Text style={styles.drawerSoonPillText}>SOON</Text>
                  </View>
                </View>
              ))}
            </>
          )}

          {activeRole === 'seller' && (
            <>
              <TouchableOpacity
                style={[styles.drawerNavItem, sellerSubTab === 'requests' && styles.drawerNavItemActiveSeller]}
                onPress={() => navigate(() => setSellerSubTab('requests'))}
              >
                <Text style={[styles.drawerNavText, sellerSubTab === 'requests' && styles.drawerNavTextActiveSeller]}>
                  📣  Open Requests
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{openRequests.length}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, sellerSubTab === 'orders' && styles.drawerNavItemActiveSeller]}
                onPress={() => navigate(() => setSellerSubTab('orders'))}
              >
                <Text style={[styles.drawerNavText, sellerSubTab === 'orders' && styles.drawerNavTextActiveSeller]}>
                  📦  Fulfill Orders
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{activeOrders.length}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, sellerSubTab === 'listings' && styles.drawerNavItemActiveSeller]}
                onPress={() => navigate(() => setSellerSubTab('listings'))}
              >
                <Text style={[styles.drawerNavText, sellerSubTab === 'listings' && styles.drawerNavTextActiveSeller]}>
                  🏺  My Listings
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{sellerListings.length}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, sellerSubTab === 'coupons' && styles.drawerNavItemActiveSeller]}
                onPress={() => navigate(() => setSellerSubTab('coupons'))}
              >
                <Text style={[styles.drawerNavText, sellerSubTab === 'coupons' && styles.drawerNavTextActiveSeller]}>
                  🎟️  Coupons & Pitches
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{sellerCoupons.length}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerSellerActionBtn}
                onPress={() => navigate(() => openCreateListingModal())}
              >
                <Text style={styles.drawerPrimaryActionText}>+ List New Craft</Text>
              </TouchableOpacity>

              <Text style={styles.drawerSectionHeading}>STUDIO SETTINGS</Text>

              <TouchableOpacity
                style={[styles.drawerNavItem, sellerSubTab === 'profile' && styles.drawerNavItemActiveSeller]}
                onPress={() => navigate(() => setSellerSubTab('profile'))}
              >
                <Text style={[styles.drawerNavText, sellerSubTab === 'profile' && styles.drawerNavTextActiveSeller]}>
                  🏡  My Studio Profile & GPS
                </Text>
              </TouchableOpacity>

              <Text style={styles.drawerSectionHeading}>COMING SOON</Text>
              {['💰  Payout & GST Ledger', '🚚  Shipping Rules', '📸  WIP Photo Updates'].map((label) => (
                <View key={label} style={styles.drawerSoonItem}>
                  <Text style={styles.drawerSoonText}>{label}</Text>
                  <View style={styles.drawerSoonPill}>
                    <Text style={styles.drawerSoonPillText}>SOON</Text>
                  </View>
                </View>
              ))}
            </>
          )}

          {activeRole === 'admin' && (
            <>
              <TouchableOpacity
                style={[styles.drawerNavItem, adminSection === 'users' && styles.drawerNavItemActiveAdmin]}
                onPress={() => navigate(() => setAdminSection('users'))}
              >
                <Text style={[styles.drawerNavText, adminSection === 'users' && styles.drawerNavTextActiveAdmin]}>
                  👥  User Accounts
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{adminUsers.length}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, adminSection === 'products' && styles.drawerNavItemActiveAdmin]}
                onPress={() => navigate(() => setAdminSection('products'))}
              >
                <Text style={[styles.drawerNavText, adminSection === 'products' && styles.drawerNavTextActiveAdmin]}>
                  🏺  Listings & Pricing
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, adminSection === 'disputes' && styles.drawerNavItemActiveAdmin]}
                onPress={() => navigate(() => setAdminSection('disputes'))}
              >
                <Text style={[styles.drawerNavText, adminSection === 'disputes' && styles.drawerNavTextActiveAdmin]}>
                  ⚖️  Disputes & Escrow
                </Text>
                <View style={[styles.drawerCountPill, disputes.length > 0 && { backgroundColor: COLORS.dangerBg }]}>
                  <Text style={[styles.drawerCountPillText, disputes.length > 0 && { color: COLORS.dangerText }]}>
                    {disputes.length}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerNavItem, adminSection === 'coupons' && styles.drawerNavItemActiveAdmin]}
                onPress={() => navigate(() => setAdminSection('coupons'))}
              >
                <Text style={[styles.drawerNavText, adminSection === 'coupons' && styles.drawerNavTextActiveAdmin]}>
                  🎟️  Coupons & Pitches
                </Text>
                <View
                  style={[
                    styles.drawerCountPill,
                    pendingPitchCount > 0 && { backgroundColor: COLORS.warningBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.drawerCountPillText,
                      pendingPitchCount > 0 && { color: COLORS.warningText },
                    ]}
                  >
                    {pendingPitchCount > 0 ? `${pendingPitchCount} pending` : allCoupons.length}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.drawerNavItem, adminSection === 'policies' && styles.drawerNavItemActiveAdmin]}
                onPress={() => navigate(() => setAdminSection('policies'))}
              >
                <Text style={[styles.drawerNavText, adminSection === 'policies' && styles.drawerNavTextActiveAdmin]}>
                  📋  Return & Packing Rules
                </Text>
                <View style={styles.drawerCountPill}>
                  <Text style={styles.drawerCountPillText}>{returnPolicies.length || 6}</Text>
                </View>
              </TouchableOpacity>

              <Text style={styles.drawerSectionHeading}>COMING SOON</Text>
              {['📊  Commission & GST Rules', '🧾  Settlement Reports'].map((label) => (
                <View key={label} style={styles.drawerSoonItem}>
                  <Text style={styles.drawerSoonText}>{label}</Text>
                  <View style={styles.drawerSoonPill}>
                    <Text style={styles.drawerSoonPillText}>SOON</Text>
                  </View>
                </View>
              ))}
            </>
          )}
        </ScrollView>

        {/* Footer: Dev Studio Switcher (collapsed) & Workspace Switcher */}
        <View style={styles.drawerFooter}>
          {activeRole === 'seller' && artisanDirectory.length > 0 && (
            <View style={{ marginBottom: 10 }}>
              <TouchableOpacity
                style={styles.devStudioToggleBtn}
                onPress={() => setDevStudioPickerOpen((v) => !v)}
              >
                <Text style={styles.devStudioToggleText} numberOfLines={1}>
                  🔧 Demo Studio: {activeStudioName}
                </Text>
                <Text style={styles.devStudioToggleChevron}>
                  {devStudioPickerOpen ? '▾' : '▸'}
                </Text>
              </TouchableOpacity>

              {devStudioPickerOpen && (
                <View style={styles.devStudioListWrap}>
                  {artisanDirectory.map((studio) => {
                    const isActive = studio.sellerId === activeSellerId;
                    return (
                      <TouchableOpacity
                        key={studio.sellerId}
                        style={[
                          styles.sidebarStudioChip,
                          isActive && styles.sidebarStudioChipActive,
                        ]}
                        onPress={() => {
                          setActiveSellerId(studio.sellerId);
                          setActiveStudioName(studio.studioName);
                          setDevStudioPickerOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.sidebarStudioChipText,
                            isActive && styles.sidebarStudioChipTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {studio.studioName} ({studio.pincode})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          <Text style={styles.drawerFooterLabel}>WORKSPACE</Text>
          <View style={styles.drawerRoleSwitchRow}>
            {(['buyer', 'seller', 'admin'] as const).map((role) => {
              const active = activeRole === role;
              return (
                <TouchableOpacity
                  key={role}
                  style={[
                    styles.drawerRoleSwitchBtn,
                    active &&
                      (role === 'buyer'
                        ? styles.toggleBtnBuyerActive
                        : role === 'seller'
                        ? styles.toggleBtnSellerActive
                        : styles.toggleBtnAdminActive),
                  ]}
                  onPress={() => navigate(() => setActiveRole(role))}
                >
                  <Text style={[styles.drawerRoleSwitchText, active && styles.toggleBtnTextActive]}>
                    {role === 'buyer' ? 'Buyer' : role === 'seller' ? 'Seller' : 'Admin'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.drawerVersionText}>
            Direct-to-Artisan • Escrow Protected
          </Text>
        </View>
      </View>
    );
  };

  const fetchAllCoupons = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/coupons');
      if (res.ok) {
        const data = await res.json();
        setAllCoupons(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Error fetching all coupons:', e);
    }
  };

  const fetchSellerCoupons = async (sellerIdOverride?: string) => {
    try {
      const targetSeller = sellerIdOverride || activeSellerId;
      const res = await fetch(
        `http://localhost:5000/api/coupons?sellerId=${encodeURIComponent(targetSeller)}`
      );
      if (res.ok) {
        const data = await res.json();
        setSellerCoupons(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Error fetching seller coupons:', e);
    }
  };

  const handleApplyCheckoutCoupon = async (codeOverride?: string) => {
    if (!selectedProduct) return;
    const rawCode = (codeOverride !== undefined ? codeOverride : checkoutCouponInput).trim().toUpperCase();
    if (!rawCode) {
      setCheckoutCouponError('Enter a coupon code to apply.');
      return;
    }

    const subtotal = parsePriceNumber(selectedProduct.price) * checkoutQuantity;
    const isClearance =
      selectedProduct.type === 'Deals/Clearance' || Boolean(selectedProduct.deal);

    try {
      setIsValidatingCheckoutCoupon(true);
      setCheckoutCouponError(null);
      const res = await fetch('http://localhost:5000/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: rawCode,
          buyerId: 'buyer_test_01',
          sellerId: selectedProduct.sellerId || 'seller_artisan_01',
          orderType: 'CATALOG',
          subtotal,
          isClearance,
        }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        // Strictly single-coupon slot: replaces any previously applied coupon
        setAppliedCheckoutCoupon(data);
        setCheckoutCouponInput(data.coupon.code);
        setCheckoutCouponError(null);
      } else {
        setCheckoutCouponError(data.error || 'Coupon is not eligible for this order.');
      }
    } catch (e) {
      setCheckoutCouponError('Network error validating coupon.');
    } finally {
      setIsValidatingCheckoutCoupon(false);
    }
  };

  const handleApplyQuoteCoupon = async (quote: any, codeOverride?: string) => {
    const rawCode = (
      codeOverride !== undefined ? codeOverride : quoteCouponInputs[quote.id] || ''
    )
      .trim()
      .toUpperCase();
    if (!rawCode) {
      setQuoteCouponErrors((prev) => ({ ...prev, [quote.id]: 'Enter a coupon code.' }));
      return;
    }

    try {
      setQuoteCouponErrors((prev) => ({ ...prev, [quote.id]: null }));
      const res = await fetch('http://localhost:5000/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: rawCode,
          buyerId: 'buyer_test_01',
          sellerId: quote.sellerId,
          orderType: 'CUSTOM',
          subtotal: Number(quote.price) || 0,
          isClearance: false,
        }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setAppliedQuoteCoupons((prev) => ({ ...prev, [quote.id]: data }));
        setQuoteCouponInputs((prev) => ({ ...prev, [quote.id]: data.coupon.code }));
      } else {
        setQuoteCouponErrors((prev) => ({
          ...prev,
          [quote.id]: data.error || 'Coupon not eligible for this quote.',
        }));
      }
    } catch {
      setQuoteCouponErrors((prev) => ({ ...prev, [quote.id]: 'Network error validating coupon.' }));
    }
  };

  const handleCreateSellerCoupon = async () => {
    if (!sCouponCode.trim() || !sDiscountValue.trim()) {
      alert('Please enter a coupon code and discount value.');
      return;
    }
    const isPitch = sFundingMode === 'CO_FUNDED';
    const requestedShare = Math.min(90, Math.max(10, Math.round(Number(sRequestedPlatformShare) || 50)));
    const days = Math.max(1, Number(sExpiryDays) || 30);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    try {
      setIsSavingCoupon(true);
      const res = await fetch('http://localhost:5000/api/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: sCouponCode.trim().toUpperCase(),
          title: sCouponTitle.trim() || `${activeStudioName} Special`,
          fundedBy: sFundingMode,
          platformSharePercent: isPitch ? requestedShare : 0,
          proposalNotes: isPitch ? sProposalNotes.trim() : null,
          sellerId: activeSellerId,
          sellerName: activeStudioName,
          discountType: sDiscountType,
          discountValue: Number(sDiscountValue),
          maxDiscount: sDiscountType === 'PERCENTAGE' && sMaxDiscount ? Number(sMaxDiscount) : null,
          minOrderValue: Number(sMinOrder) || 0,
          applicableOrderTypes: 'CATALOG_ONLY',
          allowOnClearance: sAllowClearance,
          visibility: sVisibility,
          usageLimit: sUsageLimit ? Number(sUsageLimit) : null,
          perBuyerLimit: Math.max(1, Number(sPerBuyerLimit) || 1),
          expiresAt,
          createdByRole: 'SELLER',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(
          isPitch
            ? `Co-funded pitch ${data.code} (${requestedShare}% Platform / ${100 - requestedShare}% Studio) submitted! Admin will review & set a platform budget cap without changing your split.`
            : `Studio coupon ${data.code} published!`
        );
        setSCouponCode('');
        setSCouponTitle('');
        setSProposalNotes('');
        await fetchSellerCoupons();
        await fetchAllCoupons();
      } else {
        alert(data.error || 'Failed to create studio coupon.');
      }
    } catch {
      alert('Network error creating studio coupon.');
    } finally {
      setIsSavingCoupon(false);
    }
  };

  const handleCreateAdminCoupon = async () => {
    if (!aCouponCode.trim() || !aDiscountValue.trim()) {
      alert('Please enter a campaign code and discount value.');
      return;
    }
    const days = Math.max(1, Number(aExpiryDays) || 30);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    try {
      setIsSavingCoupon(true);
      const res = await fetch('http://localhost:5000/api/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: aCouponCode.trim().toUpperCase(),
          title: aCouponTitle.trim() || `${aCouponCode.trim().toUpperCase()} Campaign`,
          fundedBy: aFundedBy,
          platformSharePercent: aFundedBy === 'PLATFORM' ? 100 : Math.min(99, Math.max(1, Number(aPlatformShare) || 50)),
          discountType: aDiscountType,
          discountValue: Number(aDiscountValue),
          maxDiscount: aDiscountType === 'PERCENTAGE' && aMaxDiscount ? Number(aMaxDiscount) : null,
          minOrderValue: Number(aMinOrder) || 0,
          applicableOrderTypes: aOrderTypes,
          allowOnClearance: aAllowClearance,
          firstOrderOnly: aFirstOrderOnly,
          visibility: aVisibility,
          usageLimit: aUsageLimit ? Number(aUsageLimit) : null,
          perBuyerLimit: Math.max(1, Number(aPerBuyerLimit) || 1),
          maxTotalSpend: aMaxTotalSpend ? Number(aMaxTotalSpend) : null,
          expiresAt,
          createdByRole: 'ADMIN',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(
          aFundedBy === 'CO_FUNDED'
            ? `Co-Funded campaign ${data.code} created! Artisans can now opt in from Seller Portal → Coupons.`
            : `Platform-Funded campaign ${data.code} launched! Artisan payouts stay 100% protected.`
        );
        setACouponCode('');
        setACouponTitle('');
        await fetchAllCoupons();
        await fetchSellerCoupons();
      } else {
        alert(data.error || 'Failed to launch campaign.');
      }
    } catch {
      alert('Network error launching campaign.');
    } finally {
      setIsSavingCoupon(false);
    }
  };

  const handleToggleCouponActive = async (coupon: CouponItem, actorRole: 'ADMIN' | 'SELLER') => {
    try {
      const res = await fetch(`http://localhost:5000/api/coupons/${coupon.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isActive: !coupon.isActive,
          actorRole,
          sellerId: activeSellerId,
        }),
      });
      if (res.ok) {
        await fetchAllCoupons();
        await fetchSellerCoupons();
      } else {
        const err = await res.json();
        alert(err.error || 'Could not update coupon status.');
      }
    } catch {
      alert('Network error updating coupon.');
    }
  };

  const handleDeleteOrArchiveCoupon = async (coupon: CouponItem) => {
    try {
      const res = await fetch(`http://localhost:5000/api/coupons/${coupon.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Coupon removed.');
        await fetchAllCoupons();
        await fetchSellerCoupons();
      } else {
        alert(data.error || 'Could not remove coupon.');
      }
    } catch {
      alert('Network error deleting coupon.');
    }
  };

  const handleToggleCoFundedOptIn = async (coupon: CouponItem, currentlyJoined: boolean) => {
    try {
      const res = await fetch(`http://localhost:5000/api/coupons/${coupon.id}/opt-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: activeSellerId,
          optIn: !currentlyJoined,
          actorRole: 'SELLER',
        }),
      });
      if (res.ok) {
        await fetchSellerCoupons();
        await fetchAllCoupons();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to update campaign participation.');
      }
    } catch {
      alert('Network error updating opt-in.');
    }
  };

  const handleReviewCouponProposal = async (
    coupon: CouponItem,
    decision: 'APPROVE' | 'REJECT'
  ) => {
    const budgetCapRaw = (reviewBudgetCaps[coupon.id] ?? '10000').trim();
    const notesRaw = (reviewNotesMap[coupon.id] || '').trim();

    if (decision === 'APPROVE' && budgetCapRaw !== '' && Number(budgetCapRaw) <= 0) {
      alert('Please enter a valid Platform Budget Cap (₹) greater than 0, or leave blank for uncapped.');
      return;
    }

    try {
      setIsSavingCoupon(true);
      const res = await fetch(`http://localhost:5000/api/coupons/${coupon.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          maxTotalSpend: decision === 'APPROVE' && budgetCapRaw !== '' ? Number(budgetCapRaw) : null,
          adminReviewNotes: notesRaw || undefined,
          actorRole: 'ADMIN',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(
          decision === 'APPROVE'
            ? `Approved ${data.code}! Studio split (${data.platformSharePercent}%/${100 - data.platformSharePercent}%) kept untouched${data.maxTotalSpend ? ` with ₹${Number(data.maxTotalSpend).toLocaleString('en-IN')} platform budget cap` : ''}.`
            : `Declined co-funded pitch ${data.code}.`
        );
        await fetchAllCoupons();
        await fetchSellerCoupons();
      } else {
        alert(data.error || 'Could not process review.');
      }
    } catch {
      alert('Network error reviewing coupon pitch.');
    } finally {
      setIsSavingCoupon(false);
    }
  };

  useEffect(() => {
    fetchCatalogProducts();
    fetchArtisanDirectory();
    fetchOpenRequests();
    fetchOrders();
    fetchAdminUsers();
    fetchAdminProducts();
    fetchDisputes();
    fetchAllCoupons();
    fetchSellerCoupons();
  }, [activeRole, buyerTab, sellerSubTab, adminSection, activeSellerId]);

  const handleCaptureBuyerGps = async () => {
    setCapturingBuyerGps(true);
    setBuyerGpsMsg(null);
    const result = await captureCurrentGPS();
    setCapturingBuyerGps(false);

    if (typeof result.latitude === 'number' && typeof result.longitude === 'number') {
      setBuyerGps({ latitude: result.latitude, longitude: result.longitude });
      setBuyerGpsMsg(
        `✓ GPS locked (${result.latitude.toFixed(4)}, ${result.longitude.toFixed(4)}) — exact km distance will be used.`
      );
    } else {
      setBuyerGps(null);
      setBuyerGpsMsg(result.error || 'Could not lock GPS — 6-digit pincode fallback will be used.');
    }
  };

  const handleCustomOrderSubmit = async () => {
    if (!craftRequirement.trim()) {
      alert('Please describe what craft item you need made.');
      return;
    }
    if (!buyerGps && deliveryPincode.replace(/\D/g, '').length < 6) {
      alert('Please tap "Use My GPS" or enter a valid 6-digit delivery pincode.');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/custom-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requirement: craftRequirement.trim(),
          category: craftCategory,
          budget: targetBudget,
          pincode: deliveryPincode.replace(/\D/g, '').slice(0, 6) || 'GPS',
          buyerLatitude: buyerGps?.latitude,
          buyerLongitude: buyerGps?.longitude,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        alert(data.message || 'Custom request broadcasted via Adaptive Waves!');
        setCustomModalVisible(false);
        setCraftRequirement('');
        setTargetBudget('');
        setDeliveryPincode('');
        setBuyerGps(null);
        setBuyerGpsMsg(null);
        fetchOpenRequests();
        setBuyerTab('requests');
      } else {
        alert(data.error || 'Failed to broadcast custom request.');
      }
    } catch (error) {
      alert('Could not reach backend.');
    }
  };

  const handleExpandWave = async (requestId: string) => {
    try {
      setExpandingRequestId(requestId);
      const res = await fetch(`http://localhost:5000/api/custom-requests/${requestId}/expand-wave`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Expanded to next wave!');
        fetchOpenRequests();
      } else {
        alert(data.error || 'Could not expand broadcast wave.');
      }
    } catch (err) {
      alert('Network error expanding wave.');
    } finally {
      setExpandingRequestId(null);
    }
  };

  const handleQuoteSubmit = async () => {
    if (!quotePrice || !quoteDays) {
      alert('Please enter price and days.');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedRequestForQuote.id,
          sellerId: activeSellerId,
          sellerName: activeStudioName,
          price: Number(quotePrice),
          deliveryDays: Number(quoteDays),
          notes: quoteNotes,
        }),
      });

      if (res.ok) {
        alert(`Quote submitted as ${activeStudioName}!`);
        setSelectedRequestForQuote(null);
        setQuotePrice('');
        setQuoteDays('');
        setQuoteNotes('');
        fetchOpenRequests();
      }
    } catch (err) {
      alert('Server error submitting quote.');
    }
  };

  const handleInspectQuotes = async (request: any) => {
    setActiveInspectingRequest(request);
    try {
      const res = await fetch(`http://localhost:5000/api/custom-requests/${request.id}/quotes`);
      const data = await res.json();
      setSelectedBuyerRequestQuotes(data);
    } catch (err) {
      alert('Error fetching quotes.');
    }
  };

  const handleAcceptQuote = async (quote: any) => {
    try {
      const applied = appliedQuoteCoupons[quote.id];
      const res = await fetch('http://localhost:5000/api/orders/accept-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: activeInspectingRequest.id,
          quoteId: quote.id,
          couponCode: applied?.coupon?.code || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const paidAmt = Number(data.order?.totalAmount ?? quote.price);
        const savedAmt = Number(data.order?.discountAmount ?? 0);
        alert(
          savedAmt > 0
            ? `Quote accepted! Saved ${BRAND.currencySymbol}${savedAmt.toLocaleString('en-IN')} with ${data.order.couponCode}. ${BRAND.currencySymbol}${paidAmt.toLocaleString('en-IN')} locked in escrow.`
            : 'Payment confirmed! Your order is placed and backed by purchase protection.'
        );
        setActiveInspectingRequest(null);
        setAppliedQuoteCoupons({});
        setQuoteCouponInputs({});
        setQuoteCouponErrors({});
        await fetchOpenRequests();
        await fetchOrders();
        await fetchAllCoupons();
        await fetchSellerCoupons();
        setBuyerTab('orders');
      } else {
        alert(data.error || 'Could not accept quote.');
      }
    } catch (err) {
      alert('Network error accepting quote.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string, tracking?: string, carrierName?: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderStatus: status,
          trackingNumber: tracking,
          carrier: carrierName,
        }),
      });
      if (res.ok) {
        setShippingOrderId(null);
        setTrackingNumber('');
        fetchOrders();
      }
    } catch (err) {
      alert('Failed to update status.');
    }
  };

  const handleConfirmDelivery = async (orderId: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/orders/${orderId}/confirm-delivery`, {
        method: 'POST',
      });
      if (res.ok) {
        alert('Delivery confirmed! Your 10-day buyer protection window is active.');
        fetchOrders();
      }
    } catch (err) {
      alert('Error confirming delivery.');
    }
  };

  const handleRaiseDispute = async () => {
    if (!disputeReason.trim()) {
      alert('Please provide a reason for the dispute.');
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/orders/${disputeOrderId}/raise-dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: disputeReason }),
      });

      const data = await res.json();
      if (res.ok) {
        alert('Dispute recorded. Escrow payout has been frozen.');
        setDisputeOrderId(null);
        setDisputeReason('');
        fetchOrders();
      } else {
        alert(data.error || 'Could not submit dispute.');
      }
    } catch (err) {
      alert('Network error submitting dispute.');
    }
  };

  const handleOpenMediation = (order: any) => {
    setSelectedDisputeOrder(order);
    setMediationNotes('');
    setResolvingAction(null);
    setMediationModalVisible(true);
  };

  const submitMediationResolution = async () => {
    if (!resolvingAction) {
      alert('Please select whether to refund the buyer or release funds to the seller.');
      return;
    }

    if (!mediationNotes.trim()) {
      alert('Please enter resolution notes for the audit trail.');
      return;
    }

    try {
      setIsSubmittingResolution(true);
      const res = await fetch(`http://localhost:5000/api/orders/${selectedDisputeOrder.id}/resolve-dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: resolvingAction,
          notes: mediationNotes.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        alert('Dispute resolved successfully with audit notes saved.');
        setMediationModalVisible(false);
        setSelectedDisputeOrder(null);
        fetchOrders();
      } else {
        alert(data.error || 'Failed to resolve dispute.');
      }
    } catch (err) {
      alert('Network error: Could not reach the mediation backend.');
    } finally {
      setIsSubmittingResolution(false);
    }
  };

  const renderBuyerPaymentBadge = (paymentStatus: string, orderStatus: string) => {
    if (orderStatus === 'DISPUTED' || paymentStatus === 'DISPUTED') {
      return (
        <View style={styles.badgeDisputed}>
          <Text style={styles.badgeDisputedText}>⚠️ Dispute Under Review</Text>
        </View>
      );
    }
    if (orderStatus === 'DELIVERED' && paymentStatus === 'RELEASED_TO_SELLER') {
      return (
        <View style={styles.badgeCompleted}>
          <Text style={styles.badgeCompletedText}>✓ Completed</Text>
        </View>
      );
    }
    return (
      <View style={styles.badgeProtected}>
        <Text style={styles.badgeProtectedText}>🛡️ Paid & Protected</Text>
      </View>
    );
  };

  const handleNotificationPress = (notif: AppNotification) => {
    if (activeRole === 'buyer') {
      if (notif.type === 'QUOTE') {
        setBuyerTab('requests');
        fetchOpenRequests();
      } else {
        setBuyerTab('orders');
        fetchOrders();
      }
    } else if (activeRole === 'seller') {
      if (notif.type === 'QUOTE') {
        setSellerSubTab('requests');
        fetchOpenRequests();
      } else if (notif.type === 'MODERATION') {
        setSellerSubTab('listings');
        fetchCatalogProducts();
      } else {
        setSellerSubTab('orders');
        fetchOrders();
      }
    } else if (activeRole === 'admin') {
      if (notif.type === 'DISPUTE' || notif.type === 'ESCROW') {
        setAdminSection('disputes');
        fetchDisputes();
        fetchOrders();
      } else if (notif.type === 'MODERATION') {
        setAdminSection('products');
        fetchAdminProducts();
      }
    }
  };

  const selectedUnitPrice = selectedProduct ? parsePriceNumber(selectedProduct.price) : 0;
  const isCustomOnlyProduct =
    selectedProduct?.type === 'Custom Order' || selectedUnitPrice <= 0;
  const selectedAvailableStock = selectedProduct
    ? Math.max(0, selectedProduct.availableQuantity ?? selectedProduct.totalQuantity ?? 10)
    : 0;
  const selectedTotalStock = selectedProduct
    ? Math.max(1, selectedProduct.totalQuantity ?? 10, selectedAvailableStock)
    : 10;
  const selectedBookedPercent = selectedProduct
    ? selectedProduct.bookedPercent ??
      Math.round(((selectedTotalStock - selectedAvailableStock) / selectedTotalStock) * 100)
    : 0;
  const isSelectedOutOfStock = !isCustomOnlyProduct && selectedAvailableStock <= 0;
  const isSelectedLowStock =
    !isCustomOnlyProduct && !isSelectedOutOfStock && selectedBookedPercent >= 75;

  const checkoutSubtotal = selectedUnitPrice * checkoutQuantity;
  const checkoutDiscount = appliedCheckoutCoupon ? Number(appliedCheckoutCoupon.discountAmount || 0) : 0;
  const checkoutFinalPayable = Math.max(1, checkoutSubtotal - checkoutDiscount);

  // Reset checkout coupon whenever switching to a different product
  useEffect(() => {
    setAppliedCheckoutCoupon(null);
    setCheckoutCouponInput('');
    setCheckoutCouponError(null);
    setEligibleCheckoutCoupons([]);
  }, [selectedProduct?.id]);

  // Fetch eligible coupons & re-validate active checkout coupon whenever quantity changes
  useEffect(() => {
    if (!selectedProduct || isCustomOnlyProduct) return;
    const subtotal = parsePriceNumber(selectedProduct.price) * checkoutQuantity;
    const isClearance =
      selectedProduct.type === 'Deals/Clearance' || Boolean(selectedProduct.deal);
    const sellerId = selectedProduct.sellerId || 'seller_artisan_01';

    let cancelled = false;
    (async () => {
      try {
        const qs = new URLSearchParams({
          buyerId: 'buyer_test_01',
          sellerId,
          orderType: 'CATALOG',
          subtotal: String(subtotal),
          isClearance: String(isClearance),
        });
        const res = await fetch(`http://localhost:5000/api/coupons/eligible?${qs.toString()}`);
        if (res.ok && !cancelled) {
          const list = await res.json();
          setEligibleCheckoutCoupons(Array.isArray(list) ? list : []);
        }
      } catch {
        // ignore transient network errors
      }

      if (appliedCheckoutCoupon?.coupon?.code && !cancelled) {
        try {
          const vRes = await fetch('http://localhost:5000/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: appliedCheckoutCoupon.coupon.code,
              buyerId: 'buyer_test_01',
              sellerId,
              orderType: 'CATALOG',
              subtotal,
              isClearance,
            }),
          });
          const vData = await vRes.json();
          if (!cancelled) {
            if (vRes.ok && vData.valid) {
              setAppliedCheckoutCoupon(vData);
              setCheckoutCouponError(null);
            } else {
              setAppliedCheckoutCoupon(null);
              setCheckoutCouponError(vData.error || 'Coupon no longer eligible for updated quantity.');
            }
          }
        } catch {
          // ignore
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedProduct?.id, checkoutQuantity]);

  // Fetch eligible coupons for each quote when Buyer opens Incoming Quotes modal
  useEffect(() => {
    if (!activeInspectingRequest) {
      setEligibleQuoteCouponsByQuote({});
      setAppliedQuoteCoupons({});
      setQuoteCouponInputs({});
      setQuoteCouponErrors({});
      return;
    }

    let cancelled = false;
    (async () => {
      const nextMap: Record<string, EligibleCouponItem[]> = {};
      await Promise.all(
        selectedBuyerRequestQuotes.map(async (q: any) => {
          try {
            const qs = new URLSearchParams({
              buyerId: 'buyer_test_01',
              sellerId: q.sellerId,
              orderType: 'CUSTOM',
              subtotal: String(Number(q.price) || 0),
              isClearance: 'false',
            });
            const res = await fetch(`http://localhost:5000/api/coupons/eligible?${qs.toString()}`);
            if (res.ok) {
              const list = await res.json();
              nextMap[q.id] = Array.isArray(list) ? list : [];
            }
          } catch {
            nextMap[q.id] = [];
          }
        })
      );
      if (!cancelled) {
        setEligibleQuoteCouponsByQuote(nextMap);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeInspectingRequest?.id, selectedBuyerRequestQuotes.length]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.appShell}>
        {/* Docked Left Sidebar on Desktop (>= 960px) */}
        {isDesktop && (
          <View style={styles.desktopSidebar}>
            {renderSidebarContent(true)}
          </View>
        )}

        <View style={styles.mainWorkspace}>
          {/* Adaptive Top Utility Bar */}
          <View style={[styles.roleToggleBar, isDesktop && styles.desktopTopBar]}>
            {!isDesktop ? (
              <>
                <TouchableOpacity
                  style={styles.hamburgerTriggerBtn}
                  onPress={openHamburgerDrawer}
                  accessibilityLabel="Open navigation menu"
                >
                  <Text style={styles.hamburgerTriggerIcon}>☰</Text>
                  <Text style={styles.hamburgerTriggerText}>Menu</Text>
                </TouchableOpacity>

                <View style={styles.togglePillContainer}>
                  <TouchableOpacity
                    style={[styles.toggleBtn, activeRole === 'buyer' && styles.toggleBtnBuyerActive]}
                    onPress={() => setActiveRole('buyer')}
                  >
                    <Text style={[styles.toggleBtnText, activeRole === 'buyer' && styles.toggleBtnTextActive]}>
                      Buyer
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleBtn, activeRole === 'seller' && styles.toggleBtnSellerActive]}
                    onPress={() => setActiveRole('seller')}
                  >
                    <Text style={[styles.toggleBtnText, activeRole === 'seller' && styles.toggleBtnTextActive]}>
                      Seller
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleBtn, activeRole === 'admin' && styles.toggleBtnAdminActive]}
                    onPress={() => setActiveRole('admin')}
                  >
                    <Text style={[styles.toggleBtnText, activeRole === 'admin' && styles.toggleBtnTextActive]}>
                      Admin
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.desktopBreadcrumbWrap}>
                <View
                  style={[
                    styles.desktopStatusDot,
                    {
                      backgroundColor:
                        activeRole === 'buyer'
                          ? COLORS.primary
                          : activeRole === 'seller'
                          ? COLORS.secondary
                          : COLORS.textPrimary,
                    },
                  ]}
                />
                <Text style={styles.desktopBreadcrumbText}>
                  {activeRole === 'buyer'
                    ? 'Buyer Experience  /  ' +
                      (buyerTab === 'catalog'
                        ? 'Explore Catalog'
                        : buyerTab === 'requests'
                        ? 'Open Requests & Bids'
                        : 'My Orders')
                    : activeRole === 'seller'
                    ? activeStudioName +
                      '  /  ' +
                      (sellerSubTab === 'requests'
                        ? 'Open Requests'
                        : sellerSubTab === 'orders'
                        ? 'Fulfill Orders'
                        : sellerSubTab === 'listings'
                        ? 'My Listings'
                        : sellerSubTab === 'coupons'
                        ? 'Coupons & Pitches'
                        : 'Studio Profile')
                    : 'Admin Portal  /  ' +
                      (adminSection === 'users'
                        ? 'User Accounts'
                        : adminSection === 'products'
                        ? 'Listings & Pricing'
                        : adminSection === 'disputes'
                        ? 'Disputes & Escrow'
                        : 'Coupons & Pitches')}
                </Text>
              </View>
            )}

            <NotificationBell
              activeRole={activeRole}
              onNotificationPress={handleNotificationPress}
            />
          </View>

          {/* Mobile Slide-In Drawer Modal (< 960px) */}
          <Modal
            visible={drawerVisible && !isDesktop}
            transparent
            animationType="none"
            onRequestClose={() => closeHamburgerDrawer()}
          >
            <View style={styles.drawerRoot}>
              <Animated.View style={[styles.drawerBackdrop, { opacity: drawerBackdropAnim }]}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  activeOpacity={1}
                  onPress={() => closeHamburgerDrawer()}
                />
              </Animated.View>

              <Animated.View
                style={[
                  styles.drawerPanel,
                  { transform: [{ translateX: drawerSlideAnim }] },
                ]}
              >
                {renderSidebarContent(false)}
              </Animated.View>
            </View>
          </Modal>

      {/* ================= BUYER VIEW ================= */}
      {activeRole === 'buyer' ? (
        <>
          <View style={styles.header}>
            <View style={styles.headerTextGroup}>
              <Text style={styles.platformTitle}>{BRAND.name}</Text>
              <Text style={styles.subGreeting}>{BRAND.tagline}</Text>
            </View>
            <TouchableOpacity
              style={styles.customOrderBtn}
              onPress={() => setCustomModalVisible(true)}
            >
              <Text style={styles.customOrderText}>+ Custom Request</Text>
            </TouchableOpacity>
          </View>

          {/* Calm Rotating Brand Purpose Strip */}
          {(() => {
            const slide = purposeBannerItems[purposeBannerIdx % purposeBannerItems.length];
            if (!slide) return null;
            return (
              <View style={[styles.purposeStripWrap, { backgroundColor: slide.bg }]}>
                <Animated.View style={[styles.purposeStripContent, { opacity: purposeFadeAnim }]}>
                  <View style={[styles.purposeBadge, { backgroundColor: slide.badgeBg }]}>
                    <Text style={[styles.purposeBadgeText, { color: slide.badgeText }]}>
                      {slide.badge}
                    </Text>
                  </View>
                  <Text style={styles.purposeMessageText} numberOfLines={2}>
                    {slide.message}
                  </Text>
                  {slide.ctaLabel && slide.onCta && (
                    <TouchableOpacity style={styles.purposeCtaBtn} onPress={slide.onCta}>
                      <Text style={styles.purposeCtaText}>{slide.ctaLabel}</Text>
                    </TouchableOpacity>
                  )}
                </Animated.View>

                <View style={styles.purposeDotsRow}>
                  {purposeBannerItems.map((item, idx) => {
                    const active = idx === purposeBannerIdx % purposeBannerItems.length;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                        onPress={() => {
                          purposeFadeAnim.setValue(1);
                          setPurposeBannerIdx(idx);
                        }}
                        style={[styles.purposeDot, active && styles.purposeDotActive]}
                      />
                    );
                  })}
                </View>
              </View>
            );
          })()}

          {/* 3-Tab Segmented Navigation for Buyer */}
          <View style={styles.buyerTabRow}>
            <TouchableOpacity
              style={[styles.buyerTabBtn, buyerTab === 'catalog' && styles.buyerTabBtnActive]}
              onPress={() => setBuyerTab('catalog')}
            >
              <Text style={[styles.buyerTabText, buyerTab === 'catalog' && styles.buyerTabTextActive]}>
                Explore Catalog
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.buyerTabBtn, buyerTab === 'requests' && styles.buyerTabBtnActive]}
              onPress={() => setBuyerTab('requests')}
            >
              <Text style={[styles.buyerTabText, buyerTab === 'requests' && styles.buyerTabTextActive]}>
                Open Requests & Bids ({openRequests.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.buyerTabBtn, buyerTab === 'orders' && styles.buyerTabBtnActive]}
              onPress={() => setBuyerTab('orders')}
            >
              <Text style={[styles.buyerTabText, buyerTab === 'orders' && styles.buyerTabTextActive]}>
                My Orders ({activeOrders.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* TAB 1: INTERACTIVE CATALOG */}
          {buyerTab === 'catalog' && (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <View style={styles.searchContainer}>
                <View style={styles.searchInputWrap}>
                  <TextInput
                    placeholder="Search artisans, festivals, pottery, brass..."
                    style={styles.searchInput}
                    placeholderTextColor={COLORS.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.searchClearBtn}>
                      <Text style={styles.searchClearText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.sectionHeaderRow}>
                {/* PASS C2: 24-HR HYPERLOCAL EXPRESS STRIP (20 KM GPS) */}
              <View
                style={{
                  backgroundColor: expressFilterOn ? '#FFF8ED' : COLORS.surface,
                  borderWidth: 1,
                  borderColor: expressFilterOn ? COLORS.primary : COLORS.border,
                  borderRadius: RADIUS.lg,
                  padding: 14,
                  marginBottom: 14,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 200 }}>
                    <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.textPrimary }}>
                      ⚡ 24-Hr Hyperlocal Express · {expressCatalog.length} in-stock craft{expressCatalog.length === 1 ? '' : 's'} within 20 km
                    </Text>
                    <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
                      📍 {buyerCoords.label} · Studio Pickup (Free) or Local Delivery · 60-min Artisan Accept SLA
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    <TouchableOpacity style={styles.reqFilterPill} onPress={handleUseBrowserGps}>
                      <Text style={styles.reqFilterText}>📍 Live GPS</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.reqFilterPill,
                        expressFilterOn && { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
                      ]}
                      onPress={() => {
                        const next = !expressFilterOn;
                        setExpressFilterOn(next);
                        if (next) fetchExpressCatalog(buyerCoords.lat, buyerCoords.lng);
                      }}
                    >
                      <Text style={[styles.reqFilterText, expressFilterOn && { color: COLORS.textOnPrimary }]}>
                        {expressFilterOn ? '⚡ Showing 24-Hr Nearby' : '⚡ View 24-Hr Nearby'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {expressBanner ? (
                  <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.successText, marginTop: 8 }}>
                    {expressBanner}
                  </Text>
                ) : null}

                {expressFilterOn && (
                  <View style={{ marginTop: 12, gap: 10 }}>
                    {expressLoading ? (
                      <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary }}>
                        Scanning nearby artisan studios within 20 km...
                      </Text>
                    ) : expressCatalog.length === 0 ? (
                      <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary }}>
                        No in-stock Express studios found within 20 km right now. Try switching to Seller → Studio GPS Settings to enable Express.
                      </Text>
                    ) : (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                        {expressCatalog.map((item: any) => (
                          <View
                            key={item.id}
                            style={{
                              flex: 1,
                              minWidth: 230,
                              backgroundColor: '#FFFFFF',
                              borderWidth: 1,
                              borderColor: COLORS.border,
                              borderRadius: RADIUS.md,
                              padding: 12,
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <View>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.primary }}>
                                  ⚡ {item.estimatedHours || 12}H EXPRESS · {item.distanceKm} KM
                                </Text>
                                <Text style={{ fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.successText }}>
                                  {item.availableQuantity} in stock
                                </Text>
                              </View>
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.textPrimary }}>
                                {item.name || item.title}
                              </Text>
                              <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
                                {item.sellerName} · {item.studioAddress}
                              </Text>
                              <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>
                                {item.expressPickupEnabled ? '🏠 Studio Pickup Free · ' : ''}🛵 Local Delivery +₹{item.expressDeliveryFee}
                              </Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.primary }}>
                                ₹{item.numericPrice ?? item.price}
                              </Text>
                              <TouchableOpacity
                                style={styles.buyerQuotesBtnCompact}
                                onPress={() => {
                                  setExpressCheckoutError('');
                                  setExpressCheckoutQty(1);
                                  setExpressCheckoutMode('LOCAL_DELIVERY');
                                  if (item?.id) recordProductView(String(item.id));
                                  setExpressCheckoutItem(item);
                                }}
                              >
                                <Text style={styles.buyerQuotesBtnCompactText}>⚡ Express Buy</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </View>

              <Text style={styles.sectionTitle}>Occasions & Festivals</Text>
                {selectedOccasion && (
                  <TouchableOpacity onPress={() => setSelectedOccasion(null)}>
                    <Text style={styles.clearLinkText}>Clear Occasion</Text>
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.eventScrollView}>
                {EVENTS.map((event) => {
                  const isActive = selectedOccasion === event.tag;
                  return (
                    <TouchableOpacity
                      key={event.id}
                      style={[styles.eventCard, isActive && styles.eventCardActive]}
                      onPress={() =>
                        setSelectedOccasion((prev) => (prev === event.tag ? null : event.tag))
                      }
                    >
                      <View style={[styles.eventBadge, isActive && styles.eventBadgeActive]}>
                        <Text style={styles.eventBadgeText}>
                          {isActive ? `✓ ${event.tag}` : event.tag}
                        </Text>
                      </View>
                      <Text style={styles.eventTitle}>{event.title}</Text>
                      <Text style={styles.eventSubtitle}>{event.subtitle}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.categoryContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {categories.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setSelectedCategory(cat)}
                      style={[styles.categoryChip, selectedCategory === cat && styles.activeCategoryChip]}
                    >
                      <Text style={[styles.categoryText, selectedCategory === cat && styles.activeCategoryText]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>
                  Explore Catalog & Deals ({filteredCatalogProducts.length})
                </Text>
                {hasActiveFilters && (
                  <TouchableOpacity onPress={resetCatalogFilters}>
                    <Text style={styles.clearLinkText}>Reset All</Text>
                  </TouchableOpacity>
                )}
              </View>

              {filteredCatalogProducts.length === 0 ? (
                <View style={styles.catalogEmptyWrap}>
                  <View style={styles.emptyCard}>
                    <Text style={styles.adminItemTitle}>No matching crafts found</Text>
                    <Text style={[styles.emptyText, { marginTop: 4 }]}>
                      Try clearing your filters, or post a custom request directly to our artisans.
                    </Text>
                    <View style={styles.emptyActionPair}>
                      <TouchableOpacity style={styles.cancelSecondaryBtn} onPress={resetCatalogFilters}>
                        <Text style={styles.cancelSecondaryBtnText}>Clear Filters</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.emptyCtaBtn}
                        onPress={() => setCustomModalVisible(true)}
                      >
                        <Text style={styles.emptyCtaText}>+ Custom Request</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ) : (
                <View style={[styles.productGrid, isWideGrid && styles.productGridWide]}>
                  {filteredCatalogProducts.map((item) => {
                    const isCustom = item.type === 'Custom Order' || parsePriceNumber(item.price) <= 0;
                    const availQty = Math.max(0, item.availableQuantity ?? item.totalQuantity ?? 10);
                    const totalQty = Math.max(1, item.totalQuantity ?? 10, availQty);
                    const bookedPct =
                      item.bookedPercent ?? Math.round(((totalQty - availQty) / totalQty) * 100);
                    const isOutOfStock = !isCustom && availQty <= 0;
                    const isLowStock = !isCustom && !isOutOfStock && bookedPct >= 75;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[styles.productCard, isWideGrid && styles.productCardWide]}
                        activeOpacity={0.88}
                        onPress={() => openProductDetail(item)}
                      >
                        <View style={[styles.imagePlaceholder, isDesktop && styles.imagePlaceholderDesktop]}>
                          {(() => {
                            const useUploaded = Boolean(item.imageUrl) && !failedImageIds[item.id];
                            return (
                              <>
                                <Image
                                  source={
                                    useUploaded
                                      ? { uri: item.imageUrl as string }
                                      : getDefaultCraftImage(item.category)
                                  }
                                  style={styles.productImage}
                                  resizeMode="cover"
                                  onError={() => {
                                    if (useUploaded) {
                                      setFailedImageIds((prev) => ({ ...prev, [item.id]: true }));
                                    }
                                  }}
                                />
                                {!useUploaded && (
                                  <View
                                    style={{
                                      position: 'absolute',
                                      left: 6,
                                      bottom: 6,
                                      backgroundColor: 'rgba(20, 20, 20, 0.62)',
                                      paddingHorizontal: 6,
                                      paddingVertical: 2,
                                      borderRadius: RADIUS.sm,
                                    }}
                                  >
                                    <Text style={{ fontFamily: FONTS.bodyMedium, fontSize: 9, color: '#FFFFFF' }}>
                                      {item.category || 'Craft'} • Sample
                                    </Text>
                                  </View>
                                )}
                              </>
                            );
                          })()}
                          {item.deal && (
                            <View style={styles.dealPill}>
                              <Text style={styles.dealPillText}>{item.deal}</Text>
                            </View>
                          )}
                          {item.occasion && (
                            <View style={styles.occasionTagPill}>
                              <Text style={styles.occasionTagText}>{item.occasion}</Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.productDetails}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                            <TouchableOpacity
                              style={{ flex: 1, marginRight: 6 }}
                              onPress={(e) => {
                                e.stopPropagation();
                                openArtisanProfile(item.sellerId, item.seller);
                              }}
                            >
                              <Text style={styles.sellerLinkText} numberOfLines={1}>
                                {item.seller} ↗
                              </Text>
                            </TouchableOpacity>
                            {(item.sellerReviewCount ?? 0) > 0 && (
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.accent }}>
                                ★ {item.sellerAverageRating} ({item.sellerReviewCount})
                              </Text>
                            )}
                          </View>
                          <Text style={styles.productName} numberOfLines={2}>
                            {item.name}
                          </Text>
                          {!isCustom && (
                            <View style={{ marginBottom: 6 }}>
                              {isOutOfStock ? (
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.dangerText }}>
                                  Out of Stock
                                </Text>
                              ) : isLowStock ? (
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.warningText }}>
                                  🔥 Last few stocks ({availQty} left)
                                </Text>
                              ) : (
                                <Text style={{ fontFamily: FONTS.bodyMedium, fontSize: 11, color: COLORS.successText }}>
                                  {availQty} available in stock
                                </Text>
                              )}
                            </View>
                          )}
                          <View style={styles.productCardFooter}>
                            <Text style={styles.productPrice}>{item.price}</Text>
                            <View
                              style={[
                                styles.cardMiniCta,
                                isCustom && styles.cardMiniCtaCustom,
                                isOutOfStock && { backgroundColor: COLORS.surfaceWarm },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.cardMiniCtaText,
                                  isCustom && styles.cardMiniCtaTextCustom,
                                  isOutOfStock && { color: COLORS.textMuted },
                                ]}
                              >
                                {isCustom ? 'Quote' : isOutOfStock ? 'Sold Out' : 'Buy'}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          )}

          {/* TAB 2: OPEN REQUESTS & BIDS */}
          {buyerTab === 'requests' && (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <View style={styles.innerBuyerContainer}>
                <Text style={styles.sectionTitle}>Your Broadcasted Custom Demands</Text>
                <Text style={styles.tabSubDesc}>Review proposals and quotes submitted by verified artisans</Text>

                {renderBuyerBentoStrip()}

                {openRequests.length > 0 && (
                  <View style={styles.reqFilterRow}>
                    {[
                      { key: 'all' as const, label: 'All Requests', count: openRequests.length },
                      { key: 'open' as const, label: 'Open for Quotes', count: buyerKpis.openCount },
                      { key: 'booked' as const, label: 'Booked', count: buyerKpis.bookedCount },
                    ].map((ft) => {
                      const active = buyerReqFilter === ft.key;
                      return (
                        <TouchableOpacity
                          key={ft.key}
                          style={[styles.reqFilterPill, active && styles.reqFilterPillBuyerActive]}
                          onPress={() => setBuyerReqFilter(ft.key)}
                        >
                          <Text style={[styles.reqFilterText, active && styles.reqFilterTextActive]}>
                            {ft.label}
                          </Text>
                          <View style={[styles.reqFilterCount, active && styles.reqFilterCountActive]}>
                            <Text style={[styles.reqFilterCountText, active && styles.reqFilterCountTextActive]}>
                              {ft.count}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {openRequests.length > 0 &&
                  openRequests.filter((r: any) =>
                    buyerReqFilter === 'open'
                      ? r.status !== 'ACCEPTED'
                      : buyerReqFilter === 'booked'
                      ? r.status === 'ACCEPTED'
                      : true
                  ).length === 0 && (
                    <View style={styles.emptyCard}>
                      <Text style={styles.emptyText}>No requests match this filter.</Text>
                      <TouchableOpacity
                        style={styles.emptyCtaBtn}
                        onPress={() => setBuyerReqFilter('all')}
                      >
                        <Text style={styles.emptyCtaText}>Show All Requests ({openRequests.length})</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                {openRequests.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>You haven't submitted any custom requests yet.</Text>
                    <TouchableOpacity style={styles.emptyCtaBtn} onPress={() => setCustomModalVisible(true)}>
                      <Text style={styles.emptyCtaText}>+ Post a Request</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  openRequests
                    .filter((r: any) =>
                      buyerReqFilter === 'open'
                        ? r.status !== 'ACCEPTED'
                        : buyerReqFilter === 'booked'
                        ? r.status === 'ACCEPTED'
                        : true
                    )
                    .slice()
                    .sort((a: any, b: any) => Number(a.status === 'ACCEPTED') - Number(b.status === 'ACCEPTED'))
                    .map((req) => {
                      const summary = req.dispatchSummary;
                      const queuedCount = summary?.queuedCount ?? 0;
                      const isAccepted = req.status === 'ACCEPTED';
                      return (
                        <View
                          key={req.id}
                          style={[
                            styles.requestCard,
                            isAccepted ? styles.requestCardMuted : styles.requestCardBuyerActionable,
                          ]}
                        >
                        <View style={styles.requestHeader}>
                          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                            <View style={styles.infoPill}>
                              <Text style={styles.infoPillText}>{req.status}</Text>
                            </View>
                            {req.category && (
                              <View
                                style={{
                                  backgroundColor: COLORS.primarySoft,
                                  paddingHorizontal: 10,
                                  paddingVertical: 4,
                                  borderRadius: RADIUS.pill,
                                }}
                              >
                                <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.primary }}>
                                  {req.category}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.pincodeText}>
                            {req.buyerLatitude ? '📍 GPS' : 'Deliver to:'} {req.pincode}
                          </Text>
                        </View>

                        <Text style={styles.reqDescription}>{req.requirement}</Text>
                        {(() => {
                          const currNum = parsePriceNumber(req.budget || '0');
                          const prevNum = parsePriceNumber(req.previousBudget || '0');
                          const hasDelta = req.previousBudget && prevNum > 0 && currNum !== prevNum;
                          const wasRaised = hasDelta && currNum > prevNum;
                          const isEditingThis = editingBudgetRequestId === req.id;
                          const draftNum = Math.round(parsePriceNumber(editBudgetInput || '0'));
                          const isDraftIncrease = draftNum > currNum;

                          return (
                            <View style={{ marginTop: 4 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                                  <Text style={styles.reqBudgetText}>
                                    Budget:{' '}
                                    <Text style={styles.reqBudgetValue}>
                                      {req.budget ? `${BRAND.currencySymbol}${Number(currNum || req.budget).toLocaleString('en-IN')}` : 'Flexible'}
                                    </Text>
                                  </Text>
                                  {hasDelta && (
                                    <View
                                      style={{
                                        backgroundColor: wasRaised ? COLORS.successBg : COLORS.surfaceWarm,
                                        paddingHorizontal: 8,
                                        paddingVertical: 2,
                                        borderRadius: RADIUS.pill,
                                      }}
                                    >
                                      <Text
                                        style={{
                                          fontFamily: FONTS.bodyBold,
                                          fontSize: 10,
                                          color: wasRaised ? COLORS.successText : COLORS.textSecondary,
                                        }}
                                      >
                                        {wasRaised
                                          ? `↑ Raised from ${BRAND.currencySymbol}${prevNum.toLocaleString('en-IN')}`
                                          : `↓ Revised from ${BRAND.currencySymbol}${prevNum.toLocaleString('en-IN')}`}
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                {req.status === 'OPEN_FOR_QUOTES' ? (
                                  <TouchableOpacity
                                    style={{
                                      backgroundColor: isEditingThis ? COLORS.surfaceWarm : COLORS.primarySoft,
                                      paddingHorizontal: 10,
                                      paddingVertical: 4,
                                      borderRadius: RADIUS.pill,
                                    }}
                                    onPress={() => {
                                      if (isEditingThis) {
                                        setEditingBudgetRequestId(null);
                                        setEditBudgetInput('');
                                      } else {
                                        setEditingBudgetRequestId(req.id);
                                        setEditBudgetInput(currNum > 0 ? String(currNum) : '');
                                      }
                                    }}
                                  >
                                    <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.primary }}>
                                      {isEditingThis ? 'Close' : '✏️ Edit Budget'}
                                    </Text>
                                  </TouchableOpacity>
                                ) : (
                                  <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 10, color: COLORS.textMuted }}>
                                    🔒 Budget locked
                                  </Text>
                                )}
                              </View>

                              <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 3 }}>
                                👀 Viewed by {Math.max(Number(req.viewedCount || 0) || 0, req.quotes?.length || 0)} studio(s)
                                {(req.quotes?.length || 0) > 0 ? ` • ${req.quotes.length} quote(s) received` : ' • No quotes yet'}
                              </Text>

                              {isEditingThis && req.status === 'OPEN_FOR_QUOTES' && (
                                <View
                                  style={{
                                    backgroundColor: COLORS.surfaceWarm,
                                    borderWidth: 1,
                                    borderColor: COLORS.primary,
                                    borderRadius: RADIUS.md,
                                    padding: 10,
                                    marginTop: 8,
                                    marginBottom: 4,
                                  }}
                                >
                                  <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.textPrimary, marginBottom: 6 }}>
                                    Adjust Custom Budget ({BRAND.currencySymbol})
                                  </Text>

                                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                                    {[100, 250, 500, -100].map((delta) => {
                                      const base = draftNum > 0 ? draftNum : currNum;
                                      const nextVal = Math.max(100, base + delta);
                                      return (
                                        <TouchableOpacity
                                          key={delta}
                                          style={{
                                            backgroundColor: delta > 0 ? COLORS.successBg : COLORS.surface,
                                            borderWidth: 1,
                                            borderColor: delta > 0 ? COLORS.successText : COLORS.border,
                                            paddingHorizontal: 9,
                                            paddingVertical: 4,
                                            borderRadius: RADIUS.pill,
                                          }}
                                          onPress={() => setEditBudgetInput(String(nextVal))}
                                        >
                                          <Text
                                            style={{
                                              fontFamily: FONTS.bodyBold,
                                              fontSize: 11,
                                              color: delta > 0 ? COLORS.successText : COLORS.textPrimary,
                                            }}
                                          >
                                            {delta > 0 ? `+${BRAND.currencySymbol}${delta}` : `−${BRAND.currencySymbol}${Math.abs(delta)}`}
                                          </Text>
                                        </TouchableOpacity>
                                      );
                                    })}
                                  </View>

                                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                                    <TextInput
                                      style={[styles.modalInput, { flex: 1, marginBottom: 0 }]}
                                      keyboardType="numeric"
                                      placeholder="Enter new budget (e.g. 1800)"
                                      placeholderTextColor={COLORS.textMuted}
                                      value={editBudgetInput}
                                      onChangeText={(v) => setEditBudgetInput(v.replace(/[^0-9]/g, ''))}
                                    />
                                    <TouchableOpacity
                                      style={{
                                        backgroundColor: COLORS.primary,
                                        height: 38,
                                        paddingHorizontal: 14,
                                        borderRadius: RADIUS.md,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        opacity: isUpdatingBudget ? 0.6 : 1,
                                      }}
                                      disabled={isUpdatingBudget}
                                      onPress={() => handleUpdateRequestBudget(req)}
                                    >
                                      <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: '#FFFFFF' }}>
                                        {isUpdatingBudget ? 'Saving...' : 'Save'}
                                      </Text>
                                    </TouchableOpacity>
                                  </View>

                                  <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: isDraftIncrease ? COLORS.successText : COLORS.textSecondary, marginTop: 6 }}>
                                    {draftNum <= 0 || draftNum === currNum
                                      ? 'Increase budget to alert studios who viewed this request, or lower it silently.'
                                      : isDraftIncrease
                                      ? `🔔 Raising budget will notify ${req.viewedCount || 0} studio(s) who viewed this request (${Math.max(0, 3 - (req.budgetBumpCount || 0))} bump alert(s) left).`
                                      : '🔇 Lowering budget updates silently without spamming studios. Existing artisan quotes stay unchanged.'}
                                  </Text>
                                </View>
                              )}
                            </View>
                          );
                        })()}

                        {summary && summary.totalMatched > 0 && (
                          <View
                            style={{
                              backgroundColor: COLORS.surfaceWarm,
                              borderRadius: RADIUS.md,
                              borderWidth: 1,
                              borderColor: COLORS.border,
                              padding: 10,
                              marginTop: 8,
                              marginBottom: 8,
                            }}
                          >
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary }}>
                              📡 Wave {summary.currentWave} Active • Published to {summary.publishedCount} of{' '}
                              {summary.totalMatched} matched {req.category || 'craft'} studio(s)
                            </Text>
                            <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
                              {queuedCount > 0
                                ? `${queuedCount} farther studio(s) queued for the next wave.`
                                : 'All matched studios across India have received this broadcast.'}
                            </Text>

                            {queuedCount > 0 && req.status === 'OPEN_FOR_QUOTES' && (
                              <TouchableOpacity
                                style={{
                                  marginTop: 8,
                                  alignSelf: 'flex-start',
                                  backgroundColor: COLORS.secondarySoft,
                                  borderWidth: 1,
                                  borderColor: COLORS.secondary,
                                  paddingHorizontal: 12,
                                  paddingVertical: 6,
                                  borderRadius: RADIUS.md,
                                }}
                                disabled={expandingRequestId === req.id}
                                onPress={() => handleExpandWave(req.id)}
                              >
                                <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.secondary }}>
                                  {expandingRequestId === req.id
                                    ? 'Expanding Wave...'
                                    : `Expand to Next Wave (+${queuedCount} studio${queuedCount > 1 ? 's' : ''})`}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        )}

                        <View style={styles.buyerReqFooterRow}>
                          <Text style={styles.buyerReqFooterHint}>
                            {req.status === 'ACCEPTED'
                              ? 'Order created & protected by escrow'
                              : req.quotes && req.quotes.length > 0
                              ? `${req.quotes.length} artisan quote(s) ready to review`
                              : 'Waiting for nearby studios to quote'}
                          </Text>

                          {req.status === 'ACCEPTED' ? (
                            <TouchableOpacity
                              style={styles.buyerAcceptedBtnCompact}
                              activeOpacity={0.85}
                              onPress={() => setBuyerTab('orders')}
                            >
                              <Text style={styles.buyerAcceptedBtnCompactText}>
                                ✓ Quote Accepted · View Order →
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              style={styles.buyerQuotesBtnCompact}
                              activeOpacity={0.85}
                              onPress={() => handleInspectQuotes(req)}
                            >
                              <Text style={styles.buyerQuotesBtnCompactText}>
                                View Quotes{req.quotes && req.quotes.length > 0 ? ` (${req.quotes.length})` : ''} →
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </ScrollView>
          )}

          {/* TAB 3: MY ORDERS */}
          {buyerTab === 'orders' && (
            <ScrollView contentContainerStyle={styles.scrollContent}>
              <View style={styles.innerBuyerContainer}>
                <Text style={styles.sectionTitle}>My Orders</Text>
                <Text style={styles.tabSubDesc}>Track craft production, delivery updates, and purchase guarantee</Text>

                {returnBanner ? (
                  <View style={{ backgroundColor: COLORS.successBg, borderColor: '#BBF7D0', borderWidth: 1, borderRadius: RADIUS.md, padding: 10, marginBottom: 10 }}>
                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText }}>{returnBanner}</Text>
                  </View>
                ) : null}

                {returnRequests.length > 0 && (
                  <View style={[styles.orderCard, { borderLeftWidth: 4, borderLeftColor: COLORS.primary, marginBottom: 14 }]}>
                    <Text style={[styles.sectionTitle, { fontSize: 16, marginBottom: 6 }]}>
                      ↩️ Active Returns & Replacements ({returnRequests.length})
                    </Text>
                    {returnRequests.map((rr: any) => (
                      <View
                        key={rr.id}
                        style={{
                          borderTopWidth: 1,
                          borderTopColor: COLORS.border,
                          paddingTop: 10,
                          marginTop: 10,
                          gap: 6,
                        }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                          <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.textPrimary }}>
                            {rr.requestType} · Order #{String(rr.orderId || '').slice(-8)}
                          </Text>
                          <View style={styles.infoPill}>
                            <Text style={styles.infoPillText}>{rr.status}</Text>
                          </View>
                        </View>
                        <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary }}>
                          Reason: {rr.reasonCode} {rr.buyerNote ? `· "${rr.buyerNote}"` : ''}
                        </Text>
                        {rr.remakeEtaDays ? (
                          <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.secondary }}>
                            Artisan Remake ETA: {rr.remakeEtaDays} day(s)
                          </Text>
                        ) : null}
                        {rr.replacementTrackingId ? (
                          <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText }}>
                            Replacement Shipped: {rr.replacementCourier} · AWB {rr.replacementTrackingId}
                          </Text>
                        ) : null}
                        {rr.partialRefundAmount ? (
                          <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.primary }}>
                            Partial Refund Offered: {BRAND.currencySymbol}{rr.partialRefundAmount} (Keep Item)
                          </Text>
                        ) : null}

                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                          {rr.status === 'PARTIAL_OFFERED' && (
                            <>
                              <TouchableOpacity
                                style={styles.buyerAcceptedBtnCompact}
                                onPress={() => handleBuyerReturnResponse(rr.id, 'ACCEPT_PARTIAL')}
                              >
                                <Text style={styles.buyerAcceptedBtnCompactText}>Accept Partial Refund</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.reqFilterPill}
                                onPress={() => handleBuyerReturnResponse(rr.id, 'REJECT_PARTIAL')}
                              >
                                <Text style={styles.reqFilterText}>Reject & Escalate</Text>
                              </TouchableOpacity>
                            </>
                          )}
                          {(rr.status === 'APPROVED_RETURN' || (rr.status === 'APPROVED_REPLACEMENT' && !rr.preferNoReturn)) && (
                            <TouchableOpacity
                              style={styles.buyerQuotesBtnCompact}
                              onPress={() =>
                                handleBuyerReturnResponse(rr.id, 'LOG_RETURN_SHIPMENT', {
                                  returnCourier: 'Delhivery Reverse',
                                  returnTrackingId: `RET-${Date.now().toString().slice(-6)}`,
                                })
                              }
                            >
                              <Text style={styles.buyerQuotesBtnCompactText}>Log Reverse Return Pickup</Text>
                            </TouchableOpacity>
                          )}
                          {rr.status === 'REPLACEMENT_SHIPPED' && (
                            <TouchableOpacity
                              style={styles.buyerAcceptedBtnCompact}
                              onPress={() => handleBuyerReturnResponse(rr.id, 'CONFIRM_REPLACEMENT_RECEIVED')}
                            >
                              <Text style={styles.buyerAcceptedBtnCompactText}>✓ Confirm Replacement Received</Text>
                            </TouchableOpacity>
                          )}
                          {!['COMPLETED', 'REFUNDED', 'REJECTED', 'ESCALATED_ADMIN'].includes(rr.status) && (
                            <TouchableOpacity
                              style={styles.reqFilterPill}
                              onPress={() => handleBuyerReturnResponse(rr.id, 'ESCALATE_ADMIN')}
                            >
                              <Text style={styles.reqFilterText}>Escalate to Admin</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                )}



                                {/* Buyer Request Return / Replace Modal */}
                {returnModalOrder && (
                  <Modal visible transparent animationType="fade" onRequestClose={() => setReturnModalOrder(null)}>
                    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 }}>
                      <View
                        style={{
                          backgroundColor: '#FFFDF9',
                          borderRadius: 16,
                          borderWidth: 1,
                          borderColor: COLORS.border,
                          padding: 20,
                          maxWidth: 520,
                          width: '100%',
                          alignSelf: 'center',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 10 },
                          shadowOpacity: 0.2,
                          shadowRadius: 24,
                          elevation: 10,
                        }}
                      >
                        <Text style={styles.adminCardTitle}>
                          Request Return or Replacement · Order #{String(returnModalOrder.id).slice(-8)}
                        </Text>
                        <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 }}>
                          Escrow freezes immediately while the artisan reviews your claim. Defective, damaged, or wrong items are always protected.
                        </Text>

                        <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>RESOLUTION TYPE</Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                          {(['RETURN', 'REPLACEMENT'] as const).map((t) => (
                            <TouchableOpacity
                              key={t}
                              style={[styles.reqFilterPill, returnType === t && styles.reqFilterPillBuyerActive]}
                              onPress={() => setReturnType(t)}
                            >
                              <Text style={[styles.reqFilterText, returnType === t && styles.reqFilterTextActive]}>
                                {t === 'RETURN' ? '↩️ Return for Refund' : '🔄 Request Replacement'}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>

                        <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>REASON</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                          {[
                            { code: 'DAMAGED_IN_TRANSIT', label: 'Damaged in Transit' },
                            { code: 'DEFECTIVE_QUALITY', label: 'Defective Craft' },
                            { code: 'WRONG_ITEM', label: 'Wrong Item' },
                            { code: 'CHANGED_MIND', label: 'Changed Mind' },
                          ].map((r) => (
                            <TouchableOpacity
                              key={r.code}
                              style={[styles.reqFilterPill, returnReasonCode === r.code && styles.reqFilterPillBuyerActive]}
                              onPress={() => setReturnReasonCode(r.code)}
                            >
                              <Text style={[styles.reqFilterText, returnReasonCode === r.code && styles.reqFilterTextActive]}>
                                {r.label}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>

                        <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>CLAIM PHOTO / UNBOXING VIDEO</Text>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 8,
                            padding: 10,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderStyle: 'dashed',
                            borderColor: returnEvidenceFile ? COLORS.secondary : COLORS.border,
                            backgroundColor: returnEvidenceFile ? COLORS.secondarySoft : '#FFFFFF',
                            marginBottom: 12,
                          }}
                        >
                          <View style={{ flex: 1, minWidth: 160 }}>
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary }} numberOfLines={1}>
                              {returnEvidenceFile
                                ? `${returnEvidenceFile.type?.startsWith('video/') ? '🎥' : '📷'} ${returnEvidenceFile.name}`
                                : 'No photo or video selected'}
                            </Text>
                            <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary }}>
                              {returnEvidenceFile
                                ? `${(Number(returnEvidenceFile.size || 0) / (1024 * 1024)).toFixed(2)} MB · Ready to upload`
                                : 'Upload JPG, PNG, MP4, or MOV proof'}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <TouchableOpacity
                              style={styles.reqFilterPill}
                              onPress={() => pickMediaFile((file) => setReturnEvidenceFile(file))}
                            >
                              <Text style={styles.reqFilterText}>
                                {returnEvidenceFile ? 'Change File' : '📎 Choose Photo / Video'}
                              </Text>
                            </TouchableOpacity>
                            {returnEvidenceFile && (
                              <TouchableOpacity
                                style={styles.reqFilterPill}
                                onPress={() => setReturnEvidenceFile(null)}
                              >
                                <Text style={[styles.reqFilterText, { color: COLORS.dangerText }]}>Remove</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>

                        <Text style={[styles.bentoLabel, { marginBottom: 4 }]}>NOTES FOR ARTISAN</Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, minHeight: 76, textAlignVertical: 'top' }]}
                          multiline
                          placeholder="Describe the damage, defect, or replacement preference..."
                          value={returnBuyerNote}
                          onChangeText={setReturnBuyerNote}
                        />

                        {returnModalError ? (
                          <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 8, padding: 10, marginTop: 10 }}>
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.dangerText }}>
                              {returnModalError}
                            </Text>
                          </View>
                        ) : null}

                        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                          <TouchableOpacity style={styles.reqFilterPill} onPress={() => setReturnModalOrder(null)}>
                            <Text style={styles.reqFilterText}>Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.buyerQuotesBtnCompact}
                            disabled={returnSubmitting}
                            onPress={handleSubmitReturnRequest}
                          >
                            <Text style={styles.buyerQuotesBtnCompactText}>
                              {returnSubmitting ? 'Submitting...' : `Submit ${returnType}`}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </Modal>
                )}

                {renderBuyerBentoStrip()}

                {activeOrders.length > 0 && (
                  <View style={styles.reqFilterRow}>
                    {[
                      { key: 'all' as const, label: 'All Orders', count: activeOrders.length },
                      { key: 'escrow' as const, label: 'In Escrow', count: buyerKpis.escrowCount },
                      { key: 'shipped' as const, label: 'Shipped', count: buyerKpis.shippedCount },
                      { key: 'delivered' as const, label: 'Delivered', count: buyerKpis.deliveredCount },
                      { key: 'disputed' as const, label: 'Disputed', count: buyerKpis.disputedCount },
                    ].map((ft) => {
                      const active = buyerOrderFilter === ft.key;
                      return (
                        <TouchableOpacity
                          key={ft.key}
                          style={[styles.reqFilterPill, active && styles.reqFilterPillBuyerActive]}
                          onPress={() => setBuyerOrderFilter(ft.key)}
                        >
                          <Text style={[styles.reqFilterText, active && styles.reqFilterTextActive]}>
                            {ft.label}
                          </Text>
                          <View style={[styles.reqFilterCount, active && styles.reqFilterCountActive]}>
                            <Text style={[styles.reqFilterCountText, active && styles.reqFilterCountTextActive]}>
                              {ft.count}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {activeOrders.length > 0 &&
                  activeOrders.filter((ord: any) => matchesOrderStatusFilter(ord, buyerOrderFilter)).length === 0 && (
                    <View style={styles.emptyCard}>
                      <Text style={styles.emptyText}>No orders in this status right now.</Text>
                      <TouchableOpacity
                        style={styles.emptyCtaBtn}
                        onPress={() => setBuyerOrderFilter('all')}
                      >
                        <Text style={styles.emptyCtaText}>Show All Orders ({activeOrders.length})</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                {activeOrders.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>
                      No active orders yet. Buy a craft from the catalog or accept an artisan quote to start.
                    </Text>
                  </View>
                ) : (
                  activeOrders
                    .filter((ord: any) => matchesOrderStatusFilter(ord, buyerOrderFilter))
                    .map((ord) => (
                    <View key={ord.id} style={styles.orderCard}>
                      <View style={styles.requestHeader}>
                        {renderBuyerPaymentBadge(ord.paymentStatus, ord.orderStatus)}
                        <Text style={styles.orderIdText}>Order #{ord.id.slice(-8)}</Text>
                      </View>

                      <View style={styles.orderTypeTagRow}>
                        <View style={styles.orderTypeTag}>
                          <Text style={styles.orderTypeTagText}>
                            {ord.orderType === 'CATALOG' ? 'Direct Catalog Order' : 'Custom Commission'}
                          </Text>
                        </View>
                        {ord.deliveryPincode && (
                          <Text style={styles.pincodeText}>Pincode: {ord.deliveryPincode}</Text>
                        )}
                      </View>

                      <Text style={styles.orderItemTitle}>
                        {ord.request?.requirement
                          ? `Custom Request: ${ord.request.requirement}`
                          : ord.productName || 'Handcrafted Order'}
                      </Text>

                      <Text style={styles.orderTimestamp}>
                        Placed on: {new Date(ord.createdAt).toLocaleString()}
                      </Text>

                      <TouchableOpacity onPress={() => openArtisanProfile(ord.sellerId, ord.sellerName)}>
                        <Text style={styles.artisanLinkName}>Artisan: {ord.sellerName} ↗</Text>
                      </TouchableOpacity>
                      {ord.isExpress24Hr && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                          <View style={{ backgroundColor: '#FEF3C7', borderColor: '#F59E0B', borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
                            <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: '#B45309' }}>
                              ⚡ 24-Hr Express · {ord.expressFulfillmentMode === 'STUDIO_PICKUP' ? 'Studio Pickup' : 'Local Delivery'} · {ord.expressStatus || 'ACTIVE'}
                            </Text>
                          </View>
                        </View>
                      )}

                      {(ord.orderStatus === 'DELIVERED' || ord.shipmentStatus === 'DELIVERED') && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                          <TouchableOpacity
                            style={styles.reqFilterPill}
                            onPress={() => {
                              setReturnModalError('');
                              setReturnModalOrder(ord);
                              setReturnType('RETURN');
                              setReturnReasonCode('DAMAGED_IN_TRANSIT');
                            }}
                          >
                            <Text style={styles.reqFilterText}>↩️ Request Return / Replace</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      <Text style={styles.priceHighlight}>
                        Total Paid: {BRAND.currencySymbol}
                        {Number(ord.totalAmount || 0).toLocaleString('en-IN')}
                      </Text>
                      {ord.couponCode && Number(ord.discountAmount || 0) > 0 && (
                        <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText, marginTop: 2 }}>
                          🏷️ Coupon {ord.couponCode} applied • Saved {BRAND.currencySymbol}
                          {Number(ord.discountAmount).toLocaleString('en-IN')} (Subtotal {BRAND.currencySymbol}
                          {Number(ord.subtotalAmount || Number(ord.totalAmount) + Number(ord.discountAmount)).toLocaleString('en-IN')})
                        </Text>
                      )}
                      <Text style={styles.statusLine}>
                        Production:{' '}
                        <Text style={styles.statusHighlight}>
                          {ord.productionStatus || ord.orderStatus}
                        </Text>
                      </Text>
                      <Text style={styles.statusLine}>
                        Delivery: <Text style={styles.statusHighlight}>{ord.shipmentStatus}</Text>
                      </Text>

                      {ord.trackingNumber && (
                        <View style={styles.trackingBox}>
                          <Text style={styles.trackingText}>🚚 Carrier: {ord.carrier}</Text>
                          <Text style={styles.trackingText}>📦 Tracking #: {ord.trackingNumber}</Text>
                        </View>
                      )}

                      {ord.orderStatus === 'SHIPPED' && (
                        <TouchableOpacity style={styles.confirmDeliveryBtn} onPress={() => handleConfirmDelivery(ord.id)}>
                          <Text style={styles.confirmDeliveryBtnText}>✓ Confirm Delivery & Start Protection</Text>
                        </TouchableOpacity>
                      )}

                      {ord.orderStatus === 'DELIVERED' && ord.paymentStatus !== 'RELEASED_TO_SELLER' && (
                        <View style={styles.protectionActiveBox}>
                          <Text style={styles.protectionActiveTitle}>🛡️ 10-Day Purchase Protection Active</Text>
                          <Text style={styles.protectionActiveDesc}>
                            Covered by our escrow guarantee until{' '}
                            {ord.escrowReleaseEligibleAt
                              ? new Date(ord.escrowReleaseEligibleAt).toLocaleDateString()
                              : 'N/A'}
                            .
                          </Text>
                          <TouchableOpacity
                            style={styles.raiseDisputeBtn}
                            onPress={() => setDisputeOrderId(ord.id)}
                          >
                            <Text style={styles.raiseDisputeBtnText}>Raise Issue / Dispute</Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      <View style={styles.orderUtilityRow}>
                        <TouchableOpacity
                          style={styles.openChatBtn}
                          onPress={() => openChat(ord.id)}
                        >
                          <Text style={styles.openChatBtnText}>💬 Open Chat</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          disabled={reviewedOrderIds.includes(ord.id)}
                          style={[
                            styles.reviewBtn,
                            reviewedOrderIds.includes(ord.id) && styles.reviewBtnDisabled,
                          ]}
                          onPress={() => {
                            setSelectedOrderForReview(ord);
                            setShowReviewModal(true);
                          }}
                        >
                          <Text
                            style={[
                              styles.reviewBtnText,
                              reviewedOrderIds.includes(ord.id) && styles.reviewBtnTextDisabled,
                            ]}
                          >
                            {reviewedOrderIds.includes(ord.id) ? 'Reviewed ✓' : '★ Leave a Review'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {ord.orderStatus === 'DISPUTED' && (
                        <View style={styles.disputeBanner}>
                          <Text style={styles.disputeBannerTitle}>⚠️ Buyer Filed a Dispute</Text>
                          <Text style={styles.disputeBannerBody}>
                            Reason reported: "{ord.disputeReason}"
                          </Text>
                          <Text style={styles.disputeBannerHint}>
                            Payout to the artisan has been halted while support reviews the case.
                          </Text>
                          <TouchableOpacity
                            style={styles.mediationTriggerBtn}
                            onPress={() => handleOpenMediation(ord)}
                          >
                            <Text style={styles.mediationTriggerText}>⚖️ Open Dispute Mediation</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          )}
        </>
      ) : activeRole === 'seller' ? (
        /* ================= SELLER PORTAL ================= */
        <View style={styles.sellerContainer}>
          <View style={styles.sellerHeader}>
            <View style={styles.sellerHeaderRow}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <View style={styles.sellerBadge}>
                  <Text style={styles.sellerBadgeText}>{activeStudioName}</Text>
                </View>
                <Text style={styles.sellerTitle}>Artisan Operations Dashboard</Text>
                <Text style={styles.subGreeting}>
                  Manage quotes, fulfill orders, publish crafts, and showcase your workshop.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.addCraftBtn}
                onPress={openCreateListingModal}
              >
                <Text style={styles.addCraftBtnText}>+ List Craft</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Multi-Studio Switcher (Mobile inline — docked in left sidebar on Desktop) */}
          {!isDesktop && artisanDirectory.length > 0 && (
            <View
              style={{
                backgroundColor: COLORS.surfaceWarm,
                borderBottomWidth: 1,
                borderBottomColor: COLORS.border,
                paddingVertical: 10,
                paddingHorizontal: 16,
              }}
            >
              <Text
                style={{
                  fontFamily: FONTS.bodySemiBold,
                  fontSize: 11,
                  color: COLORS.textMuted,
                  marginBottom: 6,
                  textTransform: 'uppercase',
                }}
              >
                Active Artisan Studio (Switch to test Wave 1 / 2 / 3 & Category Matching)
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {artisanDirectory.map((studio) => {
                  const isActive = studio.sellerId === activeSellerId;
                  return (
                    <TouchableOpacity
                      key={studio.sellerId}
                      onPress={() => {
                        setActiveSellerId(studio.sellerId);
                        setActiveStudioName(studio.studioName);
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: RADIUS.pill,
                        borderWidth: 1,
                        borderColor: isActive ? COLORS.secondary : COLORS.border,
                        backgroundColor: isActive ? COLORS.secondary : COLORS.surface,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: FONTS.bodySemiBold,
                          fontSize: 12,
                          color: isActive ? COLORS.textOnPrimary : COLORS.textPrimary,
                        }}
                      >
                        {studio.studioName} ({studio.pincode}) • ★{studio.averageRating || 'New'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <View style={styles.sellerTabBarWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sellerTabScrollContent}
            >
              <TouchableOpacity
                style={[styles.buyerTabBtn, sellerSubTab === 'requests' && styles.sellerTabBtnActive]}
                onPress={() => setSellerSubTab('requests')}
              >
                <Text style={[styles.buyerTabText, sellerSubTab === 'requests' && styles.sellerTabTextActive]}>
                  Open Requests ({openRequests.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.buyerTabBtn, sellerSubTab === 'orders' && styles.sellerTabBtnActive]}
                onPress={() => setSellerSubTab('orders')}
              >
                <Text style={[styles.buyerTabText, sellerSubTab === 'orders' && styles.sellerTabTextActive]}>
                  Fulfill Orders ({activeOrders.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.buyerTabBtn, sellerSubTab === 'listings' && styles.sellerTabBtnActive]}
                onPress={() => setSellerSubTab('listings')}
              >
                <Text style={[styles.buyerTabText, sellerSubTab === 'listings' && styles.sellerTabTextActive]}>
                  My Listings ({sellerListings.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.buyerTabBtn, sellerSubTab === 'coupons' && styles.sellerTabBtnActive]}
                onPress={() => setSellerSubTab('coupons')}
              >
                <Text style={[styles.buyerTabText, sellerSubTab === 'coupons' && styles.sellerTabTextActive]}>
                  Coupons ({sellerCoupons.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.buyerTabBtn, sellerSubTab === 'profile' && styles.sellerTabBtnActive]}
                onPress={() => setSellerSubTab('profile')}
              >
                <Text style={[styles.buyerTabText, sellerSubTab === 'profile' && styles.sellerTabTextActive]}>
                  My Studio Profile
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          <ScrollView contentContainerStyle={styles.sellerScrollContent} showsVerticalScrollIndicator={false}>
            {/* SELLER TAB 1: OPEN REQUESTS */}
            {/* Pass 2: 4-Card Interactive Bento KPI Strip */}
            <View style={[styles.bentoGrid, isDesktop && styles.bentoGridDesktop]}>
              <TouchableOpacity
                style={[styles.bentoCard, sellerSubTab === 'requests' && styles.bentoCardAccent]}
                activeOpacity={0.85}
                onPress={() => {
                  setSellerSubTab('requests');
                  setSellerReqFilter('needs_quote');
                }}
              >
                <Text style={styles.bentoLabel}>NEEDS QUOTE</Text>
                <View style={styles.bentoValRow}>
                  <Text style={[styles.bentoValue, { color: COLORS.secondary }]}>
                    {sellerKpis.needsQuote}
                  </Text>
                  <Text style={styles.bentoSub}>live leads</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.bentoCard}
                activeOpacity={0.85}
                onPress={() => setSellerSubTab('orders')}
              >
                <Text style={styles.bentoLabel}>ORDERS TO SHIP</Text>
                <View style={styles.bentoValRow}>
                  <Text style={[styles.bentoValue, { color: COLORS.primary }]}>
                    {sellerKpis.ordersToShip}
                  </Text>
                  <Text style={styles.bentoSub}>pending</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.bentoCard}
                activeOpacity={0.85}
                onPress={() => setSellerSubTab('orders')}
              >
                <Text style={styles.bentoLabel}>LOCKED IN ESCROW</Text>
                <View style={styles.bentoValRow}>
                  <Text style={styles.bentoValue} numberOfLines={1}>
                    {BRAND.currencySymbol}
                    {Math.round(sellerKpis.escrowLocked).toLocaleString('en-IN')}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.bentoCard}
                activeOpacity={0.85}
                onPress={() => setSellerSubTab('profile')}
              >
                <Text style={styles.bentoLabel}>STUDIO RATING</Text>
                <View style={styles.bentoValRow}>
                  <Text style={[styles.bentoValue, { color: COLORS.accent }]}>
                    ★ {sellerKpis.studioRating}
                  </Text>
                  <Text style={styles.bentoSub}>verified</Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* SELLER TAB 1: ACTION-FIRST OPEN REQUESTS (2-ZONE CARDS) */}
            {sellerSubTab === 'requests' && (() => {
              const filteredReqs = openRequests.filter((r) => {
                if (sellerReqFilter === 'booked') return r.status === 'ACCEPTED';
                if (sellerReqFilter === 'quoted') return r.status !== 'ACCEPTED' && r.myDispatch?.status === 'QUOTED';
                if (sellerReqFilter === 'needs_quote') return r.status !== 'ACCEPTED' && r.myDispatch?.status !== 'QUOTED';
                return true;
              });

              const filterTabs: Array<{ key: 'needs_quote' | 'quoted' | 'booked' | 'all'; label: string; count: number }> = [
                { key: 'needs_quote', label: 'Needs Quote', count: sellerKpis.needsQuote },
                { key: 'quoted', label: 'Quote Sent', count: sellerKpis.quoted },
                { key: 'booked', label: 'Booked', count: sellerKpis.booked },
                { key: 'all', label: 'All', count: openRequests.length },
              ];

              return (
                <View>
                  {/* Segmented Action Filter Pills */}
                  <View style={styles.reqFilterRow}>
                    {filterTabs.map((ft) => {
                      const active = sellerReqFilter === ft.key;
                      return (
                        <TouchableOpacity
                          key={ft.key}
                          style={[styles.reqFilterPill, active && styles.reqFilterPillActive]}
                          onPress={() => setSellerReqFilter(ft.key)}
                        >
                          <Text style={[styles.reqFilterText, active && styles.reqFilterTextActive]}>
                            {ft.label}
                          </Text>
                          <View style={[styles.reqFilterCount, active && styles.reqFilterCountActive]}>
                            <Text style={[styles.reqFilterCountText, active && styles.reqFilterCountTextActive]}>
                              {ft.count}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {filteredReqs.length === 0 ? (
                    <View style={styles.emptyCard}>
                      <Text style={styles.emptyTitle}>
                        {openRequests.length === 0
                          ? 'No matching buyer requests right now'
                          : sellerReqFilter === 'needs_quote'
                          ? 'All caught up — 0 requests waiting for a quote'
                          : 'No requests in this filter'}
                      </Text>
                      <Text style={styles.emptySubText}>
                        {openRequests.length === 0
                          ? 'Requests matching your craft categories and wave radius will appear here automatically.'
                          : 'Switch tabs above to inspect quotes you already sent or booked orders.'}
                      </Text>
                      {openRequests.length > 0 && sellerReqFilter !== 'all' && (
                        <TouchableOpacity
                          style={[styles.quoteActionBtnCompact, { marginTop: 12, alignSelf: 'center' }]}
                          onPress={() => setSellerReqFilter('all')}
                        >
                          <Text style={styles.quoteActionBtnText}>
                            View All Requests ({openRequests.length})
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    filteredReqs.map((req) => {
                      const dispatch = req.myDispatch;
                      const isAccepted = req.status === 'ACCEPTED';
                      const isQuoted = !isAccepted && dispatch?.status === 'QUOTED';
                      const isActionable = !isAccepted && !isQuoted;

                      const currNum = parsePriceNumber(req.budget || '0');
                      const prevNum = parsePriceNumber(req.previousBudget || '0');
                      const hasDelta = Boolean(req.previousBudget && prevNum > 0 && currNum !== prevNum);
                      const wasRaised = hasDelta && currNum > prevNum;

                      return (
                        <View
                          key={req.id}
                          style={[
                            styles.requestCard,
                            isDesktop && styles.requestCardDesktop,
                            isActionable && styles.requestCardActionable,
                            isAccepted && styles.requestCardMuted,
                          ]}
                        >
                          {/* LEFT ZONE: Metadata, Requirement Title & Priority Signals */}
                          <View style={styles.reqLeftZone}>
                            <View style={styles.reqMetaPillsRow}>
                              <View style={styles.infoPill}>
                                <Text style={styles.infoPillText}>{req.category || 'Craft'}</Text>
                              </View>
                              {dispatch && (
                                <View
                                  style={{
                                    backgroundColor:
                                      dispatch.wave === 1 ? COLORS.successBg : COLORS.secondarySoft,
                                    paddingHorizontal: 9,
                                    paddingVertical: 3,
                                    borderRadius: RADIUS.pill,
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontFamily: FONTS.bodySemiBold,
                                      fontSize: 10,
                                      color: dispatch.wave === 1 ? COLORS.successText : COLORS.secondary,
                                    }}
                                  >
                                    Wave {dispatch.wave} • {dispatch.proximityLabel}
                                  </Text>
                                </View>
                              )}
                              <Text style={styles.reqPinChip}>📍 {req.pincode || 'GPS'}</Text>
                            </View>

                            <Text style={styles.reqTitleCompact}>{req.requirement}</Text>

                            {dispatch && (
                              <Text style={styles.reqSubMeta}>
                                Priority Rank #{dispatch.rank} • Match Score {dispatch.matchScore} •{' '}
                                {dispatch.positiveReviews} positive review(s)
                              </Text>
                            )}
                          </View>

                          {/* RIGHT ZONE: Budget & Compact Non-Stretched Action */}
                          <View style={[styles.reqRightZone, isDesktop && styles.reqRightZoneDesktop]}>
                            <View style={isDesktop ? { alignItems: 'flex-end' } : undefined}>
                              <Text style={styles.reqBudgetLabel}>BUYER BUDGET</Text>
                              <Text style={styles.reqBudgetBig}>
                                {req.budget
                                  ? `${BRAND.currencySymbol}${Number(currNum || req.budget).toLocaleString('en-IN')}`
                                  : 'Flexible'}
                              </Text>
                              {hasDelta && (
                                <View
                                  style={{
                                    backgroundColor: wasRaised ? COLORS.successBg : COLORS.surfaceWarm,
                                    paddingHorizontal: 7,
                                    paddingVertical: 2,
                                    borderRadius: RADIUS.pill,
                                    marginTop: 3,
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontFamily: FONTS.bodyBold,
                                      fontSize: 10,
                                      color: wasRaised ? COLORS.successText : COLORS.textSecondary,
                                    }}
                                  >
                                    {wasRaised
                                      ? `🔥 ↑ from ${BRAND.currencySymbol}${prevNum.toLocaleString('en-IN')}`
                                      : `↓ from ${BRAND.currencySymbol}${prevNum.toLocaleString('en-IN')}`}
                                  </Text>
                                </View>
                              )}
                            </View>

                            <View style={styles.reqActionWrap}>
                              {isAccepted ? (
                                <View style={styles.bookedPillCompact}>
                                  <Text style={styles.bookedPillCompactText}>✓ Booked & Ordered</Text>
                                </View>
                              ) : isQuoted ? (
                                <View style={styles.quotedPillCompact}>
                                  <Text style={styles.quotedPillCompactText}>✓ Quote Sent</Text>
                                </View>
                              ) : (
                                <TouchableOpacity
                                  style={styles.quoteActionBtnCompact}
                                  onPress={() => setSelectedRequestForQuote(req)}
                                >
                                  <Text style={styles.quoteActionBtnText}>+ Submit Quote</Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              );
            })()}

            {/* SELLER TAB 2: FULFILL ORDERS & TWO-WAY CHAT */}
            {sellerSubTab === 'orders' && (
              <View style={{ gap: 12, marginBottom: 14 }}>
                {returnBanner ? (
                  <View style={{ backgroundColor: COLORS.successBg, borderColor: '#BBF7D0', borderWidth: 1, borderRadius: RADIUS.md, padding: 10 }}>
                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText }}>{returnBanner}</Text>
                  </View>
                ) : null}

                {/* Seller 24-Hr Express Queue (60-Min SLA) */}
                <View style={[styles.orderCard, { borderLeftWidth: 4, borderLeftColor: '#D97706' }]}>
                  <Text style={[styles.sectionTitle, { fontSize: 15, marginBottom: 4 }]}>
                    ⚡ 24-Hr Express Queue ({expressOrders.length})
                  </Text>
                  <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 8 }}>
                    Accept or reject hyperlocal Express orders within 60 minutes. Rejecting promptly auto-refunds the buyer with zero penalty.
                  </Text>
                  {expressBanner ? (
                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText, marginBottom: 8 }}>
                      {expressBanner}
                    </Text>
                  ) : null}

                  {expressOrders.length === 0 ? (
                    <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted }}>
                      No incoming 24-Hr Express orders yet. Place one from Buyer → ⚡ View 24-Hr Nearby to test the 60-min SLA.
                    </Text>
                  ) : (
                    expressOrders.map((eo: any) => (
                      <View
                        key={eo.id}
                        style={{ borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, marginTop: 10, gap: 6 }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                          <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.textPrimary }}>
                            {eo.productName || eo.title || 'Express Craft'} (×{eo.quantity || 1}) · #{String(eo.id).slice(-8)}
                          </Text>
                          <View style={styles.infoPill}>
                            <Text style={styles.infoPillText}>{eo.expressStatus}</Text>
                          </View>
                        </View>
                        <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary }}>
                          {eo.expressFulfillmentMode === 'STUDIO_PICKUP' ? '🏠 Studio Pickup' : '🛵 24-Hr Local Delivery'}
                          {eo.expressDistanceKm ? ` · ${eo.expressDistanceKm} km` : ''} · Total: ₹{eo.totalAmount}
                          {eo.expressStatus === 'AWAITING_ARTISAN' ? ` · ⏳ ${formatSlaCountdown(eo.expressSlaExpiresAt)}` : ''}
                        </Text>

                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                          {eo.expressStatus === 'AWAITING_ARTISAN' && (
                            <>
                              <TouchableOpacity
                                style={styles.quoteActionBtnCompact}
                                onPress={() => handleExpressDecision(eo.id, 'ACCEPT')}
                              >
                                <Text style={styles.quoteActionBtnText}>✓ Accept 24-Hr Express</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.reqFilterPill, { borderColor: COLORS.dangerText }]}
                                onPress={() =>
                                  handleExpressDecision(eo.id, 'REJECT', 'Studio busy for same-day dispatch — auto-refunded')
                                }
                              >
                                <Text style={[styles.reqFilterText, { color: COLORS.dangerText }]}>✕ Reject (Auto-Refund)</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.reqFilterPill}
                                onPress={() => handleExpressDecision(eo.id, 'SIMULATE_SLA_EXPIRE')}
                              >
                                <Text style={styles.reqFilterText}>⏱ Test 60m SLA Timeout</Text>
                              </TouchableOpacity>
                            </>
                          )}
                          {eo.expressStatus === 'ACCEPTED' && (
                            <TouchableOpacity
                              style={styles.quoteActionBtnCompact}
                              onPress={() =>
                                handleExpressDecision(
                                  eo.id,
                                  eo.expressFulfillmentMode === 'STUDIO_PICKUP' ? 'READY_FOR_PICKUP' : 'OUT_FOR_DELIVERY'
                                )
                              }
                            >
                              <Text style={styles.quoteActionBtnText}>
                                {eo.expressFulfillmentMode === 'STUDIO_PICKUP'
                                  ? '📦 Mark Ready for Pickup'
                                  : '🛵 Mark Out for Delivery'}
                              </Text>
                            </TouchableOpacity>
                          )}
                          {(eo.expressStatus === 'READY_FOR_PICKUP' || eo.expressStatus === 'OUT_FOR_DELIVERY') && (
                            <TouchableOpacity
                              style={styles.buyerAcceptedBtnCompact}
                              onPress={() => handleExpressDecision(eo.id, 'MARK_COMPLETED')}
                            >
                              <Text style={styles.buyerAcceptedBtnCompactText}>
                                ✓ Mark Handed Over / Delivered (Release Escrow)
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {/* Seller Studio GPS & 24-Hr Express Settings */}
                <View style={[styles.orderCard, { borderLeftWidth: 4, borderLeftColor: COLORS.textPrimary }]}>
                  <Text style={[styles.sectionTitle, { fontSize: 15, marginBottom: 4 }]}>
                    📍 Studio GPS & 24-Hr Express Settings
                  </Text>
                  <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 10 }}>
                    Control whether nearby buyers within 20 km can book your studio for Studio Pickup or 24-Hr Local Delivery.
                  </Text>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <TouchableOpacity
                      style={[
                        styles.reqFilterPill,
                        sellerExpressSettings.express24HrEnabled && styles.reqFilterPillActive,
                      ]}
                      onPress={() =>
                        setSellerExpressSettings((prev: any) => ({
                          ...prev,
                          express24HrEnabled: !prev.express24HrEnabled,
                        }))
                      }
                    >
                      <Text
                        style={[
                          styles.reqFilterText,
                          sellerExpressSettings.express24HrEnabled && styles.reqFilterTextActive,
                        ]}
                      >
                        ⚡ 24-Hr Express: {sellerExpressSettings.express24HrEnabled ? 'ON' : 'OFF'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.reqFilterPill,
                        sellerExpressSettings.expressPickupEnabled && styles.reqFilterPillActive,
                      ]}
                      onPress={() =>
                        setSellerExpressSettings((prev: any) => ({
                          ...prev,
                          expressPickupEnabled: !prev.expressPickupEnabled,
                        }))
                      }
                    >
                      <Text
                        style={[
                          styles.reqFilterText,
                          sellerExpressSettings.expressPickupEnabled && styles.reqFilterTextActive,
                        ]}
                      >
                        🏠 Studio Pickup: {sellerExpressSettings.expressPickupEnabled ? 'ON' : 'OFF'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <TextInput
                      style={[styles.input, { flex: 1, minWidth: 110, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                      placeholder="Radius km (max 20)"
                      keyboardType="numeric"
                      value={String(sellerExpressSettings.expressRadiusKm)}
                      onChangeText={(v) => setSellerExpressSettings((prev: any) => ({ ...prev, expressRadiusKm: v }))}
                    />
                    <TextInput
                      style={[styles.input, { flex: 1, minWidth: 120, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                      placeholder="Local Delivery Fee ₹"
                      keyboardType="numeric"
                      value={String(sellerExpressSettings.expressDeliveryFee)}
                      onChangeText={(v) => setSellerExpressSettings((prev: any) => ({ ...prev, expressDeliveryFee: v }))}
                    />
                    <TextInput
                      style={[styles.input, { flex: 2, minWidth: 180, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                      placeholder="Studio Address"
                      value={String(sellerExpressSettings.studioAddress)}
                      onChangeText={(v) => setSellerExpressSettings((prev: any) => ({ ...prev, studioAddress: v }))}
                    />
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText }}>
                      {sellerExpressBanner || `GPS: ${sellerExpressSettings.studioLat}, ${sellerExpressSettings.studioLng}`}
                    </Text>
                    <TouchableOpacity
                      style={styles.quoteActionBtnCompact}
                      disabled={sellerExpressSaving}
                      onPress={handleSaveSellerExpressSettings}
                    >
                      <Text style={styles.quoteActionBtnText}>
                        {sellerExpressSaving ? 'Saving...' : 'Save Studio Express Settings'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Seller Pre-Dispatch Packing Guide & Evidence Upload */}
                <View style={[styles.orderCard, { borderLeftWidth: 4, borderLeftColor: COLORS.secondary }]}>
                  <Text style={[styles.sectionTitle, { fontSize: 15, marginBottom: 4 }]}>
                    📦 Packing Tutorial & Pre-Dispatch Proof Vault
                  </Text>
                  <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 10 }}>
                    Follow Admin's category packing guide and archive a pre-dispatch photo/video before courier pickup to stay protected in disputes.
                  </Text>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {['Pottery', 'Jewelry', 'Textiles', 'Metalcraft', 'Woodwork', 'Handicrafts'].map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.reqFilterPill, packingCategory === cat && styles.reqFilterPillActive]}
                        onPress={() => setPackingCategory(cat)}
                      >
                        <Text style={[styles.reqFilterText, packingCategory === cat && styles.reqFilterTextActive]}>{cat}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {(() => {
                    const pol = returnPolicies.find((p: any) => p.category === packingCategory);
                    let steps: string[] = [];
                    if (pol?.packingChecklistJson) {
                      try {
                        const parsed = JSON.parse(pol.packingChecklistJson);
                        if (Array.isArray(parsed)) steps = parsed;
                      } catch {}
                    }
                    return (
                      <View style={{ backgroundColor: COLORS.surfaceWarm, padding: 10, borderRadius: RADIUS.md, marginBottom: 10 }}>
                        <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.textPrimary }}>
                          🎬 {pol?.packingTutorialTitle || `${packingCategory} Safe Packing Guide`}
                        </Text>
                        {pol?.packingVideoUrl ? (
                          <Text style={{ fontFamily: FONTS.bodyMedium, fontSize: 11, color: COLORS.secondary, marginTop: 3 }}>
                            Video: {pol.packingVideoUrl}
                          </Text>
                        ) : null}
                        {steps.map((s, idx) => (
                          <Text key={idx} style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 3 }}>
                            • {s}
                          </Text>
                        ))}
                      </View>
                    );
                  })()}

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <TextInput
                      style={[styles.input, { flex: 1, minWidth: 160, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                      placeholder="Order ID (e.g. copy from below)"
                      value={packingOrderId}
                      onChangeText={setPackingOrderId}
                    />
                    <TouchableOpacity
                      style={{
                        flex: 2,
                        minWidth: 200,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderStyle: 'dashed',
                        borderColor: packingProofFile ? COLORS.secondary : COLORS.border,
                        backgroundColor: packingProofFile ? COLORS.secondarySoft : '#FFFFFF',
                      }}
                      onPress={() => pickMediaFile((file) => setPackingProofFile(file))}
                    >
                      <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary }} numberOfLines={1}>
                        {packingProofFile
                          ? `${packingProofFile.type?.startsWith('video/') ? '🎥' : '📷'} ${packingProofFile.name}`
                          : '📎 Choose Packing Photo / Video'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <TouchableOpacity
                      style={styles.reqFilterPill}
                      onPress={() => setPackingAckChecked(!packingAckChecked)}
                    >
                      <Text style={styles.reqFilterText}>
                        {packingAckChecked ? '☑ Packing checklist acknowledged' : '☐ Acknowledge packing checklist'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quoteActionBtnCompact}
                      disabled={packingSaving}
                      onPress={handleSavePackingProof}
                    >
                      <Text style={styles.quoteActionBtnText}>
                        {packingSaving ? 'Saving...' : 'Upload Pre-Dispatch Proof'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Seller Incoming Return & Replacement Triage */}
                {returnRequests.length > 0 && (
                  <View style={[styles.orderCard, { borderLeftWidth: 4, borderLeftColor: COLORS.primary }]}>
                    <Text style={[styles.sectionTitle, { fontSize: 15, marginBottom: 6 }]}>
                      🛠️ Return & Replacement Triage ({returnRequests.length})
                    </Text>
                    {returnRequests.map((rr: any) => (
                      <View
                        key={rr.id}
                        style={{ borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, marginTop: 10, gap: 6 }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                          <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.textPrimary }}>
                            {rr.requestType} · Order #{String(rr.orderId || '').slice(-8)}
                          </Text>
                          <View style={styles.infoPill}>
                            <Text style={styles.infoPillText}>{rr.status}</Text>
                          </View>
                        </View>
                        <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary }}>
                          Reason: {rr.reasonCode} {rr.buyerNote ? `· "${rr.buyerNote}"` : ''}
                        </Text>
                        {Array.isArray(rr.evidenceItems) && rr.evidenceItems.length > 0 && (
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                            {rr.evidenceItems.map((ev: any) => (
                              <TouchableOpacity
                                key={ev.id}
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  gap: 6,
                                  paddingHorizontal: 8,
                                  paddingVertical: 5,
                                  borderRadius: 6,
                                  backgroundColor: COLORS.surfaceWarm,
                                  borderWidth: 1,
                                  borderColor: COLORS.border,
                                }}
                                onPress={() => setPreviewEvidence(ev)}
                              >
                                <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.secondary }}>
                                  {ev.mediaType === 'VIDEO' ? '🎥 View Claim Video ↗' : '📷 View Claim Photo ↗'}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}

                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                          {rr.status === 'REQUESTED' && (
                            <>
                              <TouchableOpacity
                                style={styles.quoteActionBtnCompact}
                                onPress={() => handleSellerTriage(rr.id, 'APPROVE_RETURN', { preferNoReturn: false })}
                              >
                                <Text style={styles.quoteActionBtnText}>Approve Return</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.reqFilterPill}
                                onPress={() => handleSellerTriage(rr.id, 'APPROVE_RETURN', { preferNoReturn: true })}
                              >
                                <Text style={styles.reqFilterText}>No-Return Fragile Refund</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.reqFilterPill}
                                onPress={() =>
                                  handleSellerTriage(rr.id, 'APPROVE_REPLACEMENT', { preferNoReturn: true, remakeEtaDays: 3 })
                                }
                              >
                                <Text style={styles.reqFilterText}>Approve Replacement (3d ETA)</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.reqFilterPill}
                                onPress={() =>
                                  handleSellerTriage(rr.id, 'OFFER_PARTIAL_REFUND', {
                                    partialRefundAmount: Math.max(100, Math.round(Number(rr.order?.totalAmount || 500) * 0.25)),
                                  })
                                }
                              >
                                <Text style={styles.reqFilterText}>Offer 25% Partial Refund</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.reqFilterPill, { borderColor: COLORS.dangerText }]}
                                onPress={() => handleSellerTriage(rr.id, 'CONTEST', { sellerNote: 'Contested by artisan' })}
                              >
                                <Text style={[styles.reqFilterText, { color: COLORS.dangerText }]}>Contest → Admin</Text>
                              </TouchableOpacity>
                            </>
                          )}
                          {(rr.status === 'RETURN_IN_TRANSIT' || rr.status === 'RETURN_RECEIVED') && (
                            <>
                              <TouchableOpacity
                                style={styles.quoteActionBtnCompact}
                                onPress={() =>
                                  handleSellerReturnFulfill(rr.id, 'CONFIRM_RETURN_REFUND', { restockCatalogItem: true })
                                }
                              >
                                <Text style={styles.quoteActionBtnText}>Confirm Return & Refund (+1 Restock)</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.reqFilterPill, { borderColor: COLORS.dangerText }]}
                                onPress={() =>
                                  handleSellerReturnFulfill(rr.id, 'CONTEST_RETURN', { sellerNote: 'Returned item damaged/tampered' })
                                }
                              >
                                <Text style={[styles.reqFilterText, { color: COLORS.dangerText }]}>Contest Return → Admin</Text>
                              </TouchableOpacity>
                            </>
                          )}
                          {rr.status === 'APPROVED_REPLACEMENT' && (
                            <TouchableOpacity
                              style={styles.quoteActionBtnCompact}
                              onPress={() =>
                                handleSellerReturnFulfill(rr.id, 'DISPATCH_REPLACEMENT', {
                                  replacementCourier: 'Delhivery Express',
                                  replacementTrackingId: `REP-${Date.now().toString().slice(-6)}`,
                                })
                              }
                            >
                              <Text style={styles.quoteActionBtnText}>Dispatch Replacement</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
            {sellerSubTab === 'orders' && activeOrders.length > 0 && (
              <View style={styles.reqFilterRow}>
                {[
                  { key: 'all' as const, label: 'All Orders', count: sellerOrderCounts.all },
                  { key: 'to_ship' as const, label: 'To Ship', count: sellerOrderCounts.to_ship },
                  { key: 'shipped' as const, label: 'Shipped', count: sellerOrderCounts.shipped },
                  { key: 'delivered' as const, label: 'Delivered', count: sellerOrderCounts.delivered },
                  { key: 'disputed' as const, label: 'Disputed', count: sellerOrderCounts.disputed },
                ].map((ft) => {
                  const active = sellerOrderFilter === ft.key;
                  return (
                    <TouchableOpacity
                      key={ft.key}
                      style={[styles.reqFilterPill, active && styles.reqFilterPillActive]}
                      onPress={() => setSellerOrderFilter(ft.key)}
                    >
                      <Text style={[styles.reqFilterText, active && styles.reqFilterTextActive]}>
                        {ft.label}
                      </Text>
                      <View style={[styles.reqFilterCount, active && styles.reqFilterCountActive]}>
                        <Text style={[styles.reqFilterCountText, active && styles.reqFilterCountTextActive]}>
                          {ft.count}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {sellerSubTab === 'orders' &&
              activeOrders.filter((ord: any) => matchesOrderStatusFilter(ord, sellerOrderFilter)).length === 0 && (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    {activeOrders.length === 0
                      ? 'No orders to fulfill yet.'
                      : 'No orders match this fulfillment status.'}
                  </Text>
                  {activeOrders.length > 0 && (
                    <TouchableOpacity
                      style={[styles.quoteActionBtnCompact, { marginTop: 10, alignSelf: 'center' }]}
                      onPress={() => setSellerOrderFilter('all')}
                    >
                      <Text style={styles.quoteActionBtnText}>Show All Orders ({activeOrders.length})</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

            {sellerSubTab === 'orders' &&
              activeOrders
                .filter((ord: any) => matchesOrderStatusFilter(ord, sellerOrderFilter))
                .map((ord) => (
                <View key={ord.id} style={styles.sellerOrderCard}>
                  <View style={styles.requestHeader}>
                    <Text style={styles.orderIdText}>Order #{ord.id.slice(-8)}</Text>
                    <Text style={styles.priceHighlight}>
                      Payout: {BRAND.currencySymbol}
                      {Number(ord.artisanPayoutAmount ?? ord.totalAmount ?? 0).toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <Text style={styles.orderItemTitle}>
                    {ord.request?.requirement
                      ? `Custom: ${ord.request.requirement}`
                      : ord.productName || 'Catalog Craft Order'}
                  </Text>
                  {ord.couponCode && Number(ord.discountAmount || 0) > 0 && (
                    <View
                      style={{
                        backgroundColor:
                          ord.couponFundedBy === 'PLATFORM'
                            ? COLORS.successBg
                            : ord.couponFundedBy === 'CO_FUNDED'
                            ? COLORS.secondarySoft
                            : COLORS.surfaceWarm,
                        borderRadius: RADIUS.sm,
                        paddingHorizontal: 9,
                        paddingVertical: 6,
                        marginTop: 4,
                        marginBottom: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: FONTS.bodySemiBold,
                          fontSize: 11,
                          color:
                            ord.couponFundedBy === 'PLATFORM'
                              ? COLORS.successText
                              : ord.couponFundedBy === 'CO_FUNDED'
                              ? COLORS.secondary
                              : COLORS.textPrimary,
                        }}
                      >
                        {ord.couponFundedBy === 'PLATFORM'
                          ? `🛡️ Platform Promo (${ord.couponCode}): Buyer paid ${BRAND.currencySymbol}${Number(ord.totalAmount).toLocaleString('en-IN')} + ${BRAND.currencySymbol}${Number(ord.platformSubsidyAmount).toLocaleString('en-IN')} Platform Subsidy → Your Profit 100% Protected (${BRAND.currencySymbol}${Number(ord.artisanPayoutAmount ?? ord.totalAmount).toLocaleString('en-IN')})`
                          : ord.couponFundedBy === 'CO_FUNDED'
                          ? `🤝 Co-Funded (${ord.couponCode}): Buyer paid ${BRAND.currencySymbol}${Number(ord.totalAmount).toLocaleString('en-IN')} + ${BRAND.currencySymbol}${Number(ord.platformSubsidyAmount).toLocaleString('en-IN')} Platform Share (Studio share −${BRAND.currencySymbol}${Number(ord.sellerDiscountAmount).toLocaleString('en-IN')}) → Payout ${BRAND.currencySymbol}${Number(ord.artisanPayoutAmount ?? ord.totalAmount).toLocaleString('en-IN')}`
                          : `🏷️ Studio Coupon (${ord.couponCode}): −${BRAND.currencySymbol}${Number(ord.sellerDiscountAmount || ord.discountAmount).toLocaleString('en-IN')} studio discount → Payout ${BRAND.currencySymbol}${Number(ord.artisanPayoutAmount ?? ord.totalAmount).toLocaleString('en-IN')}`}
                      </Text>
                    </View>
                  )}
                  {(ord.deliveryPincode || ord.request?.pincode) && (
                    <Text style={styles.pincodeText}>
                      Ship to Pincode: {ord.deliveryPincode || ord.request?.pincode}
                    </Text>
                  )}
                  <Text style={styles.statusLine}>
                    Escrow Vault:{' '}
                    <Text
                      style={[
                        styles.statusHighlight,
                        {
                          color:
                            ord.paymentStatus === 'RELEASED_TO_SELLER'
                              ? COLORS.successText
                              : COLORS.warningText,
                        },
                      ]}
                    >
                      {ord.paymentStatus}
                    </Text>
                  </Text>
                  <Text style={styles.statusLine}>
                    Fulfillment State: <Text style={styles.statusHighlight}>{ord.orderStatus}</Text>
                  </Text>

                  <View style={styles.sellerActionRow}>
                    {ord.orderStatus === 'CONFIRMED' && (
                      <TouchableOpacity
                        style={styles.prodActionBtn}
                        onPress={() => handleUpdateOrderStatus(ord.id, 'IN_PRODUCTION')}
                      >
                        <Text style={styles.prodActionBtnText}>Mark In Production</Text>
                      </TouchableOpacity>
                    )}

                    {ord.orderStatus === 'IN_PRODUCTION' && (
                      <TouchableOpacity
                        style={styles.shipActionBtn}
                        onPress={() => setShippingOrderId(ord.id)}
                      >
                        <Text style={styles.shipActionBtnText}>Dispatch & Add Tracking</Text>
                      </TouchableOpacity>
                    )}

                    {ord.orderStatus === 'SHIPPED' && (
                      <View style={styles.dispatchedBox}>
                        <Text style={styles.dispatchedText}>Dispatched ({ord.trackingNumber})</Text>
                      </View>
                    )}

                    {ord.orderStatus === 'DELIVERED' && (
                      <View style={styles.deliveredBox}>
                        <Text style={styles.deliveredText}>
                          {ord.paymentStatus === 'RELEASED_TO_SELLER'
                            ? '✓ Payout Cleared to Account'
                            : 'Delivered. 10-day settlement countdown active.'}
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      style={styles.sellerChatBtn}
                      onPress={() => openChat(ord.id)}
                    >
                      <Text style={styles.sellerChatBtnText}>💬 Chat Buyer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

            {/* SELLER TAB 3: MY LISTINGS */}
            {sellerSubTab === 'listings' && (
              <View>
                <View style={styles.listingsHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sectionTitle}>Published Craft Catalog</Text>
                    <Text style={styles.tabSubDesc}>
                      Edit existing listings or move slow-moving stock to Clearance anytime.
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.addCraftBtn}
                    onPress={openCreateListingModal}
                  >
                    <Text style={styles.addCraftBtnText}>+ List New Craft</Text>
                  </TouchableOpacity>
                </View>

                {sellerListings.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>
                      {activeStudioName} has no listed crafts yet. Tap "+ List New Craft" to publish your first item.
                    </Text>
                  </View>
                ) : (
                  sellerListings.map((item) => {
                    const isClearance = item.type === 'Deals/Clearance' || Boolean(item.deal);
                    const isLocked = Boolean(item.isPriceLocked);
                    const isCustom = item.type === 'Custom Order';
                    const availQty = Math.max(0, item.availableQuantity ?? item.totalQuantity ?? 10);
                    const totalQty = Math.max(1, item.totalQuantity ?? 10, availQty);
                    const bookedPct =
                      item.bookedPercent ?? Math.round(((totalQty - availQty) / totalQty) * 100);
                    const isOutOfStock = !isCustom && availQty <= 0;
                    const isLowStock = !isCustom && !isOutOfStock && bookedPct >= 75;
                    return (
                      <View key={item.id} style={styles.sellerListingCard}>
                        {(() => {
                          const useUploaded = Boolean(item.imageUrl) && !failedImageIds[item.id];
                          return (
                            <View style={{ position: 'relative' }}>
                              <Image
                                source={
                                  useUploaded
                                    ? { uri: item.imageUrl as string }
                                    : getDefaultCraftImage(item.category)
                                }
                                style={styles.sellerListingThumb}
                                resizeMode="cover"
                                onError={() => {
                                  if (useUploaded) {
                                    setFailedImageIds((prev) => ({ ...prev, [item.id]: true }));
                                  }
                                }}
                              />
                              {!useUploaded && (
                                <View
                                  style={{
                                    position: 'absolute',
                                    left: 4,
                                    right: 4,
                                    bottom: 4,
                                    backgroundColor: 'rgba(20, 20, 20, 0.68)',
                                    paddingHorizontal: 4,
                                    paddingVertical: 2,
                                    borderRadius: 4,
                                    alignItems: 'center',
                                  }}
                                >
                                  <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 8, color: '#FFFFFF' }}>
                                    Default Photo
                                  </Text>
                                </View>
                              )}
                            </View>
                          );
                        })()}

                        <View style={styles.sellerListingInfo}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <Text style={styles.adminItemTitle} numberOfLines={1}>
                              {item.name}
                            </Text>
                            {isClearance && (
                              <View
                                style={{
                                  backgroundColor: COLORS.primarySoft,
                                  paddingHorizontal: 7,
                                  paddingVertical: 2,
                                  borderRadius: RADIUS.pill,
                                }}
                              >
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.primary }}>
                                  CLEARANCE
                                </Text>
                              </View>
                            )}
                            {isLocked && (
                              <View
                                style={{
                                  backgroundColor: COLORS.warningBg,
                                  paddingHorizontal: 7,
                                  paddingVertical: 2,
                                  borderRadius: RADIUS.pill,
                                }}
                              >
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.warningText }}>
                                  🔒 BOOKED ({item.activeBookingsCount || 1}) • AMOUNT LOCKED
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.captionText}>
                            {item.category} • {item.occasion || 'Cultural'} • {item.type}
                          </Text>
                          {!isCustom && (
                            <Text
                              style={{
                                fontFamily: FONTS.bodySemiBold,
                                fontSize: 11,
                                marginTop: 2,
                                color: isOutOfStock
                                  ? COLORS.dangerText
                                  : isLowStock
                                  ? COLORS.warningText
                                  : COLORS.successText,
                              }}
                            >
                              {isOutOfStock
                                ? `Out of Stock (0 / ${totalQty} left)`
                                : isLowStock
                                ? `🔥 Last few stocks: ${availQty} / ${totalQty} left (${bookedPct}% booked)`
                                : `Stock: ${availQty} / ${totalQty} available`}
                            </Text>
                          )}
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
                            <Text style={styles.productPrice}>
                              {item.price} {item.deal ? `(${item.deal})` : ''}
                            </Text>
                            <View
                              style={{
                                backgroundColor: '#F6F1EA',
                                borderWidth: 1,
                                borderColor: COLORS.border,
                                borderRadius: 999,
                                paddingHorizontal: 8,
                                paddingVertical: 2,
                              }}
                            >
                              <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.textSecondary }}>
                                👁 {Number(item.viewCount ?? 0)} {Number(item.viewCount ?? 0) === 1 ? 'view' : 'views'}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {!isClearance && !isLocked && (
                            <TouchableOpacity
                              style={{
                                backgroundColor: COLORS.primarySoft,
                                borderWidth: 1,
                                borderColor: COLORS.primary,
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: RADIUS.sm,
                              }}
                              onPress={() => openEditListingModal(item, true)}
                            >
                              <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.primary }}>
                                Move to Clearance
                              </Text>
                            </TouchableOpacity>
                          )}

                          <TouchableOpacity
                            style={{
                              backgroundColor: COLORS.secondarySoft,
                              paddingHorizontal: 10,
                              paddingVertical: 6,
                              borderRadius: RADIUS.sm,
                            }}
                            onPress={() => openEditListingModal(item, false)}
                          >
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.secondary }}>
                              {isLocked ? 'Edit Info / Stock' : 'Edit'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.deleteListingBtn}
                            onPress={() => handleDeleteSellerListing(item.id)}
                          >
                            <Text style={styles.deleteListingBtnText}>Remove</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* SELLER TAB 4: MY STUDIO PROFILE */}
            {/* SELLER TAB: COUPONS & CO-FUNDED CAMPAIGNS */}
            {sellerSubTab === 'coupons' && (
              <View style={{ gap: 16 }}>
                {/* Co-Funded Opt-In Campaigns */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminSectionTitle}>🤝 Platform Co-Funded Campaigns (Opt-In)</Text>
                  <Text style={[styles.captionText, { marginBottom: 10 }]}>
                    Join festive campaigns where the platform shares the discount with your studio. Your studio is only included if you explicitly opt in.
                  </Text>
                  {sellerCoupons.filter((c) => c.fundedBy === 'CO_FUNDED' && c.createdByRole === 'ADMIN').length === 0 ? (
                    <Text style={styles.emptyText}>No platform-initiated co-funded campaigns open right now.</Text>
                  ) : (
                    sellerCoupons
                      .filter((c) => c.fundedBy === 'CO_FUNDED' && c.createdByRole === 'ADMIN')
                      .map((c) => {
                        const joined = (c.optedInSellerList || []).includes(activeSellerId);
                        const sellerShare = 100 - (c.platformSharePercent || 50);
                        return (
                          <View
                            key={c.id}
                            style={{
                              borderWidth: 1,
                              borderColor: joined ? COLORS.primary : COLORS.border,
                              backgroundColor: joined ? COLORS.primarySoft : COLORS.surface,
                              borderRadius: RADIUS.md,
                              padding: 12,
                              marginBottom: 10,
                            }}
                          >
                            <View style={styles.adminRowBetween}>
                              <View style={{ flex: 1, paddingRight: 8 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <Text style={styles.adminItemTitle}>{c.code}</Text>
                                  <View style={{ backgroundColor: COLORS.secondarySoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill }}>
                                    <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.secondary }}>
                                      {c.platformSharePercent}% PLATFORM / {sellerShare}% STUDIO
                                    </Text>
                                  </View>
                                  {!c.isActive && (
                                    <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.dangerText }}>
                                      PAUSED
                                    </Text>
                                  )}
                                </View>
                                <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary, marginTop: 2 }}>
                                  {c.title} • {c.discountType === 'FLAT' ? `${BRAND.currencySymbol}${c.discountValue} OFF` : `${c.discountValue}% OFF${c.maxDiscount ? ` (up to ${BRAND.currencySymbol}${c.maxDiscount})` : ''}`}
                                </Text>
                                <Text style={styles.captionText}>
                                  Min order {BRAND.currencySymbol}{c.minOrderValue} • {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ''} redeemed • {(c.optedInSellerList || []).length} studio(s) joined
                                </Text>
                              </View>
                              <TouchableOpacity
                                style={{
                                  backgroundColor: joined ? COLORS.surface : COLORS.primary,
                                  borderWidth: 1,
                                  borderColor: COLORS.primary,
                                  minHeight: 30,
                                  paddingHorizontal: 10,
                                  paddingVertical: 5,
                                  borderRadius: RADIUS.sm,
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}
                                onPress={() => handleToggleCoFundedOptIn(c, joined)}
                              >
                                <Text
                                  style={{
                                    fontFamily: FONTS.bodyBold,
                                    fontSize: 12,
                                    color: joined ? COLORS.primary : '#FFFFFF',
                                  }}
                                >
                                  {joined ? 'Opted In ✓ (Leave)' : 'Join Campaign'}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })
                  )}
                </View>

                {/* Create Studio Coupon OR Pitch Co-Funded Campaign to Admin */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminSectionTitle}>
                    {sFundingMode === 'CO_FUNDED'
                      ? '🤝 Pitch Co-Funded Campaign to Admin'
                      : '+ Create Studio Coupon (100% Seller-Funded)'}
                  </Text>
                  <Text style={[styles.captionText, { marginBottom: 10 }]}>
                    {sFundingMode === 'CO_FUNDED'
                      ? `Propose a festival or seasonal discount split for ${activeStudioName}. Admin can set a platform budget cap on approval, while your proposed split % stays untouched.`
                      : `Valid exclusively on catalog crafts from ${activeStudioName}. Discount is deducted from your studio payout.`}
                  </Text>

                  <Text style={styles.inputLabel}>Funding Mode</Text>
                  <View style={styles.chipPickerRow}>
                    <TouchableOpacity
                      style={[styles.pickerChip, sFundingMode === 'SELLER' && styles.pickerChipActive]}
                      onPress={() => setSFundingMode('SELLER')}
                    >
                      <Text style={[styles.pickerChipText, sFundingMode === 'SELLER' && styles.pickerChipTextActive]}>
                        100% Studio-Funded (Instant)
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pickerChip, sFundingMode === 'CO_FUNDED' && styles.pickerChipActive]}
                      onPress={() => setSFundingMode('CO_FUNDED')}
                    >
                      <Text style={[styles.pickerChipText, sFundingMode === 'CO_FUNDED' && styles.pickerChipTextActive]}>
                        🤝 Pitch Co-Funded to Admin
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {sFundingMode === 'CO_FUNDED' && (
                    <View
                      style={{
                        backgroundColor: COLORS.secondarySoft,
                        borderRadius: RADIUS.md,
                        padding: 10,
                        marginBottom: 12,
                      }}
                    >
                      <Text style={styles.inputLabel}>
                        Requested Platform Subsidy % (Your studio funds{' '}
                        {Math.max(10, 100 - Math.min(90, Math.max(10, Number(sRequestedPlatformShare) || 50)))}%)
                      </Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        placeholder="e.g. 50"
                        value={sRequestedPlatformShare}
                        onChangeText={(v) => setSRequestedPlatformShare(v.replace(/[^0-9]/g, ''))}
                      />
                      <Text style={styles.inputLabel}>Festival / Campaign Pitch Note for Admin</Text>
                      <TextInput
                        style={[styles.modalInput, { marginBottom: 0 }]}
                        placeholder="e.g. Pongal terracotta collection launch — expecting 30+ orders"
                        value={sProposalNotes}
                        onChangeText={setSProposalNotes}
                      />
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 150 }}>
                      <Text style={styles.inputLabel}>Coupon Code *</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="e.g. CLAY15"
                        autoCapitalize="characters"
                        value={sCouponCode}
                        onChangeText={(v) => setSCouponCode(v.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 180 }}>
                      <Text style={styles.inputLabel}>Offer Title</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="e.g. Repeat Customer Appreciation"
                        value={sCouponTitle}
                        onChangeText={setSCouponTitle}
                      />
                    </View>
                  </View>

                  <Text style={styles.inputLabel}>Discount Type</Text>
                  <View style={styles.chipPickerRow}>
                    {(['PERCENTAGE', 'FLAT'] as const).map((dt) => (
                      <TouchableOpacity
                        key={dt}
                        style={[styles.pickerChip, sDiscountType === dt && styles.pickerChipActive]}
                        onPress={() => setSDiscountType(dt)}
                      >
                        <Text style={[styles.pickerChipText, sDiscountType === dt && styles.pickerChipTextActive]}>
                          {dt === 'PERCENTAGE' ? '% Percentage' : `${BRAND.currencySymbol} Flat Amount`}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 120 }}>
                      <Text style={styles.inputLabel}>
                        {sDiscountType === 'PERCENTAGE' ? 'Discount % *' : `Flat Off (${BRAND.currencySymbol}) *`}
                      </Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={sDiscountValue}
                        onChangeText={(v) => setSDiscountValue(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                    {sDiscountType === 'PERCENTAGE' && (
                      <View style={{ flex: 1, minWidth: 120 }}>
                        <Text style={styles.inputLabel}>Max Cap ({BRAND.currencySymbol})</Text>
                        <TextInput
                          style={styles.modalInput}
                          keyboardType="numeric"
                          placeholder="e.g. 300"
                          value={sMaxDiscount}
                          onChangeText={(v) => setSMaxDiscount(v.replace(/[^0-9]/g, ''))}
                        />
                      </View>
                    )}
                    <View style={{ flex: 1, minWidth: 120 }}>
                      <Text style={styles.inputLabel}>Min Order ({BRAND.currencySymbol})</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={sMinOrder}
                        onChangeText={(v) => setSMinOrder(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Text style={styles.inputLabel}>Usage Limit</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={sUsageLimit}
                        onChangeText={(v) => setSUsageLimit(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Text style={styles.inputLabel}>Uses / Buyer</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={sPerBuyerLimit}
                        onChangeText={(v) => setSPerBuyerLimit(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Text style={styles.inputLabel}>Valid (Days)</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={sExpiryDays}
                        onChangeText={(v) => setSExpiryDays(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                  </View>

                  <View style={[styles.chipPickerRow, { marginTop: 4 }]}>
                    <TouchableOpacity
                      style={[styles.pickerChip, sVisibility === 'PUBLIC' && styles.pickerChipActive]}
                      onPress={() => setSVisibility('PUBLIC')}
                    >
                      <Text style={[styles.pickerChipText, sVisibility === 'PUBLIC' && styles.pickerChipTextActive]}>
                        Public (Shown at Checkout)
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pickerChip, sVisibility === 'PRIVATE' && styles.pickerChipActive]}
                      onPress={() => setSVisibility('PRIVATE')}
                    >
                      <Text style={[styles.pickerChipText, sVisibility === 'PRIVATE' && styles.pickerChipTextActive]}>
                        Private (Manual Code)
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pickerChip, sAllowClearance && styles.pickerChipActive]}
                      onPress={() => setSAllowClearance((v) => !v)}
                    >
                      <Text style={[styles.pickerChipText, sAllowClearance && styles.pickerChipTextActive]}>
                        {sAllowClearance ? '✓ Valid on Clearance' : 'Block on Clearance'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.submitCustomBtn, { backgroundColor: COLORS.secondary, marginTop: 10 }, isSavingCoupon && { opacity: 0.6 }]}
                    disabled={isSavingCoupon}
                    onPress={handleCreateSellerCoupon}
                  >
                    <Text style={styles.submitCustomBtnText}>
                      {isSavingCoupon
                        ? 'Submitting...'
                        : sFundingMode === 'CO_FUNDED'
                        ? 'Submit Co-Funded Pitch for Admin Approval'
                        : 'Publish Studio Coupon'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Studio's Own Coupons & Co-Funded Pitches List */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminSectionTitle}>
                    My Studio Coupons & Pitches (
                    {
                      sellerCoupons.filter(
                        (c) =>
                          c.fundedBy === 'SELLER' ||
                          (c.fundedBy === 'CO_FUNDED' && c.createdByRole === 'SELLER')
                      ).length
                    }
                    )
                  </Text>
                  {sellerCoupons.filter(
                    (c) =>
                      c.fundedBy === 'SELLER' ||
                      (c.fundedBy === 'CO_FUNDED' && c.createdByRole === 'SELLER')
                  ).length === 0 ? (
                    <Text style={styles.emptyText}>No studio coupons or pitches created yet for {activeStudioName}.</Text>
                  ) : (
                    sellerCoupons
                      .filter(
                        (c) =>
                          c.fundedBy === 'SELLER' ||
                          (c.fundedBy === 'CO_FUNDED' && c.createdByRole === 'SELLER')
                      )
                      .map((c) => {
                        const status = c.approvalStatus || 'APPROVED';
                        const isPending = status === 'PENDING_APPROVAL';
                        const isRejected = status === 'REJECTED';
                        return (
                          <View
                            key={c.id}
                            style={{
                              borderWidth: 1,
                              borderColor: isPending ? '#FDE68A' : isRejected ? '#FECACA' : COLORS.border,
                              borderRadius: RADIUS.md,
                              padding: 12,
                              marginBottom: 10,
                              backgroundColor: COLORS.surface,
                            }}
                          >
                            <View style={styles.adminRowBetween}>
                              <View style={{ flex: 1, paddingRight: 8 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <Text style={styles.adminItemTitle}>{c.code}</Text>
                                  {c.fundedBy === 'CO_FUNDED' && (
                                    <View style={{ backgroundColor: COLORS.secondarySoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill }}>
                                      <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.secondary }}>
                                        🤝 CO-FUNDED {c.platformSharePercent}/{100 - c.platformSharePercent}
                                      </Text>
                                    </View>
                                  )}
                                  <View
                                    style={{
                                      backgroundColor: isPending
                                        ? COLORS.warningBg
                                        : isRejected
                                        ? COLORS.dangerBg
                                        : c.isActive
                                        ? COLORS.successBg
                                        : COLORS.dangerBg,
                                      paddingHorizontal: 7,
                                      paddingVertical: 2,
                                      borderRadius: RADIUS.pill,
                                    }}
                                  >
                                    <Text
                                      style={{
                                        fontFamily: FONTS.bodyBold,
                                        fontSize: 10,
                                        color: isPending
                                          ? COLORS.warningText
                                          : isRejected
                                          ? COLORS.dangerText
                                          : c.isActive
                                          ? COLORS.successText
                                          : COLORS.dangerText,
                                      }}
                                    >
                                      {isPending
                                        ? '⏳ PENDING ADMIN APPROVAL'
                                        : isRejected
                                        ? '❌ REJECTED'
                                        : c.isActive
                                        ? 'ACTIVE'
                                        : 'PAUSED'}
                                    </Text>
                                  </View>
                                  <View style={{ backgroundColor: COLORS.surfaceWarm, paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill }}>
                                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 10, color: COLORS.textSecondary }}>
                                      {c.visibility}
                                    </Text>
                                  </View>
                                  {c.isLockedForEdit && (
                                    <View style={{ backgroundColor: COLORS.warningBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill }}>
                                      <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.warningText }}>
                                        🔒 TERMS LOCKED ({c.usedCount} USED)
                                      </Text>
                                    </View>
                                  )}
                                </View>
                                <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary, marginTop: 2 }}>
                                  {c.discountType === 'FLAT'
                                    ? `${BRAND.currencySymbol}${c.discountValue} OFF`
                                    : `${c.discountValue}% OFF${c.maxDiscount ? ` (max ${BRAND.currencySymbol}${c.maxDiscount})` : ''}`} • Min {BRAND.currencySymbol}{c.minOrderValue}
                                </Text>
                                <Text style={styles.captionText}>
                                  Redemptions: {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''} • Total discount: {BRAND.currencySymbol}{Number(c.totalDiscountSpent || 0).toLocaleString('en-IN')}
                                  {c.fundedBy === 'CO_FUNDED' && c.maxTotalSpend
                                    ? ` • Approved Platform Cap: ${BRAND.currencySymbol}${Number(c.maxTotalSpend).toLocaleString('en-IN')}`
                                    : ''}
                                </Text>
                                {c.adminReviewNotes && (
                                  <Text
                                    style={{
                                      fontFamily: FONTS.bodySemiBold,
                                      fontSize: 11,
                                      color: isRejected ? COLORS.dangerText : COLORS.successText,
                                      marginTop: 3,
                                    }}
                                  >
                                    Admin Note: "{c.adminReviewNotes}"
                                  </Text>
                                )}
                              </View>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                {status === 'APPROVED' && c.fundedBy === 'SELLER' && (
                                  <TouchableOpacity
                                    style={{
                                      backgroundColor: COLORS.secondarySoft,
                                      paddingHorizontal: 10,
                                      paddingVertical: 6,
                                      borderRadius: RADIUS.sm,
                                    }}
                                    onPress={() => handleToggleCouponActive(c, 'SELLER')}
                                  >
                                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.secondary }}>
                                      {c.isActive ? 'Pause' : 'Resume'}
                                    </Text>
                                  </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                  style={{
                                    backgroundColor: COLORS.dangerBg,
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: RADIUS.sm,
                                  }}
                                  onPress={() => handleDeleteOrArchiveCoupon(c)}
                                >
                                  <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.dangerText }}>
                                    {c.usedCount > 0 ? 'Archive' : 'Delete'}
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })
                  )}
                </View>
              </View>
            )}

            {sellerSubTab === 'profile' && (
              <SellerProfileEditor
                key={activeSellerId}
                sellerId={activeSellerId}
                onProfileSaved={(name) => {
                  setActiveStudioName(name);
                  fetchArtisanDirectory();
                }}
              />
            )}
          </ScrollView>
        </View>
      ) : (
        /* ================= ADMIN PORTAL VIEW ================= */
        <View style={styles.adminContainer}>
          <View style={styles.adminHeader}>
            <View style={styles.adminGovernancePill}>
              <Text style={styles.adminGovernanceText}>Governance & Escrow</Text>
            </View>
            <Text style={styles.adminTitle}>Platform Administration</Text>
            <Text style={styles.subGreeting}>User management, catalog integrity, and dispute mediation</Text>

            <View style={styles.adminTabsRow}>
              <TouchableOpacity
                onPress={() => setAdminSection('users')}
                style={[styles.adminTabBtn, adminSection === 'users' && styles.adminTabBtnActive]}
              >
                <Text style={[styles.adminTabText, adminSection === 'users' && styles.adminTabTextActive]}>
                  User Accounts ({adminUsers.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setAdminSection('products')}
                style={[styles.adminTabBtn, adminSection === 'products' && styles.adminTabBtnActive]}
              >
                <Text style={[styles.adminTabText, adminSection === 'products' && styles.adminTabTextActive]}>
                  Seller Listings & Pricing
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setAdminSection('disputes')}
                style={[styles.adminTabBtn, adminSection === 'disputes' && styles.adminTabBtnActive]}
              >
                <Text style={[styles.adminTabText, adminSection === 'disputes' && styles.adminTabTextActive]}>
                  Disputes & Escrow ({disputes.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.adminTabBtn, adminSection === 'coupons' && styles.adminTabBtnActive]}
                onPress={() => setAdminSection('coupons')}
              >
                <Text style={[styles.adminTabText, adminSection === 'coupons' && styles.adminTabTextActive]}>
                  Coupons ({allCoupons.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.adminTabBtn, adminSection === 'policies' && styles.adminTabBtnActive]}
                onPress={() => setAdminSection('policies')}
              >
                <Text style={[styles.adminTabText, adminSection === 'policies' && styles.adminTabTextActive]}>
                  Return Policies ({returnPolicies.length || 6})
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.adminScrollContent} showsVerticalScrollIndicator={false}>
            {/* Admin 4-Card Interactive Bento KPI Strip */}
            <View testID="adminBentoStrip" style={[styles.bentoGrid, isDesktop && styles.bentoGridDesktop]}>
              <TouchableOpacity
                style={[styles.bentoCard, adminSection === 'users' && styles.bentoCardAdminActive]}
                activeOpacity={0.85}
                onPress={() => setAdminSection('users')}
              >
                <Text style={styles.bentoLabel}>USER ACCOUNTS</Text>
                <View style={styles.bentoValRow}>
                  <Text style={styles.bentoValue}>{adminKpis.totalUsers}</Text>
                  <Text style={styles.bentoSub}>
                    {adminKpis.buyers}B · {adminKpis.artisans}S
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.bentoCard, adminSection === 'products' && styles.bentoCardAdminActive]}
                activeOpacity={0.85}
                onPress={() => setAdminSection('products')}
              >
                <Text style={styles.bentoLabel}>CATALOG LISTINGS</Text>
                <View style={styles.bentoValRow}>
                  <Text style={[styles.bentoValue, { color: COLORS.secondary }]}>
                    {adminKpis.totalListings}
                  </Text>
                  <Text style={styles.bentoSub}>live crafts</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.bentoCard,
                  adminKpis.activeDisputes > 0 && styles.bentoCardDanger,
                  adminSection === 'disputes' && styles.bentoCardAdminActive,
                ]}
                activeOpacity={0.85}
                onPress={() => setAdminSection('disputes')}
              >
                <Text style={styles.bentoLabel}>ACTIVE DISPUTES</Text>
                <View style={styles.bentoValRow}>
                  <Text
                    style={[
                      styles.bentoValue,
                      { color: adminKpis.activeDisputes > 0 ? COLORS.dangerText : COLORS.successText },
                    ]}
                  >
                    {adminKpis.activeDisputes}
                  </Text>
                  <Text style={styles.bentoSub}>
                    {adminKpis.activeDisputes > 0 ? 'needs review' : 'all clear'}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.bentoCard,
                  adminKpis.pendingPitches > 0 && styles.bentoCardWarning,
                  adminSection === 'coupons' && styles.bentoCardAdminActive,
                ]}
                activeOpacity={0.85}
                onPress={() => setAdminSection('coupons')}
              >
                <Text style={styles.bentoLabel}>COUPON PITCHES</Text>
                <View style={styles.bentoValRow}>
                  <Text
                    style={[
                      styles.bentoValue,
                      { color: adminKpis.pendingPitches > 0 ? COLORS.warningText : COLORS.primary },
                    ]}
                  >
                    {adminKpis.pendingPitches > 0 ? adminKpis.pendingPitches : adminKpis.totalCoupons}
                  </Text>
                  <Text style={styles.bentoSub}>
                    {adminKpis.pendingPitches > 0 ? 'pending approval' : 'active promos'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {adminSection === 'coupons' && (
              <View style={{ gap: 16 }}>
                {/* Summary KPIs */}
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                  <View style={[styles.adminSectionCard, { flex: 1, minWidth: 140, marginBottom: 0 }]}>
                    <Text style={styles.captionText}>Active Coupons</Text>
                    <Text style={[styles.priceHighlight, { fontSize: 20, marginTop: 2 }]}>
                      {allCoupons.filter((c) => c.isActive).length} / {allCoupons.length}
                    </Text>
                  </View>
                  <View style={[styles.adminSectionCard, { flex: 1, minWidth: 140, marginBottom: 0 }]}>
                    <Text style={styles.captionText}>Total Redemptions</Text>
                    <Text style={[styles.priceHighlight, { fontSize: 20, marginTop: 2 }]}>
                      {allCoupons.reduce((acc, c) => acc + (c.usedCount || 0), 0)}
                    </Text>
                  </View>
                  <View style={[styles.adminSectionCard, { flex: 1, minWidth: 160, marginBottom: 0 }]}>
                    <Text style={styles.captionText}>Platform Subsidy Burn</Text>
                    <Text style={[styles.priceHighlight, { fontSize: 20, marginTop: 2, color: COLORS.primary }]}>
                      {BRAND.currencySymbol}
                      {allCoupons
                        .reduce((acc, c) => acc + Number(c.totalPlatformSubsidy || 0), 0)
                        .toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>

                {/* Pending Seller Co-Funded Pitches Review Queue */}
                {allCoupons.filter((c) => c.approvalStatus === 'PENDING_APPROVAL').length > 0 && (
                  <View
                    style={[
                      styles.adminSectionCard,
                      { borderWidth: 1.5, borderColor: '#F59E0B', backgroundColor: '#FFFBEB' },
                    ]}
                  >
                    <Text style={[styles.adminSectionTitle, { color: COLORS.warningText }]}>
                      ⏳ Pending Seller Co-Funded Pitches (
                      {allCoupons.filter((c) => c.approvalStatus === 'PENDING_APPROVAL').length})
                    </Text>
                    <Text style={[styles.captionText, { marginBottom: 10 }]}>
                      Review each studio's proposal. Set a Platform Budget Cap (maxTotalSpend) to bound company spend — the seller's proposed split % stays untouched.
                    </Text>

                    {allCoupons
                      .filter((c) => c.approvalStatus === 'PENDING_APPROVAL')
                      .map((c) => {
                        const sellerShare = 100 - (c.platformSharePercent || 50);
                        return (
                          <View
                            key={c.id}
                            style={{
                              backgroundColor: COLORS.surface,
                              borderWidth: 1,
                              borderColor: '#FDE68A',
                              borderRadius: RADIUS.md,
                              padding: 12,
                              marginBottom: 10,
                            }}
                          >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <Text style={styles.adminItemTitle}>{c.code}</Text>
                              <View style={{ backgroundColor: COLORS.secondarySoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.pill }}>
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.secondary }}>
                                  🔒 PROPOSED SPLIT: {c.platformSharePercent}% PLATFORM / {sellerShare}% STUDIO
                                </Text>
                              </View>
                              <Text style={styles.captionText}>by {c.sellerName || c.sellerId}</Text>
                            </View>

                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary, marginTop: 4 }}>
                              {c.title} • {c.discountType === 'FLAT' ? `${BRAND.currencySymbol}${c.discountValue} OFF` : `${c.discountValue}% OFF${c.maxDiscount ? ` (cap ${BRAND.currencySymbol}${c.maxDiscount})` : ''}`} • Min {BRAND.currencySymbol}{c.minOrderValue} • Limit {c.usageLimit || '∞'} uses
                            </Text>

                            {c.proposalNotes && (
                              <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginTop: 4 }}>
                                Seller Pitch: "{c.proposalNotes}"
                              </Text>
                            )}

                            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                              <View style={{ flex: 1, minWidth: 150 }}>
                                <Text style={styles.inputLabel}>Platform Budget Cap ({BRAND.currencySymbol})</Text>
                                <TextInput
                                  style={[styles.modalInput, { marginBottom: 0 }]}
                                  keyboardType="numeric"
                                  placeholder="e.g. 10000"
                                  value={reviewBudgetCaps[c.id] ?? '10000'}
                                  onChangeText={(v) =>
                                    setReviewBudgetCaps((prev) => ({
                                      ...prev,
                                      [c.id]: v.replace(/[^0-9]/g, ''),
                                    }))
                                  }
                                />
                              </View>
                              <View style={{ flex: 2, minWidth: 200 }}>
                                <Text style={styles.inputLabel}>Admin Note / Rejection Reason</Text>
                                <TextInput
                                  style={[styles.modalInput, { marginBottom: 0 }]}
                                  placeholder="Optional note to studio"
                                  value={reviewNotesMap[c.id] || ''}
                                  onChangeText={(v) =>
                                    setReviewNotesMap((prev) => ({ ...prev, [c.id]: v }))
                                  }
                                />
                              </View>
                            </View>

                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                              <TouchableOpacity
                                style={{
                                  backgroundColor: COLORS.successText,
                                  minHeight: 34,
                                  paddingHorizontal: 12,
                                  paddingVertical: 7,
                                  borderRadius: RADIUS.md,
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  opacity: isSavingCoupon ? 0.6 : 1,
                                }}
                                disabled={isSavingCoupon}
                                onPress={() => handleReviewCouponProposal(c, 'APPROVE')}
                              >
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: '#FFFFFF' }}>
                                  ✓ Approve & Activate (Keep {c.platformSharePercent}/{sellerShare} Split)
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={{
                                  backgroundColor: COLORS.dangerBg,
                                  minHeight: 34,
                                  paddingHorizontal: 12,
                                  paddingVertical: 7,
                                  borderRadius: RADIUS.md,
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  opacity: isSavingCoupon ? 0.6 : 1,
                                }}
                                disabled={isSavingCoupon}
                                onPress={() => handleReviewCouponProposal(c, 'REJECT')}
                              >
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.dangerText }}>
                                  ✕ Reject Pitch
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })}
                  </View>
                )}

                {/* Launch Platform or Co-Funded Campaign */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminSectionTitle}>+ Launch Platform / Co-Funded Campaign</Text>
                  <Text style={[styles.captionText, { marginBottom: 10 }]}>
                    Platform-Funded keeps 100% of artisan profit intact. Co-Funded splits the discount only for studios that opt in.
                  </Text>

                  <Text style={styles.inputLabel}>Funding Model</Text>
                  <View style={styles.chipPickerRow}>
                    <TouchableOpacity
                      style={[styles.pickerChip, aFundedBy === 'PLATFORM' && styles.pickerChipActive]}
                      onPress={() => setAFundedBy('PLATFORM')}
                    >
                      <Text style={[styles.pickerChipText, aFundedBy === 'PLATFORM' && styles.pickerChipTextActive]}>
                        🛡️ Platform-Funded (100% Company)
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pickerChip, aFundedBy === 'CO_FUNDED' && styles.pickerChipActive]}
                      onPress={() => setAFundedBy('CO_FUNDED')}
                    >
                      <Text style={[styles.pickerChipText, aFundedBy === 'CO_FUNDED' && styles.pickerChipTextActive]}>
                        🤝 Co-Funded (Opt-In Split %)
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {aFundedBy === 'CO_FUNDED' && (
                    <View style={{ marginBottom: 8 }}>
                      <Text style={styles.inputLabel}>
                        Platform Share % (Studio pays {Math.max(1, 100 - (Number(aPlatformShare) || 50))}%)
                      </Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        placeholder="e.g. 50"
                        value={aPlatformShare}
                        onChangeText={(v) => setAPlatformShare(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 140 }}>
                      <Text style={styles.inputLabel}>Campaign Code *</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="e.g. DIWALI250"
                        autoCapitalize="characters"
                        value={aCouponCode}
                        onChangeText={(v) => setACouponCode(v.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 180 }}>
                      <Text style={styles.inputLabel}>Campaign Title</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="e.g. Diwali Artisan Festival"
                        value={aCouponTitle}
                        onChangeText={setACouponTitle}
                      />
                    </View>
                  </View>

                  <Text style={styles.inputLabel}>Discount Structure & Order Scope</Text>
                  <View style={styles.chipPickerRow}>
                    {(['FLAT', 'PERCENTAGE'] as const).map((dt) => (
                      <TouchableOpacity
                        key={dt}
                        style={[styles.pickerChip, aDiscountType === dt && styles.pickerChipActive]}
                        onPress={() => setADiscountType(dt)}
                      >
                        <Text style={[styles.pickerChipText, aDiscountType === dt && styles.pickerChipTextActive]}>
                          {dt === 'FLAT' ? `${BRAND.currencySymbol} Flat` : '% Percentage'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    {(['BOTH', 'CATALOG_ONLY', 'CUSTOM_ONLY'] as const).map((ot) => (
                      <TouchableOpacity
                        key={ot}
                        style={[styles.pickerChip, aOrderTypes === ot && styles.pickerChipActive]}
                        onPress={() => setAOrderTypes(ot)}
                      >
                        <Text style={[styles.pickerChipText, aOrderTypes === ot && styles.pickerChipTextActive]}>
                          {ot === 'BOTH' ? 'Catalog + Custom' : ot === 'CATALOG_ONLY' ? 'Catalog Only' : 'Custom Quotes Only'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 110 }}>
                      <Text style={styles.inputLabel}>
                        {aDiscountType === 'FLAT' ? `Flat (${BRAND.currencySymbol}) *` : 'Discount % *'}
                      </Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={aDiscountValue}
                        onChangeText={(v) => setADiscountValue(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                    {aDiscountType === 'PERCENTAGE' && (
                      <View style={{ flex: 1, minWidth: 110 }}>
                        <Text style={styles.inputLabel}>Max Cap ({BRAND.currencySymbol})</Text>
                        <TextInput
                          style={styles.modalInput}
                          keyboardType="numeric"
                          value={aMaxDiscount}
                          onChangeText={(v) => setAMaxDiscount(v.replace(/[^0-9]/g, ''))}
                        />
                      </View>
                    )}
                    <View style={{ flex: 1, minWidth: 110 }}>
                      <Text style={styles.inputLabel}>Min Order ({BRAND.currencySymbol})</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={aMinOrder}
                        onChangeText={(v) => setAMinOrder(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 130 }}>
                      <Text style={styles.inputLabel}>Budget Cap ({BRAND.currencySymbol})</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        placeholder="e.g. 25000"
                        value={aMaxTotalSpend}
                        onChangeText={(v) => setAMaxTotalSpend(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Text style={styles.inputLabel}>Usage Cap</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={aUsageLimit}
                        onChangeText={(v) => setAUsageLimit(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Text style={styles.inputLabel}>Uses / Buyer</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={aPerBuyerLimit}
                        onChangeText={(v) => setAPerBuyerLimit(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Text style={styles.inputLabel}>Valid (Days)</Text>
                      <TextInput
                        style={styles.modalInput}
                        keyboardType="numeric"
                        value={aExpiryDays}
                        onChangeText={(v) => setAExpiryDays(v.replace(/[^0-9]/g, ''))}
                      />
                    </View>
                  </View>

                  <View style={styles.chipPickerRow}>
                    <TouchableOpacity
                      style={[styles.pickerChip, aFirstOrderOnly && styles.pickerChipActive]}
                      onPress={() => setAFirstOrderOnly((v) => !v)}
                    >
                      <Text style={[styles.pickerChipText, aFirstOrderOnly && styles.pickerChipTextActive]}>
                        {aFirstOrderOnly ? '✓ First-Order Only' : 'All Buyers'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pickerChip, aAllowClearance && styles.pickerChipActive]}
                      onPress={() => setAAllowClearance((v) => !v)}
                    >
                      <Text style={[styles.pickerChipText, aAllowClearance && styles.pickerChipTextActive]}>
                        {aAllowClearance ? '✓ Allow on Clearance' : 'Block on Clearance'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pickerChip, aVisibility === 'PRIVATE' && styles.pickerChipActive]}
                      onPress={() => setAVisibility((v) => (v === 'PUBLIC' ? 'PRIVATE' : 'PUBLIC'))}
                    >
                      <Text style={[styles.pickerChipText, aVisibility === 'PRIVATE' && styles.pickerChipTextActive]}>
                        {aVisibility === 'PUBLIC' ? 'Public (Checkout Chips)' : 'Private (Code Only)'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.submitCustomBtn, { backgroundColor: COLORS.primary, marginTop: 10 }, isSavingCoupon && { opacity: 0.6 }]}
                    disabled={isSavingCoupon}
                    onPress={handleCreateAdminCoupon}
                  >
                    <Text style={styles.submitCustomBtnText}>
                      {isSavingCoupon ? 'Launching Campaign...' : 'Launch Campaign Coupon'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* All Coupons Moderation & Kill-Switch */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminSectionTitle}>All Marketplace Coupons & Kill-Switch</Text>
                  <View style={[styles.chipPickerRow, { marginBottom: 12 }]}>
                    {(['ALL', 'PLATFORM', 'CO_FUNDED', 'SELLER'] as const).map((f) => (
                      <TouchableOpacity
                        key={f}
                        style={[styles.pickerChip, adminCouponFilter === f && styles.pickerChipActive]}
                        onPress={() => setAdminCouponFilter(f)}
                      >
                        <Text style={[styles.pickerChipText, adminCouponFilter === f && styles.pickerChipTextActive]}>
                          {f === 'ALL' ? 'All' : f === 'PLATFORM' ? 'Platform' : f === 'CO_FUNDED' ? 'Co-Funded' : 'Seller Studios'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {allCoupons
                    .filter((c) => adminCouponFilter === 'ALL' || c.fundedBy === adminCouponFilter)
                    .map((c) => (
                      <View
                        key={c.id}
                        style={{
                          borderWidth: 1,
                          borderColor: COLORS.border,
                          borderRadius: RADIUS.md,
                          padding: 12,
                          marginBottom: 10,
                          backgroundColor: COLORS.surface,
                        }}
                      >
                        <View style={styles.adminRowBetween}>
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <Text style={styles.adminItemTitle}>{c.code}</Text>
                              <View
                                style={{
                                  backgroundColor:
                                    c.fundedBy === 'PLATFORM'
                                      ? COLORS.primarySoft
                                      : c.fundedBy === 'CO_FUNDED'
                                      ? COLORS.secondarySoft
                                      : COLORS.surfaceWarm,
                                  paddingHorizontal: 7,
                                  paddingVertical: 2,
                                  borderRadius: RADIUS.pill,
                                }}
                              >
                                <Text
                                  style={{
                                    fontFamily: FONTS.bodyBold,
                                    fontSize: 10,
                                    color:
                                      c.fundedBy === 'PLATFORM'
                                        ? COLORS.primary
                                        : c.fundedBy === 'CO_FUNDED'
                                        ? COLORS.secondary
                                        : COLORS.textPrimary,
                                  }}
                                >
                                  {c.fundedBy === 'PLATFORM'
                                    ? 'PLATFORM 100%'
                                    : c.fundedBy === 'CO_FUNDED'
                                    ? `CO-FUNDED ${c.platformSharePercent}/${100 - c.platformSharePercent}`
                                    : `SELLER: ${c.sellerName || c.sellerId}`}
                                </Text>
                              </View>
                              <View
                                style={{
                                  backgroundColor:
                                    c.approvalStatus === 'PENDING_APPROVAL'
                                      ? COLORS.warningBg
                                      : c.approvalStatus === 'REJECTED'
                                      ? COLORS.dangerBg
                                      : c.isActive
                                      ? COLORS.successBg
                                      : COLORS.dangerBg,
                                  paddingHorizontal: 7,
                                  paddingVertical: 2,
                                  borderRadius: RADIUS.pill,
                                }}
                              >
                                <Text
                                  style={{
                                    fontFamily: FONTS.bodyBold,
                                    fontSize: 10,
                                    color:
                                      c.approvalStatus === 'PENDING_APPROVAL'
                                        ? COLORS.warningText
                                        : c.approvalStatus === 'REJECTED'
                                        ? COLORS.dangerText
                                        : c.isActive
                                        ? COLORS.successText
                                        : COLORS.dangerText,
                                  }}
                                >
                                  {c.approvalStatus === 'PENDING_APPROVAL'
                                    ? 'PENDING APPROVAL'
                                    : c.approvalStatus === 'REJECTED'
                                    ? 'REJECTED'
                                    : c.isActive
                                    ? 'ACTIVE'
                                    : 'PAUSED'}
                                </Text>
                              </View>
                              {c.isLockedForEdit && (
                                <View style={{ backgroundColor: COLORS.warningBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill }}>
                                  <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.warningText }}>
                                    🔒 LOCKED
                                  </Text>
                                </View>
                              )}
                            </View>

                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary, marginTop: 3 }}>
                              {c.title} • {c.discountType === 'FLAT' ? `${BRAND.currencySymbol}${c.discountValue} OFF` : `${c.discountValue}% OFF${c.maxDiscount ? ` (cap ${BRAND.currencySymbol}${c.maxDiscount})` : ''}`} • Min {BRAND.currencySymbol}{c.minOrderValue}
                            </Text>
                            <Text style={styles.captionText}>
                              Used: {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''} • Platform Subsidy: {BRAND.currencySymbol}{Number(c.totalPlatformSubsidy || 0).toLocaleString('en-IN')}{c.maxTotalSpend ? ` / ${BRAND.currencySymbol}${Number(c.maxTotalSpend).toLocaleString('en-IN')} budget` : ''}
                              {c.fundedBy === 'CO_FUNDED' ? ` • ${(c.optedInSellerList || []).length} studio(s) opted in` : ''}
                            </Text>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            {(c.approvalStatus || 'APPROVED') === 'APPROVED' && (
                              <TouchableOpacity
                                style={{
                                  backgroundColor: c.isActive ? COLORS.warningBg : COLORS.successBg,
                                  minHeight: 28,
                                  paddingHorizontal: 10,
                                  paddingVertical: 5,
                                  borderRadius: RADIUS.sm,
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                }}
                                onPress={() => handleToggleCouponActive(c, 'ADMIN')}
                              >
                                <Text
                                  style={{
                                    fontFamily: FONTS.bodySemiBold,
                                    fontSize: 12,
                                    color: c.isActive ? COLORS.warningText : COLORS.successText,
                                  }}
                                >
                                  {c.isActive ? 'Pause' : 'Resume'}
                                </Text>
                              </TouchableOpacity>
                            )}
                            <TouchableOpacity
                              style={{
                                backgroundColor: COLORS.dangerBg,
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: RADIUS.sm,
                              }}
                              onPress={() => handleDeleteOrArchiveCoupon(c)}
                            >
                              <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.dangerText }}>
                                {c.usedCount > 0 ? 'Archive' : 'Delete'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ))}
                </View>
              </View>
            )}

            {adminSection === 'users' && (
              <>
                <View style={styles.adminCard}>
                  <Text style={styles.adminSectionTitle}>+ Register New Account</Text>
                  <TextInput
                    placeholder="Full Name"
                    placeholderTextColor={COLORS.textMuted}
                    value={newUserName}
                    onChangeText={setNewUserName}
                    style={styles.adminInput}
                  />
                  <TextInput
                    placeholder="Email Address"
                    placeholderTextColor={COLORS.textMuted}
                    value={newUserEmail}
                    onChangeText={setNewUserEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.adminInput}
                  />
                  <View style={styles.adminRoleRow}>
                    <TouchableOpacity
                      onPress={() => setNewUserRole('BUYER')}
                      style={[
                        styles.adminRolePickBtn,
                        newUserRole === 'BUYER' && { backgroundColor: COLORS.secondary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.adminRolePickText,
                          newUserRole === 'BUYER' && { color: COLORS.textOnPrimary },
                        ]}
                      >
                        Buyer Role
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setNewUserRole('SELLER')}
                      style={[
                        styles.adminRolePickBtn,
                        newUserRole === 'SELLER' && { backgroundColor: COLORS.successText },
                      ]}
                    >
                      <Text
                        style={[
                          styles.adminRolePickText,
                          newUserRole === 'SELLER' && { color: COLORS.textOnPrimary },
                        ]}
                      >
                        Artisan / Seller
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity onPress={handleCreateUser} style={styles.adminPrimaryBtn}>
                    <Text style={styles.adminPrimaryBtnText}>Create Account</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.filterChipsRow}>
                  {['ALL', 'BUYER', 'SELLER'].map((r) => (
                    <TouchableOpacity
                      key={r}
                      onPress={() => setAdminRoleFilter(r)}
                      style={[styles.categoryChip, adminRoleFilter === r && styles.activeAdminFilterChip]}
                    >
                      <Text style={[styles.categoryText, adminRoleFilter === r && styles.activeCategoryText]}>
                        {r === 'ALL' ? 'All Users' : r === 'BUYER' ? 'Buyers' : 'Artisans'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {adminUsers
                  .filter((u) => adminRoleFilter === 'ALL' || u.role === adminRoleFilter)
                  .map((usr) => (
                    <View key={usr.id} style={styles.adminCard}>
                      <View style={styles.adminRowBetween}>
                        <View>
                          <Text style={styles.adminItemTitle}>{usr.name}</Text>
                          <Text style={styles.adminItemSub}>{usr.email}</Text>
                        </View>
                        <View style={styles.badgePairRow}>
                          <View
                            style={[
                              styles.statusPill,
                              {
                                backgroundColor:
                                  usr.role === 'ADMIN'
                                    ? COLORS.primary
                                    : usr.role === 'SELLER'
                                    ? COLORS.successText
                                    : COLORS.secondary,
                              },
                            ]}
                          >
                            <Text style={[styles.statusPillText, { color: COLORS.textOnPrimary }]}>
                              {usr.role}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.statusPill,
                              {
                                backgroundColor:
                                  usr.status === 'ACTIVE' ? COLORS.successBg : COLORS.dangerBg,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusPillText,
                                {
                                  color:
                                    usr.status === 'ACTIVE' ? COLORS.successText : COLORS.dangerText,
                                },
                              ]}
                            >
                              {usr.status}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.adminCardFooter}>
                        <Text style={styles.captionText}>
                          ID: #{usr.id.slice(-6)} • Joined: {new Date(usr.createdAt).toLocaleDateString()}
                        </Text>
                        {usr.role !== 'ADMIN' && (
                          <TouchableOpacity
                            onPress={() => handleToggleUserStatus(usr.id, usr.status)}
                            style={[
                              styles.statusToggleBtn,
                              {
                                backgroundColor:
                                  usr.status === 'ACTIVE' ? COLORS.dangerBg : COLORS.successBg,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusToggleText,
                                {
                                  color:
                                    usr.status === 'ACTIVE' ? COLORS.dangerText : COLORS.successText,
                                },
                              ]}
                            >
                              {usr.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ))}
              </>
            )}

            {adminSection === 'products' && (
              <View>
                <Text style={styles.sectionTitle}>Artisan Catalog & Pricing Moderation</Text>
                <Text style={styles.tabSubDesc}>
                  Audit active products, correct description disparities, and override prices directly.
                </Text>

                {(adminProducts.length > 0 ? adminProducts : catalogProducts).map((prod) => (
                  <View key={prod.id} style={styles.adminProductCard}>
                    <View style={styles.adminProductInfo}>
                      <Text style={styles.adminItemTitle}>{prod.name}</Text>
                      <Text style={styles.adminItemSub}>
                        Artisan: <Text style={styles.statusHighlight}>{prod.seller}</Text> • {prod.category}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <View
                          style={{
                            backgroundColor: '#F6F1EA',
                            borderWidth: 1,
                            borderColor: COLORS.border,
                            borderRadius: 999,
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                          }}
                        >
                          <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.textSecondary }}>
                            👁 {Number(prod.viewCount ?? 0)} {Number(prod.viewCount ?? 0) === 1 ? 'view' : 'views'}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.priceHighlight, { color: COLORS.successText, marginTop: 4 }]}>
                        {prod.price}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => {
                        setEditingProduct(prod);
                        setEditName(prod.name);
                        setEditPrice(prod.price.replace(/[^0-9,]/g, ''));
                      }}
                      style={styles.adminEditBtn}
                    >
                      <Text style={styles.adminEditBtnText}>Edit / Adjust</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {adminSection === 'disputes' && (
              <View style={{ gap: 14 }}>
                {/* Admin Escalated Returns & Side-by-Side Evidence Mediation */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminCardTitle}>
                    ⚖️ Escalated Returns & Evidence Mediation ({returnRequests.filter((r: any) => r.status === 'ESCALATED_ADMIN').length})
                  </Text>
                  <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 10 }}>
                    Compare Artisan PRE_DISPATCH packing proof against Buyer BUYER_CLAIM media before executing escrow settlement.
                  </Text>
                  {returnBanner ? (
                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText, marginBottom: 8 }}>
                      {returnBanner}
                    </Text>
                  ) : null}
                  {returnRequests.filter((r: any) => r.status === 'ESCALATED_ADMIN').length === 0 ? (
                    <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted }}>
                      No escalated return/replacement cases right now.
                    </Text>
                  ) : (
                    returnRequests
                      .filter((r: any) => r.status === 'ESCALATED_ADMIN')
                      .map((rr: any) => {
                        const sellerProofs = (rr.evidenceItems || []).filter((e: any) => e.stage === 'PRE_DISPATCH');
                        const buyerProofs = (rr.evidenceItems || []).filter((e: any) => e.stage === 'BUYER_CLAIM');
                        return (
                          <View
                            key={rr.id}
                            style={{ borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, marginTop: 10, gap: 8 }}
                          >
                            <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.textPrimary }}>
                              {rr.requestType} · Order #{String(rr.orderId || '').slice(-8)} · {rr.reasonCode}
                            </Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                              <View style={{ flex: 1, minWidth: 180, backgroundColor: COLORS.surfaceWarm, padding: 8, borderRadius: RADIUS.md }}>
                                <Text style={styles.bentoLabel}>ARTISAN PRE-DISPATCH PROOF</Text>
                                {sellerProofs.length === 0 ? (
                                  <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>
                                    No packing proof uploaded
                                  </Text>
                                ) : (
                                  sellerProofs.map((p: any) => (
                                    <TouchableOpacity key={p.id} onPress={() => setPreviewEvidence(p)} style={{ marginTop: 6 }}>
                                      <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.secondary }}>
                                        {p.mediaType === 'VIDEO' ? '🎥 View Packing Video ↗' : '📷 View Packing Photo ↗'}
                                      </Text>
                                    </TouchableOpacity>
                                  ))
                                )}
                              </View>
                              <View style={{ flex: 1, minWidth: 180, backgroundColor: COLORS.surfaceWarm, padding: 8, borderRadius: RADIUS.md }}>
                                <Text style={styles.bentoLabel}>BUYER CLAIM PROOF</Text>
                                {buyerProofs.length === 0 ? (
                                  <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>
                                    No claim media uploaded
                                  </Text>
                                ) : (
                                  buyerProofs.map((p: any) => (
                                    <TouchableOpacity key={p.id} onPress={() => setPreviewEvidence(p)} style={{ marginTop: 6 }}>
                                      <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.primary }}>
                                        {p.mediaType === 'VIDEO' ? '🎥 View Claim Video ↗' : '📷 View Claim Photo ↗'}
                                      </Text>
                                    </TouchableOpacity>
                                  ))
                                )}
                              </View>
                            </View>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                              <TouchableOpacity
                                style={styles.buyerQuotesBtnCompact}
                                onPress={() => handleAdminResolveReturn(rr.id, 'FULL_REFUND')}
                              >
                                <Text style={styles.buyerQuotesBtnCompactText}>Full Refund Buyer</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.reqFilterPill}
                                onPress={() =>
                                  handleAdminResolveReturn(
                                    rr.id,
                                    'PARTIAL_REFUND',
                                    Math.max(100, Math.round(Number(rr.order?.totalAmount || 500) * 0.5))
                                  )
                                }
                              >
                                <Text style={styles.reqFilterText}>50% Partial Split</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.quoteActionBtnCompact}
                                onPress={() => handleAdminResolveReturn(rr.id, 'RELEASE_SELLER')}
                              >
                                <Text style={styles.quoteActionBtnText}>Release Escrow to Artisan</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })
                  )}
                </View>

                {/* Admin Logistics Webhook Simulator */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminCardTitle}>🚚 Logistics Webhook Simulator</Text>
                  <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 10 }}>
                    Simulate an inbound courier scan (POST /api/webhooks/logistics/DELHIVERY_SANDBOX) to test automated tracking & escrow timers.
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <TextInput
                      style={[styles.input, { flex: 1, minWidth: 180, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                      placeholder="AWB / Tracking ID (e.g. REP-123456)"
                      value={webhookAwb}
                      onChangeText={setWebhookAwb}
                    />
                    {(['PICKED_UP', 'IN_TRANSIT', 'DELIVERED'] as const).map((st) => (
                      <TouchableOpacity
                        key={st}
                        style={[styles.reqFilterPill, webhookStatus === st && styles.reqFilterPillActive]}
                        onPress={() => setWebhookStatus(st)}
                      >
                        <Text style={[styles.reqFilterText, webhookStatus === st && styles.reqFilterTextActive]}>{st}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText }}>
                      {webhookBanner}
                    </Text>
                    <TouchableOpacity style={styles.quoteActionBtnCompact} onPress={handleSimulateLogisticsWebhook}>
                      <Text style={styles.quoteActionBtnText}>Fire Webhook Scan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {adminSection === 'disputes' && (
              <View>
                <Text style={styles.sectionTitle}>Active Escrow Disputes ({disputes.length})</Text>
                <Text style={styles.tabSubDesc}>
                  Inspect buyer claims, review fulfillment disparities, and disburse protected escrow.
                </Text>

                {disputes.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={[styles.adminItemTitle, { color: COLORS.successText }]}>✓ All Clear</Text>
                    <Text style={[styles.emptyText, { marginTop: 4 }]}>
                      No open buyer disputes or held escrow payments.
                    </Text>
                  </View>
                ) : (
                  disputes.map((item) => (
                    <View key={item.id} style={styles.disputeAdminCard}>
                      <View style={styles.adminRowBetween}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <Text style={styles.adminItemTitle}>{item.item}</Text>
                          <Text style={styles.captionText}>Order ID: #{item.id}</Text>
                        </View>
                        <View style={styles.badgeDisputed}>
                          <Text style={styles.badgeDisputedText}>Escrow: {item.amount}</Text>
                        </View>
                      </View>

                      <View style={styles.disputeInfoBox}>
                        <Text style={styles.bodySmText}>
                          <Text style={styles.statusHighlight}>Buyer:</Text> {item.buyer} •{' '}
                          <Text style={styles.statusHighlight}>Artisan:</Text> {item.seller}
                        </Text>
                        <Text style={[styles.bodySmText, { color: COLORS.dangerText, marginTop: 6 }]}>
                          <Text style={{ fontFamily: FONTS.bodyBold }}>Claim:</Text> {item.reason}
                        </Text>
                        <Text style={[styles.captionText, { marginTop: 4 }]}>
                          Evidence: {item.evidenceProvided}
                        </Text>
                      </View>

                      <View style={styles.adminActionPair}>
                        <TouchableOpacity
                          style={styles.refundActionBtn}
                          onPress={() => handleResolveDispute(item.id, 'REFUND_BUYER')}
                        >
                          <Text style={styles.actionBtnLabel}>Refund Buyer</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.releaseActionBtn}
                          onPress={() => handleResolveDispute(item.id, 'RELEASE_SELLER')}
                        >
                          <Text style={styles.actionBtnLabel}>Release to Artisan</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
          
            {adminSection === 'policies' && (
              <View style={{ gap: 14 }}>
                {/* Category & Role Switcher Header */}
                <View style={styles.adminSectionCard}>
                  <Text style={styles.adminCardTitle}>Category Return, Replacement & Packing Policy</Text>
                  <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 }}>
                    1) Pick a craft category, then 2) configure rules separately for Buyer, Artisan, and Platform.
                  </Text>

                  {/* Category Pills */}
                  <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>CRAFT CATEGORY</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                    {(returnPolicies.length > 0
                      ? returnPolicies
                      : ['Pottery', 'Jewelry', 'Textiles', 'Metalcraft', 'Woodwork', 'Handicrafts'].map((c) => ({
                          category: c,
                        }))
                    ).map((p: any) => {
                      const active = policyDraft.category === p.category;
                      return (
                        <TouchableOpacity
                          key={p.category}
                          style={[styles.reqFilterPill, active && styles.reqFilterPillActive]}
                          onPress={() => {
                            setPolicyBanner('');
                            const found = returnPolicies.find((item: any) => item.category === p.category);
                            if (found) hydratePolicyDraft(found);
                            else hydratePolicyDraft({ category: p.category });
                          }}
                        >
                          <Text style={[styles.reqFilterText, active && styles.reqFilterTextActive]}>
                            {p.category}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* 3-Role Sub-Tab Switcher */}
                  <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>CONFIGURE RULES FOR ROLE</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {[
                      { key: 'buyer' as const, label: '🛍️  Buyer Rules' },
                      { key: 'artisan' as const, label: '🏺  Artisan Rules' },
                      { key: 'platform' as const, label: '⚖️  Platform Rules' },
                    ].map((rt) => {
                      const active = policyRoleTab === rt.key;
                      return (
                        <TouchableOpacity
                          key={rt.key}
                          style={[
                            styles.reqFilterPill,
                            active && { backgroundColor: COLORS.textPrimary, borderColor: COLORS.textPrimary },
                          ]}
                          onPress={() => setPolicyRoleTab(rt.key)}
                        >
                          <Text style={[styles.reqFilterText, active && { color: COLORS.textOnPrimary }]}>
                            {rt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* ROLE TAB 1: BUYER RULES */}
                {policyRoleTab === 'buyer' && (
                  <View style={styles.adminSectionCard}>
                    <Text style={styles.adminCardTitle}>Buyer Eligibility & Claim Rules ({policyDraft.category})</Text>
                    <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 10 }}>
                      Controls what buyers see before checkout and what claims they can raise after delivery.
                    </Text>

                    <View
                      style={{
                        backgroundColor: COLORS.successBg,
                        borderWidth: 1,
                        borderColor: '#BBF7D0',
                        borderRadius: RADIUS.md,
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        marginBottom: 14,
                      }}
                    >
                      <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.successText }}>
                        🔒 ALWAYS PROTECTED: Defective, transit-damaged, wrong, or late items are always eligible for remedy on Catalog & Custom orders.
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                      <View style={{ flex: 1, minWidth: 150 }}>
                        <Text style={[styles.bentoLabel, { marginBottom: 5 }]}>RETURN WINDOW (DAYS)</Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                          keyboardType="numeric"
                          value={String(policyDraft.returnWindowDays)}
                          onChangeText={(v) =>
                            setPolicyDraft((prev: any) => ({ ...prev, returnWindowDays: Number(v) || 1 }))
                          }
                        />
                      </View>
                      <View style={{ flex: 1, minWidth: 150 }}>
                        <Text style={[styles.bentoLabel, { marginBottom: 5 }]}>MAX REPLACEMENTS / ORDER</Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                          keyboardType="numeric"
                          value={String(policyDraft.maxReplacementsPerOrder)}
                          onChangeText={(v) =>
                            setPolicyDraft((prev: any) => ({ ...prev, maxReplacementsPerOrder: Number(v) || 0 }))
                          }
                        />
                      </View>
                    </View>

                    <View style={{ gap: 8 }}>
                      {[
                        { key: 'allowReturn', label: 'Allow Return for Refund (Catalog Items)' },
                        { key: 'allowReplacement', label: 'Allow Replacement (In-Stock or Remake)' },
                        { key: 'allowChangedMind', label: 'Allow "Changed Mind" Returns (Catalog only; Custom always excluded)' },
                        { key: 'requireBuyerClaimMedia', label: 'Require Buyer Photo/Video Proof on Return or Replacement Claim' },
                      ].map((tog) => {
                        const isOn = Boolean(policyDraft[tog.key]);
                        return (
                          <TouchableOpacity
                            key={tog.key}
                            activeOpacity={0.85}
                            onPress={() => {
                              setPolicyBanner('');
                              setPolicyDraft((prev: any) => ({ ...prev, [tog.key]: !isOn }));
                            }}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingHorizontal: 12,
                              paddingVertical: 10,
                              borderRadius: RADIUS.md,
                              borderWidth: 1,
                              borderColor: isOn ? COLORS.secondary : COLORS.border,
                              backgroundColor: isOn ? COLORS.secondarySoft : COLORS.surface,
                            }}
                          >
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary, flex: 1, paddingRight: 10 }}>
                              {tog.label}
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: isOn ? COLORS.secondary : COLORS.textMuted }}>
                                {isOn ? 'ON' : 'OFF'}
                              </Text>
                              <View
                                style={{
                                  width: 40,
                                  height: 22,
                                  borderRadius: 11,
                                  padding: 2,
                                  justifyContent: 'center',
                                  backgroundColor: isOn ? COLORS.secondary : '#D6D0C4',
                                  alignItems: isOn ? 'flex-end' : 'flex-start',
                                }}
                              >
                                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF' }} />
                              </View>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* ROLE TAB 2: ARTISAN RULES */}
                {policyRoleTab === 'artisan' && (
                  <View style={{ gap: 14 }}>
                    <View style={styles.adminSectionCard}>
                      <Text style={styles.adminCardTitle}>Artisan Packing & Triage Rules ({policyDraft.category})</Text>
                      <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 }}>
                        Controls pre-dispatch packing proof, claim response SLA, and resolution options available to artisans.
                      </Text>

                      <View style={{ marginBottom: 14, maxWidth: 240 }}>
                        <Text style={[styles.bentoLabel, { marginBottom: 5 }]}>ARTISAN RESPONSE SLA (HOURS)</Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                          keyboardType="numeric"
                          value={String(policyDraft.sellerResponseSlaHours)}
                          onChangeText={(v) =>
                            setPolicyDraft((prev: any) => ({ ...prev, sellerResponseSlaHours: Number(v) || 24 }))
                          }
                        />
                      </View>

                      <View style={{ gap: 8 }}>
                        {[
                          { key: 'requireSellerPackingProof', label: 'Require Pre-Dispatch Packing Photo/Video Before Shipping' },
                          { key: 'allowNoReturnFragile', label: 'Allow No-Return Fragile Mode (Skip Reverse Shipping for Shattered Crafts)' },
                          { key: 'allowPartialRefund', label: 'Allow Artisan to Offer Partial Refund ("Keep Item") for Minor Flaws' },
                          { key: 'requirePackingTutorialAck', label: 'Require Artisan to Acknowledge Packing Tutorial Checklist' },
                        ].map((tog) => {
                          const isOn = Boolean(policyDraft[tog.key]);
                          return (
                            <TouchableOpacity
                              key={tog.key}
                              activeOpacity={0.85}
                              onPress={() => {
                                setPolicyBanner('');
                                setPolicyDraft((prev: any) => ({ ...prev, [tog.key]: !isOn }));
                              }}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                paddingHorizontal: 12,
                                paddingVertical: 10,
                                borderRadius: RADIUS.md,
                                borderWidth: 1,
                                borderColor: isOn ? COLORS.secondary : COLORS.border,
                                backgroundColor: isOn ? COLORS.secondarySoft : COLORS.surface,
                              }}
                            >
                              <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary, flex: 1, paddingRight: 10 }}>
                                {tog.label}
                              </Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: isOn ? COLORS.secondary : COLORS.textMuted }}>
                                  {isOn ? 'ON' : 'OFF'}
                                </Text>
                                <View
                                  style={{
                                    width: 40,
                                    height: 22,
                                    borderRadius: 11,
                                    padding: 2,
                                    justifyContent: 'center',
                                    backgroundColor: isOn ? COLORS.secondary : '#D6D0C4',
                                    alignItems: isOn ? 'flex-end' : 'flex-start',
                                  }}
                                >
                                  <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF' }} />
                                </View>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.adminSectionCard}>
                      <Text style={styles.adminCardTitle}>Artisan Packing Tutorial Video & Checklist</Text>
                      <Text style={[styles.bentoLabel, { marginTop: 8, marginBottom: 4 }]}>TUTORIAL TITLE</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                        placeholder="e.g., Double-Box Cushioning for Terracotta Pottery"
                        value={policyDraft.packingTutorialTitle}
                        onChangeText={(v) => setPolicyDraft((prev: any) => ({ ...prev, packingTutorialTitle: v }))}
                      />

                      <Text style={[styles.bentoLabel, { marginTop: 10, marginBottom: 4 }]}>TUTORIAL VIDEO URL (YOUTUBE OR .MP4)</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border }]}
                        placeholder="https://www.youtube.com/watch?v=... or https://.../packing.mp4"
                        value={policyDraft.packingVideoUrl}
                        onChangeText={(v) => setPolicyDraft((prev: any) => ({ ...prev, packingVideoUrl: v }))}
                      />

                      <Text style={[styles.bentoLabel, { marginTop: 10, marginBottom: 4 }]}>PACKING CHECKLIST (ONE STEP PER LINE)</Text>
                      <TextInput
                        style={[
                          styles.input,
                          { minHeight: 84, textAlignVertical: 'top', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border },
                        ]}
                        multiline
                        placeholder={'Wrap in 2 layers of bubble wrap\nAdd dividers so pieces cannot touch\nCapture pre-dispatch photo'}
                        value={policyDraft.packingChecklistText}
                        onChangeText={(v) => setPolicyDraft((prev: any) => ({ ...prev, packingChecklistText: v }))}
                      />
                    </View>
                  </View>
                )}

                {/* ROLE TAB 3: PLATFORM RULES */}
                {policyRoleTab === 'platform' && (
                  <View style={styles.adminSectionCard}>
                    <Text style={styles.adminCardTitle}>Platform Governance & Shipping Allocation ({policyDraft.category})</Text>
                    <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 14 }}>
                      Define who pays reverse shipping by fault type and when unresolved claims auto-escalate to Admin Disputes.
                    </Text>

                    <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>DEFECTIVE / DAMAGED RETURN SHIPPING PAID BY</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                      {(['ARTISAN', 'PLATFORM'] as const).map((payer) => {
                        const active = policyDraft.defectShippingPaidBy === payer;
                        return (
                          <TouchableOpacity
                            key={payer}
                            style={[styles.reqFilterPill, active && styles.reqFilterPillActive]}
                            onPress={() => setPolicyDraft((prev: any) => ({ ...prev, defectShippingPaidBy: payer }))}
                          >
                            <Text style={[styles.reqFilterText, active && styles.reqFilterTextActive]}>{payer}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>CHANGE-OF-MIND RETURN SHIPPING PAID BY</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                      {(['BUYER', 'PLATFORM'] as const).map((payer) => {
                        const active = policyDraft.remorseShippingPaidBy === payer;
                        return (
                          <TouchableOpacity
                            key={payer}
                            style={[styles.reqFilterPill, active && styles.reqFilterPillActive]}
                            onPress={() => setPolicyDraft((prev: any) => ({ ...prev, remorseShippingPaidBy: payer }))}
                          >
                            <Text style={[styles.reqFilterText, active && styles.reqFilterTextActive]}>{payer}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        setPolicyBanner('');
                        setPolicyDraft((prev: any) => ({
                          ...prev,
                          autoEscalateOnSlaBreach: !Boolean(prev.autoEscalateOnSlaBreach),
                        }));
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderRadius: RADIUS.md,
                        borderWidth: 1,
                        borderColor: policyDraft.autoEscalateOnSlaBreach ? COLORS.secondary : COLORS.border,
                        backgroundColor: policyDraft.autoEscalateOnSlaBreach ? COLORS.secondarySoft : COLORS.surface,
                      }}
                    >
                      <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary, flex: 1, paddingRight: 10 }}>
                        Auto-Escalate to Admin Disputes if Artisan Misses Response SLA
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: policyDraft.autoEscalateOnSlaBreach ? COLORS.secondary : COLORS.textMuted }}>
                          {policyDraft.autoEscalateOnSlaBreach ? 'ON' : 'OFF'}
                        </Text>
                        <View
                          style={{
                            width: 40,
                            height: 22,
                            borderRadius: 11,
                            padding: 2,
                            justifyContent: 'center',
                            backgroundColor: policyDraft.autoEscalateOnSlaBreach ? COLORS.secondary : '#D6D0C4',
                            alignItems: policyDraft.autoEscalateOnSlaBreach ? 'flex-end' : 'flex-start',
                          }}
                        >
                          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF' }} />
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Unified Save Footer */}
                <View style={[styles.adminSectionCard, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }]}>
                  <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: policyBanner ? COLORS.successText : COLORS.textSecondary }}>
                    {policyBanner || `Editing ${policyDraft.category} · changes save across all 3 role tabs`}
                  </Text>
                  <TouchableOpacity
                    style={styles.quoteActionBtnCompact}
                    disabled={policySaving}
                    onPress={handleSaveReturnPolicy}
                  >
                    <Text style={styles.quoteActionBtnText}>
                      {policySaving ? 'Saving Policy...' : `Save ${policyDraft.category} Policy`}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
</ScrollView>
        </View>
      )}

      {/* ================= MODALS ================= */}

      {/* Buyer-Facing Public Artisan Studio Profile Modal */}
      <ArtisanPublicProfileModal
        visible={!!viewingArtisanId}
        sellerId={viewingArtisanId}
        fallbackSellerName={viewingArtisanName}
        onClose={() => setViewingArtisanId(null)}
        onSelectProduct={(prod) => openProductDetail(prod)}
        onRequestCustom={(studioName) => {
          setCraftRequirement(`Custom craft request for ${studioName}: `);
          setCustomModalVisible(true);
        }}
      />

      {/* Seller "+ List New Craft" / Edit Listing Modal */}
      {isNewListingVisible && (
        <Modal
          visible={isNewListingVisible}
          transparent
          animationType="fade"
          onRequestClose={closeListingModal}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingSellerProductId ? 'Edit Craft Listing & Clearance' : '+ List New Handcrafted Piece'}
                </Text>
                <TouchableOpacity
                  style={styles.modalCloseCircle}
                  onPress={closeListingModal}
                >
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <View style={styles.listingPhotoBox}>
                  {newCraftImageUrl ? (
                    <Image source={{ uri: newCraftImageUrl }} style={styles.listingPhotoPreview} />
                  ) : (
                    <Text style={styles.captionText}>Add a bright photo of your craft (optional)</Text>
                  )}
                  <TouchableOpacity
                    style={styles.listingPhotoBtn}
                    onPress={handlePickListingPhoto}
                    disabled={uploadingListingPhoto}
                  >
                    <Text style={styles.listingPhotoBtnText}>
                      {uploadingListingPhoto
                        ? 'Uploading...'
                        : newCraftImageUrl
                        ? 'Change Photo'
                        : '+ Upload Craft Photo'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.inputLabel}>Craft Title *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Hand-painted Blue Pottery Vase"
                  placeholderTextColor={COLORS.textMuted}
                  value={newCraftName}
                  onChangeText={setNewCraftName}
                />

                {isEditingLockedProduct && (
                  <View
                    style={{
                      backgroundColor: COLORS.warningBg,
                      borderWidth: 1,
                      borderColor: '#FDE68A',
                      borderRadius: RADIUS.md,
                      padding: 10,
                      marginBottom: 14,
                    }}
                  >
                    <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.warningText }}>
                      🔒 Amount Details Locked (Active Booking in Escrow)
                    </Text>
                    <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.warningText, marginTop: 2 }}>
                      Price, listing type, and clearance discount are locked until active orders settle. You can still update title, photo, description, or restock quantity.
                    </Text>
                  </View>
                )}

                <Text style={styles.inputLabel}>
                  Listing Type {isEditingLockedProduct ? '🔒 Locked' : ''}
                </Text>
                <View style={styles.chipPickerRow}>
                  {LISTING_TYPES.map((t) => (
                    <TouchableOpacity
                      key={t}
                      disabled={isEditingLockedProduct}
                      style={[
                        styles.pickerChip,
                        newCraftType === t && styles.pickerChipActive,
                        isEditingLockedProduct && { opacity: 0.55 },
                      ]}
                      onPress={() => setNewCraftType(t)}
                    >
                      <Text
                        style={[
                          styles.pickerChipText,
                          newCraftType === t && styles.pickerChipTextActive,
                        ]}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {newCraftType !== 'Custom Order' && (
                  <>
                    <Text style={styles.inputLabel}>
                      Price ({BRAND.currencySymbol}) {isEditingLockedProduct ? '🔒 Locked' : '*'}
                    </Text>
                    <TextInput
                      style={[
                        styles.modalInput,
                        isEditingLockedProduct && {
                          backgroundColor: COLORS.surfaceWarm,
                          color: COLORS.textMuted,
                        },
                      ]}
                      editable={!isEditingLockedProduct}
                      placeholder="e.g. 1499"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="numeric"
                      value={newCraftPrice}
                      onChangeText={(v) => setNewCraftPrice(v.replace(/[^0-9]/g, ''))}
                    />

                    <Text style={styles.inputLabel}>
                      {editingSellerProductId
                        ? 'Available Stock Quantity (Restock / Adjust Units) *'
                        : 'Available Stock Quantity (Units) *'}
                    </Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="e.g. 8"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="numeric"
                      value={newCraftQuantity}
                      onChangeText={(v) => setNewCraftQuantity(v.replace(/[^0-9]/g, ''))}
                    />
                    <Text style={[styles.captionText, { marginTop: -8, marginBottom: 12 }]}>
                      Buyers can order up to this limit and see "Last few stocks remaining" once 75% is booked.
                    </Text>
                  </>
                )}

                {newCraftType === 'Deals/Clearance' && (
                  <>
                    <Text style={styles.inputLabel}>
                      Deal Badge Label {isEditingLockedProduct ? '🔒 Locked' : ''}
                    </Text>
                    <TextInput
                      style={[
                        styles.modalInput,
                        isEditingLockedProduct && {
                          backgroundColor: COLORS.surfaceWarm,
                          color: COLORS.textMuted,
                        },
                      ]}
                      editable={!isEditingLockedProduct}
                      placeholder="e.g. 30% OFF"
                      placeholderTextColor={COLORS.textMuted}
                      value={newCraftDeal}
                      onChangeText={setNewCraftDeal}
                    />
                  </>
                )}

                <Text style={styles.inputLabel}>Craft Category</Text>
                <View style={styles.chipPickerRow}>
                  {LISTING_CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.pickerChip, newCraftCategory === cat && styles.pickerChipActive]}
                      onPress={() => setNewCraftCategory(cat)}
                    >
                      <Text
                        style={[
                          styles.pickerChipText,
                          newCraftCategory === cat && styles.pickerChipTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.inputLabel}>Best Occasion</Text>
                <View style={styles.chipPickerRow}>
                  {LISTING_OCCASIONS.map((occ) => (
                    <TouchableOpacity
                      key={occ}
                      style={[styles.pickerChip, newCraftOccasion === occ && styles.pickerChipActive]}
                      onPress={() => setNewCraftOccasion(occ)}
                    >
                      <Text
                        style={[
                          styles.pickerChipText,
                          newCraftOccasion === occ && styles.pickerChipTextActive,
                        ]}
                      >
                        {occ}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.inputLabel}>Craftsmanship & Materials Description</Text>
                <TextInput
                  style={[styles.modalInput, styles.textArea]}
                  multiline
                  placeholder="Describe dimensions, raw materials, finish, and care instructions..."
                  placeholderTextColor={COLORS.textMuted}
                  value={newCraftDesc}
                  onChangeText={setNewCraftDesc}
                />

                <TouchableOpacity
                  style={[
                    styles.submitCustomBtn,
                    { backgroundColor: COLORS.secondary },
                    isPublishingListing && { opacity: 0.7 },
                  ]}
                  onPress={handleCreateSellerListing}
                  disabled={isPublishingListing}
                >
                  <Text style={styles.submitCustomBtnText}>
                    {isPublishingListing
                      ? editingSellerProductId
                        ? 'Saving Changes...'
                        : 'Publishing Craft...'
                      : editingSellerProductId
                      ? 'Save Changes & Sync Catalog'
                      : 'Publish to Buyer Catalog'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Product Detail & Direct Escrow Checkout Modal */}
      {selectedProduct && (
        <Modal
          visible={!!selectedProduct}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedProduct(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  Craft Details
                </Text>
                <TouchableOpacity
                  style={styles.modalCloseCircle}
                  onPress={() => setSelectedProduct(null)}
                >
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <View style={styles.detailHeroBox}>
                  {(() => {
                    const useUploaded =
                      Boolean(selectedProduct.imageUrl) && !failedImageIds[selectedProduct.id];
                    return (
                      <>
                        <Image
                          source={
                            useUploaded
                              ? { uri: selectedProduct.imageUrl as string }
                              : getDefaultCraftImage(selectedProduct.category)
                          }
                          style={styles.detailHeroImage}
                          resizeMode="cover"
                          onError={() => {
                            if (useUploaded) {
                              setFailedImageIds((prev) => ({
                                ...prev,
                                [selectedProduct.id]: true,
                              }));
                            }
                          }}
                        />
                        {!useUploaded && (
                          <View
                            style={{
                              position: 'absolute',
                              left: 10,
                              bottom: 10,
                              backgroundColor: 'rgba(20, 20, 20, 0.68)',
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: RADIUS.sm,
                            }}
                          >
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 10, color: '#FFFFFF' }}>
                              Representative {selectedProduct.category || 'Craft'} Photo
                            </Text>
                          </View>
                        )}
                      </>
                    );
                  })()}
                  {selectedProduct.deal && (
                    <View style={styles.dealPill}>
                      <Text style={styles.dealPillText}>{selectedProduct.deal}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.detailMetaRow}>
                  <View style={styles.infoPill}>
                    <Text style={styles.infoPillText}>{selectedProduct.category || 'Handcrafted'}</Text>
                  </View>
                  {selectedProduct.occasion && (
                    <View style={styles.detailOccasionPill}>
                      <Text style={styles.detailOccasionText}>{selectedProduct.occasion}</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.detailTitle}>{selectedProduct.name}</Text>

                <TouchableOpacity
                  style={styles.detailStudioLink}
                  onPress={() => {
                    const sid = selectedProduct.sellerId;
                    const sname = selectedProduct.seller;
                    setSelectedProduct(null);
                    openArtisanProfile(sid, sname);
                  }}
                >
                  <Text style={styles.detailStudioLinkText}>
                    Crafted by {selectedProduct.seller} • View Studio Profile ↗
                  </Text>
                </TouchableOpacity>

                <Text style={styles.detailPrice}>{selectedProduct.price}</Text>

                <Text style={styles.detailDescription}>
                  {selectedProduct.description ||
                    'Individually handcrafted by verified Indian artisans using traditional techniques and inspected before dispatch.'}
                </Text>

                {isCustomOnlyProduct ? (
                  <View style={styles.detailCheckoutCard}>
                    <Text style={styles.detailCheckoutTitle}>Made-to-Order Custom Piece</Text>
                    <Text style={styles.bodySmText}>
                      Share your preferred size, personalization text, and delivery pincode to receive a tailored quote from this studio.
                    </Text>
                    <TouchableOpacity
                      style={[styles.submitCustomBtn, { marginTop: 14 }]}
                      onPress={() => handleStartCustomFromProduct(selectedProduct)}
                    >
                      <Text style={styles.submitCustomBtnText}>Request Custom Quote</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.detailCheckoutCard}>
                    <View
                      style={{
                        backgroundColor: isSelectedOutOfStock
                          ? COLORS.dangerBg
                          : isSelectedLowStock
                          ? COLORS.warningBg
                          : COLORS.successBg,
                        borderRadius: RADIUS.md,
                        padding: 10,
                        marginBottom: 12,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: FONTS.bodyBold,
                          fontSize: 12,
                          color: isSelectedOutOfStock
                            ? COLORS.dangerText
                            : isSelectedLowStock
                            ? COLORS.warningText
                            : COLORS.successText,
                        }}
                      >
                        {isSelectedOutOfStock
                          ? 'Out of Stock — All units in this batch have been booked'
                          : isSelectedLowStock
                          ? `🔥 Last few stocks remaining — Only ${selectedAvailableStock} of ${selectedTotalStock} left (${selectedBookedPercent}% booked)`
                          : `✓ In Stock — ${selectedAvailableStock} unit${selectedAvailableStock === 1 ? '' : 's'} available`}
                      </Text>
                    </View>

                    {!isSelectedOutOfStock && (
                      <>
                        <View style={styles.qtyRow}>
                          <View>
                            <Text style={styles.inputLabel}>Quantity</Text>
                            <Text style={styles.captionText}>
                              Available range: 1 – {selectedAvailableStock}
                            </Text>
                          </View>
                          <View style={styles.qtyStepper}>
                            <TouchableOpacity
                              style={[styles.qtyBtn, checkoutQuantity <= 1 && { opacity: 0.4 }]}
                              disabled={checkoutQuantity <= 1}
                              onPress={() => setCheckoutQuantity((q) => Math.max(1, q - 1))}
                            >
                              <Text style={styles.qtyBtnText}>−</Text>
                            </TouchableOpacity>
                            <Text style={styles.qtyCount}>{checkoutQuantity}</Text>
                            <TouchableOpacity
                              style={[
                                styles.qtyBtn,
                                checkoutQuantity >= selectedAvailableStock && { opacity: 0.4 },
                              ]}
                              disabled={checkoutQuantity >= selectedAvailableStock}
                              onPress={() =>
                                setCheckoutQuantity((q) => Math.min(selectedAvailableStock, q + 1))
                              }
                            >
                              <Text style={styles.qtyBtnText}>+</Text>
                            </TouchableOpacity>
                          </View>
                        </View>

                        <Text style={styles.inputLabel}>Delivery Pincode *</Text>
                        <TextInput
                          style={styles.modalInput}
                          placeholder="e.g. 605001"
                          placeholderTextColor={COLORS.textMuted}
                          keyboardType="numeric"
                          maxLength={6}
                          value={checkoutPincode}
                          onChangeText={(val) => setCheckoutPincode(val.replace(/[^0-9]/g, ''))}
                        />

                        {/* Offers & Coupons (Strict 1-Coupon Slot) */}
                        <View
                          style={{
                            borderWidth: 1,
                            borderColor: COLORS.border,
                            borderRadius: RADIUS.md,
                            padding: 10,
                            marginBottom: 12,
                            backgroundColor: COLORS.surface,
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.textPrimary }}>
                              🏷️ Apply Coupon
                            </Text>
                            <Text style={{ fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted }}>
                              1 coupon per order
                            </Text>
                          </View>

                          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                            <TextInput
                              style={[styles.modalInput, { flex: 1, marginBottom: 0 }]}
                              placeholder="Enter code (e.g. WELCOME150)"
                              placeholderTextColor={COLORS.textMuted}
                              autoCapitalize="characters"
                              value={checkoutCouponInput}
                              onChangeText={(v) => setCheckoutCouponInput(v.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                            />
                            <TouchableOpacity
                              style={{
                                backgroundColor: COLORS.secondary,
                                height: 38,
                                paddingHorizontal: 14,
                                borderRadius: RADIUS.md,
                                justifyContent: 'center',
                                alignItems: 'center',
                                opacity: isValidatingCheckoutCoupon ? 0.6 : 1,
                              }}
                              disabled={isValidatingCheckoutCoupon}
                              onPress={() => handleApplyCheckoutCoupon()}
                            >
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: '#FFFFFF' }}>
                                {isValidatingCheckoutCoupon ? '...' : 'Apply'}
                              </Text>
                            </TouchableOpacity>
                          </View>

                          {checkoutCouponError && (
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.dangerText, marginTop: 6 }}>
                              {checkoutCouponError}
                            </Text>
                          )}

                          {appliedCheckoutCoupon && (
                            <View
                              style={{
                                backgroundColor: COLORS.successBg,
                                borderRadius: RADIUS.sm,
                                padding: 8,
                                marginTop: 8,
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              }}
                            >
                              <View style={{ flex: 1, paddingRight: 8 }}>
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.successText }}>
                                  ✓ {appliedCheckoutCoupon.coupon.code} Applied • Saved {BRAND.currencySymbol}
                                  {Number(appliedCheckoutCoupon.discountAmount).toLocaleString('en-IN')}
                                </Text>
                                <Text style={{ fontFamily: FONTS.body, fontSize: 10, color: COLORS.successText }}>
                                  {appliedCheckoutCoupon.coupon.fundedBy === 'PLATFORM'
                                    ? 'Platform-funded offer — artisan receives full payout'
                                    : appliedCheckoutCoupon.coupon.fundedBy === 'CO_FUNDED'
                                    ? 'Co-funded festival campaign'
                                    : `Studio offer by ${selectedProduct.seller}`}
                                </Text>
                              </View>
                              <TouchableOpacity
                                onPress={() => {
                                  setAppliedCheckoutCoupon(null);
                                  setCheckoutCouponInput('');
                                  setCheckoutCouponError(null);
                                }}
                              >
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.dangerText }}>
                                  Remove
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}

                          {eligibleCheckoutCoupons.length > 0 && (
                            <View style={{ marginTop: 8, gap: 6 }}>
                              <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.textSecondary }}>
                                Available Offers (tap to apply or swap):
                              </Text>
                              {eligibleCheckoutCoupons.map((c) => {
                                const isSelected = appliedCheckoutCoupon?.coupon?.code === c.code;
                                return (
                                  <View
                                    key={c.id}
                                    style={{
                                      borderWidth: 1,
                                      borderColor: isSelected ? COLORS.primary : COLORS.border,
                                      backgroundColor: isSelected
                                        ? COLORS.primarySoft
                                        : c.eligible
                                        ? COLORS.surfaceWarm
                                        : COLORS.surface,
                                      borderRadius: RADIUS.sm,
                                      padding: 8,
                                      flexDirection: 'row',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      opacity: c.eligible ? 1 : 0.6,
                                    }}
                                  >
                                    <View style={{ flex: 1, paddingRight: 8 }}>
                                      <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.textPrimary }}>
                                        {c.code} • {c.discountType === 'FLAT' ? `${BRAND.currencySymbol}${c.discountValue} OFF` : `${c.discountValue}% OFF`}
                                        {c.eligible ? ` (Save ${BRAND.currencySymbol}${c.previewDiscount})` : ''}
                                      </Text>
                                      <Text style={{ fontFamily: FONTS.body, fontSize: 10, color: c.eligible ? COLORS.textSecondary : COLORS.dangerText }}>
                                        {c.eligible ? c.title : c.ineligibleReason}
                                      </Text>
                                    </View>
                                    {c.eligible && (
                                      <TouchableOpacity
                                        style={{
                                          backgroundColor: isSelected ? COLORS.successBg : COLORS.primary,
                                          paddingHorizontal: 10,
                                          paddingVertical: 5,
                                          borderRadius: RADIUS.sm,
                                        }}
                                        onPress={() => handleApplyCheckoutCoupon(c.code)}
                                      >
                                        <Text
                                          style={{
                                            fontFamily: FONTS.bodyBold,
                                            fontSize: 11,
                                            color: isSelected ? COLORS.successText : '#FFFFFF',
                                          }}
                                        >
                                          {isSelected ? 'Applied ✓' : 'Apply'}
                                        </Text>
                                      </TouchableOpacity>
                                    )}
                                  </View>
                                );
                              })}
                            </View>
                          )}
                        </View>

                        {/* Price Breakdown */}
                        <View
                          style={{
                            backgroundColor: COLORS.surfaceWarm,
                            borderRadius: RADIUS.sm,
                            padding: 10,
                            marginBottom: 10,
                            gap: 4,
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={styles.captionText}>Subtotal ({checkoutQuantity} × {selectedProduct.price})</Text>
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary }}>
                              {BRAND.currencySymbol}{checkoutSubtotal.toLocaleString('en-IN')}
                            </Text>
                          </View>
                          {checkoutDiscount > 0 && (
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.successText }}>
                                Coupon ({appliedCheckoutCoupon.coupon.code})
                              </Text>
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.successText }}>
                                −{BRAND.currencySymbol}{checkoutDiscount.toLocaleString('en-IN')}
                              </Text>
                            </View>
                          )}
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 4, marginTop: 2 }}>
                            <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.textPrimary }}>
                              Escrow Payable
                            </Text>
                            <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.primary }}>
                              {BRAND.currencySymbol}{checkoutFinalPayable.toLocaleString('en-IN')}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.escrowGuaranteeBox}>
                          <Text style={styles.escrowGuaranteeText}>
                            🛡️ Escrow Protected: Payment is held securely and only released to {selectedProduct.seller} after delivery + your 10-day inspection window.
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={[
                            styles.submitCustomBtn,
                            { backgroundColor: COLORS.primary, marginTop: 12 },
                            isPlacingDirectOrder && { opacity: 0.7 },
                          ]}
                          disabled={isPlacingDirectOrder}
                          onPress={handlePlaceDirectOrder}
                        >
                          <Text style={styles.submitCustomBtnText}>
                            {isPlacingDirectOrder
                              ? 'Securing Escrow Payment...'
                              : `Buy Now • ${BRAND.currencySymbol}${checkoutFinalPayable.toLocaleString('en-IN')}`}
                          </Text>
                        </TouchableOpacity>
                      </>
                    )}

                    <TouchableOpacity
                      style={styles.cancelSecondaryBtn}
                      onPress={() => handleStartCustomFromProduct(selectedProduct)}
                    >
                      <Text style={styles.cancelSecondaryBtnText}>
                        {isSelectedOutOfStock
                          ? 'Commission a Fresh Batch (Request Custom Quote)'
                          : 'Need a custom size? Request Quote'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Seller Dispatch / Shipping Modal */}
      {shippingOrderId && (
        <Modal visible={!!shippingOrderId} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Dispatch Order & Add Tracking</Text>
                <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setShippingOrderId(null)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.inputLabel}>Courier / Carrier Partner</Text>
              <TextInput style={styles.modalInput} value={carrier} onChangeText={setCarrier} />
              <Text style={styles.inputLabel}>Consignment / Tracking Number *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. BD-89218201IN"
                placeholderTextColor={COLORS.textMuted}
                value={trackingNumber}
                onChangeText={setTrackingNumber}
              />
              <TouchableOpacity
                style={[styles.submitCustomBtn, { backgroundColor: COLORS.secondary }]}
                onPress={() => {
                  if (!trackingNumber.trim()) {
                    alert('Please enter a tracking number.');
                    return;
                  }
                  handleUpdateOrderStatus(shippingOrderId, 'SHIPPED', trackingNumber, carrier);
                }}
              >
                <Text style={styles.submitCustomBtnText}>Confirm Shipment</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Buyer Quote Accept Modal */}
      {activeInspectingRequest && (
        <Modal visible={!!activeInspectingRequest} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Incoming Quotes</Text>
                <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setActiveInspectingRequest(null)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.bodySmText, { marginBottom: 12 }]}>
                Request: <Text style={styles.statusHighlight}>{activeInspectingRequest.requirement}</Text>
              </Text>

              {selectedBuyerRequestQuotes.length === 0 ? (
                <View style={styles.modalEmptyState}>
                  <Text style={styles.emptyText}>
                    No quotes received yet. Switch to "Seller Portal" to submit a quote for this request!
                  </Text>
                </View>
              ) : (
                selectedBuyerRequestQuotes.map((q) => (
                  <View key={q.id} style={styles.quoteDetailCard}>
                    <View style={styles.adminRowBetween}>
                      <TouchableOpacity
                        onPress={() => {
                          setActiveInspectingRequest(null);
                          openArtisanProfile(q.sellerId, q.sellerName);
                        }}
                      >
                        <Text style={styles.artisanLinkName}>{q.sellerName} ↗</Text>
                        <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.accent }}>
                          {(q.sellerReviewCount ?? 0) > 0
                            ? `★ ${q.sellerAverageRating} • ${q.sellerPositiveReviews ?? 0} positive review(s)`
                            : 'New Studio'}
                        </Text>
                      </TouchableOpacity>
                      <Text style={[styles.priceHighlight, { color: COLORS.primary }]}>
                        {BRAND.currencySymbol}{q.price}
                      </Text>
                    </View>
                    <Text style={styles.deliveryTimeText}>⏱ Delivery: {q.deliveryDays} Days</Text>
                    {q.notes ? <Text style={styles.quoteNoteText}>"{q.notes}"</Text> : null}

                    {/* Quote Coupon Bar (1 coupon per order) */}
                    {(() => {
                      const appliedQ = appliedQuoteCoupons[q.id];
                      const qErr = quoteCouponErrors[q.id];
                      const qEligible = eligibleQuoteCouponsByQuote[q.id] || [];
                      const qPayable = appliedQ
                        ? Number(appliedQ.buyerPayableAmount)
                        : Number(q.price || 0);

                      return (
                        <View style={{ marginTop: 8 }}>
                          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                            <TextInput
                              style={[styles.modalInput, { flex: 1, marginBottom: 0, minHeight: 34, paddingVertical: 6, fontSize: 12 }]}
                              placeholder="Promo code (e.g. WELCOME150)"
                              placeholderTextColor={COLORS.textMuted}
                              autoCapitalize="characters"
                              value={quoteCouponInputs[q.id] || ''}
                              onChangeText={(v) =>
                                setQuoteCouponInputs((prev) => ({
                                  ...prev,
                                  [q.id]: v.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                                }))
                              }
                            />
                            <TouchableOpacity
                              style={{ backgroundColor: COLORS.secondary, height: 34, paddingHorizontal: 12, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' }}
                              onPress={() => handleApplyQuoteCoupon(q)}
                            >
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: '#FFFFFF' }}>Apply</Text>
                            </TouchableOpacity>
                          </View>

                          {qErr && (
                            <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.dangerText, marginBottom: 4 }}>
                              {qErr}
                            </Text>
                          )}

                          {appliedQ && (
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.successBg, borderRadius: RADIUS.sm, padding: 6, marginBottom: 6 }}>
                              <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.successText }}>
                                ✓ {appliedQ.coupon.code}: −{BRAND.currencySymbol}{appliedQ.discountAmount} (Pay {BRAND.currencySymbol}{qPayable.toLocaleString('en-IN')})
                              </Text>
                              <TouchableOpacity
                                onPress={() => {
                                  setAppliedQuoteCoupons((prev) => {
                                    const copy = { ...prev };
                                    delete copy[q.id];
                                    return copy;
                                  });
                                  setQuoteCouponInputs((prev) => ({ ...prev, [q.id]: '' }));
                                }}
                              >
                                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.dangerText }}>Remove</Text>
                              </TouchableOpacity>
                            </View>
                          )}

                          {qEligible.filter((c) => c.eligible).length > 0 && (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                              {qEligible
                                .filter((c) => c.eligible)
                                .map((c) => {
                                  const isPicked = appliedQ?.coupon?.code === c.code;
                                  return (
                                    <TouchableOpacity
                                      key={c.id}
                                      style={{
                                        backgroundColor: isPicked ? COLORS.primary : COLORS.primarySoft,
                                        paddingHorizontal: 8,
                                        paddingVertical: 4,
                                        borderRadius: RADIUS.pill,
                                      }}
                                      onPress={() => handleApplyQuoteCoupon(q, c.code)}
                                    >
                                      <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 10, color: isPicked ? '#FFFFFF' : COLORS.primary }}>
                                        {c.code} (−{BRAND.currencySymbol}{c.previewDiscount})
                                      </Text>
                                    </TouchableOpacity>
                                  );
                                })}
                            </View>
                          )}

                          <TouchableOpacity style={styles.acceptQuoteBtn} onPress={() => handleAcceptQuote(q)}>
                            <Text style={styles.acceptQuoteBtnText}>
                              Accept & Pay {BRAND.currencySymbol}{qPayable.toLocaleString('en-IN')} Securely
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })()}
                  </View>
                ))
              )}
            </View>
          </View>
        </Modal>
      )}

      {/* Custom Request Creation Modal */}
      {isCustomModalVisible && (
        <Modal visible={isCustomModalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Request Custom Craft Quote</Text>
                <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setCustomModalVisible(false)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }}>
                <Text style={styles.inputLabel}>Craft Category *</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                  {CRAFT_CATEGORIES.map((cat) => {
                    const active = craftCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setCraftCategory(cat)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                          borderRadius: RADIUS.pill,
                          borderWidth: 1,
                          borderColor: active ? COLORS.primary : COLORS.border,
                          backgroundColor: active ? COLORS.primarySoft : COLORS.background,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: FONTS.bodySemiBold,
                            fontSize: 12,
                            color: active ? COLORS.primary : COLORS.textSecondary,
                          }}
                        >
                          {active ? `✓ ${cat}` : cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.inputLabel}>What would you like made? *</Text>
                <TextInput
                  style={[styles.modalInput, styles.textArea]}
                  placeholder="e.g. 50 hand-painted terracotta lamps..."
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  value={craftRequirement}
                  onChangeText={setCraftRequirement}
                />

                <Text style={styles.inputLabel}>Target Budget ({BRAND.currencySymbol} optional)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. 5000"
                  placeholderTextColor={COLORS.textMuted}
                  value={targetBudget}
                  onChangeText={setTargetBudget}
                />

                <Text style={styles.inputLabel}>Location for Nearby Artisan Matching *</Text>
                <TouchableOpacity
                  onPress={handleCaptureBuyerGps}
                  disabled={capturingBuyerGps}
                  style={{
                    backgroundColor: buyerGps ? COLORS.successBg : COLORS.secondarySoft,
                    borderWidth: 1.5,
                    borderColor: buyerGps ? COLORS.successText : COLORS.secondary,
                    borderRadius: RADIUS.md,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FONTS.bodySemiBold,
                      fontSize: 13,
                      color: buyerGps ? COLORS.successText : COLORS.secondary,
                    }}
                  >
                    {capturingBuyerGps
                      ? 'Detecting GPS...'
                      : buyerGps
                      ? `✓ GPS Locked (${buyerGps.latitude.toFixed(3)}, ${buyerGps.longitude.toFixed(3)}) — Tap to Refresh`
                      : '📍 Use My Current GPS Location'}
                  </Text>
                </TouchableOpacity>

                {buyerGpsMsg && (
                  <Text
                    style={{
                      fontFamily: FONTS.body,
                      fontSize: 11,
                      color: buyerGps ? COLORS.successText : COLORS.textSecondary,
                      marginBottom: 8,
                    }}
                  >
                    {buyerGpsMsg}
                  </Text>
                )}

                <Text style={styles.inputLabel}>
                  Delivery Pincode {buyerGps ? '(Optional override for gift shipping)' : '(6-digit fallback) *'}
                </Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. 605001"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numeric"
                  maxLength={6}
                  value={deliveryPincode}
                  onChangeText={(val) => setDeliveryPincode(val.replace(/\D/g, '').slice(0, 6))}
                />

                <TouchableOpacity style={styles.submitCustomBtn} onPress={handleCustomOrderSubmit}>
                  <Text style={styles.submitCustomBtnText}>Broadcast via Adaptive Waves</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Seller Prepare Quote Modal */}
      {selectedRequestForQuote && (
        <Modal visible={!!selectedRequestForQuote} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Submit Artisan Quote</Text>
                <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setSelectedRequestForQuote(null)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.inputLabel}>Quote Price ({BRAND.currencySymbol}) *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="3200"
                placeholderTextColor={COLORS.textMuted}
                value={quotePrice}
                onChangeText={setQuotePrice}
              />
              <Text style={styles.inputLabel}>Delivery Time (Days) *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="6"
                placeholderTextColor={COLORS.textMuted}
                value={quoteDays}
                onChangeText={setQuoteDays}
              />
              <Text style={styles.inputLabel}>Artisan Notes</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea]}
                placeholder="Materials, finish details, customization notes..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                value={quoteNotes}
                onChangeText={setQuoteNotes}
              />
              <TouchableOpacity
                style={[styles.submitCustomBtn, { backgroundColor: COLORS.secondary }]}
                onPress={handleQuoteSubmit}
              >
                <Text style={styles.submitCustomBtnText}>Send Quote to Buyer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Buyer Dispute Modal */}
      {disputeOrderId && (
        <Modal visible={!!disputeOrderId} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Report an Issue / Dispute</Text>
                <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setDisputeOrderId(null)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.inputLabel}>Describe what went wrong with your craft order *</Text>
              <TextInput
                style={[styles.modalInput, styles.textArea]}
                placeholder="e.g. Item arrived damaged, incorrect size, or finish does not match specifications..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                value={disputeReason}
                onChangeText={setDisputeReason}
              />
              <TouchableOpacity
                style={[styles.submitCustomBtn, { backgroundColor: COLORS.dangerText }]}
                onPress={handleRaiseDispute}
              >
                <Text style={styles.submitCustomBtnText}>Freeze Escrow & Submit Dispute</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Admin Dispute Mediation Modal */}
      <Modal
        visible={mediationModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMediationModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>⚖️ Admin Dispute Mediation</Text>
              <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setMediationModalVisible(false)}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedDisputeOrder && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.orderSummaryBox}>
                  <Text style={styles.summaryLabel}>Order ID</Text>
                  <Text style={styles.summaryValue}>#{selectedDisputeOrder.id}</Text>

                  <Text style={styles.summaryLabel}>Artisan / Seller</Text>
                  <Text style={styles.summaryValue}>{selectedDisputeOrder.sellerName || 'Artisan'}</Text>

                  <Text style={styles.summaryLabel}>Escrow Amount</Text>
                  <Text style={styles.priceHighlight}>
                    {BRAND.currencySymbol}
                    {Number(selectedDisputeOrder.totalAmount || 0).toLocaleString('en-IN')}
                  </Text>

                  <View style={styles.disputeReasonContainer}>
                    <Text style={styles.disputeReasonLabel}>Buyer Dispute Reason:</Text>
                    <Text style={styles.disputeReasonText}>
                      "{selectedDisputeOrder.disputeReason || 'No reason specified by buyer.'}"
                    </Text>
                  </View>
                </View>

                <Text style={styles.inputHeading}>Resolution Action</Text>
                <View style={styles.actionButtonGroup}>
                  <TouchableOpacity
                    style={[
                      styles.actionChoiceBtn,
                      resolvingAction === 'REFUND_BUYER' && styles.actionChoiceBtnRefundActive,
                    ]}
                    onPress={() => setResolvingAction('REFUND_BUYER')}
                  >
                    <Text
                      style={[
                        styles.actionChoiceText,
                        resolvingAction === 'REFUND_BUYER' && styles.actionChoiceTextActive,
                      ]}
                    >
                      ↩️ Refund Buyer
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.actionChoiceBtn,
                      resolvingAction === 'RELEASE_TO_SELLER' && styles.actionChoiceBtnReleaseActive,
                    ]}
                    onPress={() => setResolvingAction('RELEASE_TO_SELLER')}
                  >
                    <Text
                      style={[
                        styles.actionChoiceText,
                        resolvingAction === 'RELEASE_TO_SELLER' && styles.actionChoiceTextActive,
                      ]}
                    >
                      💰 Release to Artisan
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.inputHeading}>Audited Resolution Notes *</Text>
                <TextInput
                  style={styles.notesInput}
                  placeholder="Document clear justification for the audit trail..."
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  numberOfLines={4}
                  value={mediationNotes}
                  onChangeText={setMediationNotes}
                />

                <TouchableOpacity
                  style={[styles.submitResolutionBtn, isSubmittingResolution && { opacity: 0.7 }]}
                  onPress={submitMediationResolution}
                  disabled={isSubmittingResolution}
                >
                  <Text style={styles.submitResolutionText}>
                    {isSubmittingResolution ? 'Auditing & Resolving...' : 'Confirm & Finalize Resolution'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Two-Way In-App Messaging Modal */}
      <Modal visible={chatVisible} animationType="slide" transparent={true}>
        <View style={styles.chatBackdrop}>
          <View style={styles.chatSheet}>
            <View style={styles.chatHeader}>
              <View>
                <Text style={styles.modalTitle}>Order Chat</Text>
                <Text style={styles.captionText}>
                  Replying as {activeRole === 'buyer' ? 'Buyer' : activeStudioName}
                </Text>
              </View>
              <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setChatVisible(false)}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.chatList}>
              {messages.length === 0 ? (
                <View style={styles.modalEmptyState}>
                  <Text style={styles.emptyText}>
                    No messages yet. Share progress updates, custom dimensions, or reference photos here.
                  </Text>
                </View>
              ) : (
                messages.map((msg, index) => {
                  const isFromBuyer =
                    msg.senderId === 'buyer_test_01' ||
                    msg.senderId === 'buyer123' ||
                    msg.senderId === 'buyer';
                  const isMine = activeRole === 'buyer' ? isFromBuyer : !isFromBuyer;

                  return (
                    <View
                      key={msg.id || index}
                      style={[
                        styles.chatBubble,
                        isMine ? styles.chatBubbleMine : styles.chatBubbleTheirs,
                      ]}
                    >
                      <Text style={styles.chatSenderLabel}>
                        {isMine ? 'You' : isFromBuyer ? 'Buyer' : 'Artisan'}
                      </Text>
                      {msg.imageUrl && (
                        <Image source={{ uri: msg.imageUrl }} style={styles.chatImage} />
                      )}
                      {msg.content ? <Text style={styles.chatText}>{msg.content}</Text> : null}
                    </View>
                  );
                })
              )}
            </ScrollView>

            {selectedImage && (
              <View style={styles.chatPreviewWrap}>
                <Image source={{ uri: selectedImage }} style={styles.chatPreviewThumb} />
                <TouchableOpacity
                  onPress={() => setSelectedImage(null)}
                  style={styles.chatRemoveThumbBtn}
                >
                  <Text style={styles.chatRemoveThumbText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.chatInputRow}>
              <TouchableOpacity onPress={handlePickImage} style={styles.chatAttachBtn}>
                <Text style={{ fontSize: 16 }}>📎</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.chatInput}
                placeholder="Type a message..."
                placeholderTextColor={COLORS.textMuted}
                value={newMessageText}
                onChangeText={setNewMessageText}
              />
              <TouchableOpacity
                onPress={handleSendMessage}
                style={[
                  styles.chatSendBtn,
                  activeRole === 'seller' && { backgroundColor: COLORS.secondary },
                ]}
              >
                <Text style={styles.chatSendBtnText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Review & Rating Modal */}
      <Modal visible={showReviewModal} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Rate your Artisan</Text>
              <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setShowReviewModal(false)}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Tap to Rate ({rating} / 5 ★) *</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRating(star)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: RADIUS.md,
                    borderWidth: 1.5,
                    borderColor: star <= rating ? COLORS.accent : COLORS.border,
                    backgroundColor: star <= rating ? COLORS.primarySoft : COLORS.background,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 18,
                      color: star <= rating ? COLORS.accent : COLORS.textMuted,
                    }}
                  >
                    ★
                  </Text>
                  <Text
                    style={{
                      fontFamily: FONTS.bodySemiBold,
                      fontSize: 11,
                      color: star <= rating ? COLORS.textPrimary : COLORS.textMuted,
                    }}
                  >
                    {star}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Comment</Text>
            <TextInput
              style={[styles.modalInput, styles.textArea]}
              multiline
              value={reviewComment}
              onChangeText={setReviewComment}
              placeholder="How was the craft quality and delivery experience?"
              placeholderTextColor={COLORS.textMuted}
            />

            <TouchableOpacity
              style={[styles.submitCustomBtn, { backgroundColor: COLORS.successText }]}
              onPress={() => {
                if (selectedOrderForReview) {
                  submitReview(
                    selectedOrderForReview.id,
                    selectedOrderForReview.sellerId || 'seller_artisan_01'
                  );
                }
              }}
            >
              <Text style={styles.submitCustomBtnText}>Submit Review</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelSecondaryBtn}
              onPress={() => setShowReviewModal(false)}
            >
              <Text style={styles.cancelSecondaryBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Admin Product Disparity Edit Modal */}
      {editingProduct && (
        <Modal visible={!!editingProduct} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Override Product Details</Text>
                <TouchableOpacity style={styles.modalCloseCircle} onPress={() => setEditingProduct(null)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.captionText, { marginBottom: 12 }]}>
                Artisan: <Text style={styles.statusHighlight}>{editingProduct.seller}</Text>
              </Text>

              <Text style={styles.inputLabel}>Product Title</Text>
              <TextInput
                style={styles.modalInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Product title"
                placeholderTextColor={COLORS.textMuted}
              />

              <Text style={styles.inputLabel}>Listing Price</Text>
              <View style={styles.currencyInputWrap}>
                <Text selectable={false} style={styles.currencyPrefix}>
                  {BRAND.currencySymbol}
                </Text>
                <TextInput
                  style={styles.currencyField}
                  value={editPrice}
                  onChangeText={(val) => setEditPrice(val.replace(/[^0-9,]/g, ''))}
                  placeholder="1,299"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numeric"
                />
              </View>

              <TouchableOpacity
                style={[styles.submitCustomBtn, { backgroundColor: COLORS.successText }]}
                onPress={handleAdminUpdateProduct}
              >
                <Text style={styles.submitCustomBtnText}>Save & Sync Listing</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
            </View>
      </View>
    
      {/* Floating Role-Aware Craft Assistant (Buyer Concierge & Admin Ops Insights) */}
      <CraftAssistantWidget
        activeRole={activeRole}
        buyerId="buyer_test_01"
        onOpenProduct={(prod) => {
          const full = catalogProducts.find((c) => c.id === prod.id);
          setSelectedProduct(
            full || {
              id: prod.id,
              name: prod.name,
              price: prod.price,
              sellerId: prod.sellerId,
              seller: prod.seller,
              type: 'Normal',
              category: prod.category,
              occasion: prod.occasion,
              deal: prod.deal,
              imageUrl: prod.imageUrl,
              availableQuantity: prod.availableQuantity,
            }
          );
        }}
        onOpenStudio={(sellerId, studioName) => openArtisanProfile(sellerId, studioName)}
        onFilterCatalog={({ category, search, occasion }) => {
          setBuyerTab('catalog');
          if (category) setSelectedCategory(category);
          if (search !== undefined) setSearchQuery(search);
          if (occasion !== undefined) setSelectedOccasion(occasion);
        }}
        onOpenCustomRequest={(prefill) => {
            if (prefill.category) setCraftCategory(prefill.category);
            if (prefill.requirement) setCraftRequirement(prefill.requirement);
            if (prefill.budget) setTargetBudget(prefill.budget);
            if (prefill.pincode) setDeliveryPincode(prefill.pincode);
            setCustomModalVisible(true);
        }}
        onOpenBuyerOrders={() => setBuyerTab('orders')}
        onOpenAdminSection={(section) => setAdminSection(section)}
      />
      {/* Global 24-Hr Hyperlocal Express Checkout Modal */}
      {expressCheckoutItem && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setExpressCheckoutItem(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.55)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 20,
            }}
          >
            <View
              style={{
                backgroundColor: '#FFFDF9',
                borderRadius: 16,
                borderWidth: 1,
                borderColor: COLORS.border,
                padding: 20,
                maxWidth: 520,
                width: '100%',
              }}
            >
              <Text style={styles.adminCardTitle}>
                ⚡ 24-Hr Express Checkout · {expressCheckoutItem.name || expressCheckoutItem.title}
              </Text>
              <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginBottom: 12 }}>
                {expressCheckoutItem.sellerName} · 📍 {expressCheckoutItem.distanceKm} km away · Est. {expressCheckoutItem.estimatedHours || 12}h
              </Text>

              <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>FULFILLMENT MODE</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <TouchableOpacity
                  style={[
                    styles.reqFilterPill,
                    expressCheckoutMode === 'LOCAL_DELIVERY' && styles.reqFilterPillBuyerActive,
                  ]}
                  onPress={() => setExpressCheckoutMode('LOCAL_DELIVERY')}
                >
                  <Text
                    style={[
                      styles.reqFilterText,
                      expressCheckoutMode === 'LOCAL_DELIVERY' && styles.reqFilterTextActive,
                    ]}
                  >
                    🛵 24-Hr Local Delivery (+₹{expressCheckoutItem.expressDeliveryFee ?? 150})
                  </Text>
                </TouchableOpacity>
                {expressCheckoutItem.expressPickupEnabled !== false && (
                  <TouchableOpacity
                    style={[
                      styles.reqFilterPill,
                      expressCheckoutMode === 'STUDIO_PICKUP' && styles.reqFilterPillBuyerActive,
                    ]}
                    onPress={() => setExpressCheckoutMode('STUDIO_PICKUP')}
                  >
                    <Text
                      style={[
                        styles.reqFilterText,
                        expressCheckoutMode === 'STUDIO_PICKUP' && styles.reqFilterTextActive,
                      ]}
                    >
                      🏠 Studio Pickup (FREE)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <Text style={[styles.bentoLabel, { marginBottom: 6 }]}>QUANTITY (MAX {expressCheckoutItem.availableQuantity || 1})</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <TouchableOpacity
                  style={styles.reqFilterPill}
                  onPress={() => setExpressCheckoutQty((q) => Math.max(1, q - 1))}
                >
                  <Text style={styles.reqFilterText}>−</Text>
                </TouchableOpacity>
                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.textPrimary }}>
                  {expressCheckoutQty}
                </Text>
                <TouchableOpacity
                  style={styles.reqFilterPill}
                  onPress={() =>
                    setExpressCheckoutQty((q) => Math.min(Number(expressCheckoutItem.availableQuantity || 1), q + 1))
                  }
                >
                  <Text style={styles.reqFilterText}>+</Text>
                </TouchableOpacity>
              </View>

              {expressCheckoutMode === 'LOCAL_DELIVERY' ? (
                <>
                  <Text style={[styles.bentoLabel, { marginBottom: 4 }]}>LOCAL DELIVERY ADDRESS</Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: '#FFFFFF',
                        borderWidth: 1,
                        borderColor: COLORS.border,
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        marginBottom: 12,
                      },
                    ]}
                    placeholder="House/Flat, Street, Landmark"
                    value={expressDeliveryAddress}
                    onChangeText={setExpressDeliveryAddress}
                  />
                </>
              ) : (
                <View style={{ backgroundColor: COLORS.surfaceWarm, padding: 10, borderRadius: 8, marginBottom: 12 }}>
                  <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.textPrimary }}>
                    🏠 Pickup Location: {expressCheckoutItem.studioAddress}
                  </Text>
                  <Text style={{ fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
                    You'll be notified the moment the artisan marks your craft Ready for Pickup.
                  </Text>
                </View>
              )}

              <View
                style={{
                  backgroundColor: COLORS.successBg,
                  borderWidth: 1,
                  borderColor: '#BBF7D0',
                  borderRadius: 8,
                  padding: 10,
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 11, color: COLORS.successText }}>
                  🛡️ 60-Min Artisan SLA Protection: Escrow holds your payment until delivery. If the studio rejects or doesn't confirm within 60 mins, you get an instant auto-refund.
                </Text>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 13, color: COLORS.textSecondary }}>
                  Total Escrow Payable
                </Text>
                <Text style={{ fontFamily: FONTS.bodyBold, fontSize: 18, color: COLORS.primary }}>
                  ₹
                  {Number(expressCheckoutItem.numericPrice || 0) * expressCheckoutQty +
                    (expressCheckoutMode === 'LOCAL_DELIVERY' ? Number(expressCheckoutItem.expressDeliveryFee || 150) : 0)}
                </Text>
              </View>

              {expressCheckoutError ? (
                <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 8, padding: 10, marginBottom: 10 }}>
                  <Text style={{ fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.dangerText }}>
                    {expressCheckoutError}
                  </Text>
                </View>
              ) : null}

              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                <TouchableOpacity style={styles.reqFilterPill} onPress={() => setExpressCheckoutItem(null)}>
                  <Text style={styles.reqFilterText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.buyerQuotesBtnCompact}
                  disabled={expressCheckoutSubmitting}
                  onPress={handlePlaceExpressOrder}
                >
                  <Text style={styles.buyerQuotesBtnCompactText}>
                    {expressCheckoutSubmitting ? 'Placing Order...' : '⚡ Confirm 24-Hr Express'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Global Evidence Photo / Video Preview Modal (Buyer, Seller & Admin) */}
      {previewEvidence && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewEvidence(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.68)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 20,
            }}
          >
            <View
              style={{
                backgroundColor: '#FFFDF9',
                borderRadius: 16,
                borderWidth: 1,
                borderColor: COLORS.border,
                padding: 18,
                maxWidth: 660,
                width: '100%',
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <Text style={styles.adminCardTitle}>
                  {previewEvidence.stage === 'PRE_DISPATCH'
                    ? '📦 Artisan Pre-Dispatch Proof'
                    : '📷 Buyer Claim Evidence'}
                </Text>
                <TouchableOpacity
                  style={styles.reqFilterPill}
                  onPress={() => setPreviewEvidence(null)}
                >
                  <Text style={styles.reqFilterText}>✕ Close</Text>
                </TouchableOpacity>
              </View>

              {previewEvidence.caption ? (
                <Text
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 12,
                    color: COLORS.textSecondary,
                    marginBottom: 10,
                  }}
                >
                  {previewEvidence.caption}
                </Text>
              ) : null}

              <View
                style={{
                  backgroundColor: '#161616',
                  borderRadius: 10,
                  overflow: 'hidden',
                  width: '100%',
                  height: 360,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {previewEvidence.mediaType === 'VIDEO' ? (
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontFamily: FONTS.bodyMedium,
                      fontSize: 13,
                      padding: 16,
                      textAlign: 'center',
                    }}
                  >
                    🎥 Video Proof: {previewEvidence.mediaUrl}
                  </Text>
                ) : (
                  <Image
                    source={{ uri: previewEvidence.mediaUrl }}
                    style={{ width: '100%', height: 360 }}
                    resizeMode="contain"
                  />
                )}
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 12,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 11,
                    color: COLORS.textMuted,
                    flex: 1,
                  }}
                  numberOfLines={1}
                >
                  {previewEvidence.mediaUrl}
                </Text>
                {typeof window !== 'undefined' && previewEvidence.mediaUrl ? (
                  <TouchableOpacity
                    style={styles.quoteActionBtnCompact}
                    onPress={() =>
                      window.open(previewEvidence.mediaUrl, '_blank', 'noopener,noreferrer')
                    }
                  >
                    <Text style={styles.quoteActionBtnText}>Open Full Size ↗</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  productGridWide: {
    justifyContent: 'flex-start',
    gap: 16,
  },
  productCardWide: {
    width: '31.5%',
    marginBottom: 4,
  },
  imagePlaceholderDesktop: {
    height: undefined,
    aspectRatio: 4 / 3,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  bentoGridDesktop: {
    flexWrap: 'nowrap',
    gap: 12,
  },
  bentoCard: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...SHADOWS.card,
  },
  bentoCardBuyerActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  bentoCardAdminActive: {
    borderColor: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceWarm,
  },
  bentoCardDanger: {
    borderColor: COLORS.dangerText,
    backgroundColor: COLORS.dangerBg,
  },
  bentoCardWarning: {
    borderColor: COLORS.warningText,
    backgroundColor: COLORS.warningBg,
  },
  reqFilterPillBuyerActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  requestCardBuyerActionable: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  buyerReqFooterRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  buyerReqFooterHint: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  buyerAcceptedBtnCompact: {
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  buyerAcceptedBtnCompactText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.successText,
  },
  buyerQuotesBtnCompact: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  buyerQuotesBtnCompactText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  bentoCardAccent: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondarySoft,
  },
  bentoLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  bentoValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  bentoValue: {
    fontFamily: FONTS.headingBold,
    fontSize: 22,
    color: COLORS.textPrimary,
  },
  bentoSub: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  reqFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  reqFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reqFilterPillActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  reqFilterText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  reqFilterTextActive: {
    color: COLORS.textOnPrimary,
  },
  reqFilterCount: {
    backgroundColor: COLORS.surfaceWarm,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  reqFilterCountActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  reqFilterCountText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    color: COLORS.textPrimary,
  },
  reqFilterCountTextActive: {
    color: COLORS.textOnPrimary,
  },
  requestCardDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  requestCardActionable: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
  },
  requestCardMuted: {
    backgroundColor: '#FCFBF8',
    opacity: 0.9,
  },
  reqLeftZone: {
    flex: 1,
    minWidth: 0,
  },
  reqMetaPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 7,
  },
  reqPinChip: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  reqTitleCompact: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.textPrimary,
  },
  reqSubMeta: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  reqRightZone: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reqRightZoneDesktop: {
    marginTop: 0,
    paddingTop: 0,
    borderTopWidth: 0,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
    paddingLeft: 18,
    minWidth: 210,
    flexDirection: 'column',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
  },
  reqBudgetLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.7,
    color: COLORS.textMuted,
  },
  reqBudgetBig: {
    fontFamily: FONTS.headingBold,
    fontSize: 19,
    color: COLORS.textPrimary,
  },
  reqActionWrap: {
    alignItems: 'flex-end',
  },
  quoteActionBtnCompact: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    minHeight: 36,
    paddingHorizontal: 16,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quotedPillCompact: {
    backgroundColor: COLORS.secondarySoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  quotedPillCompactText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.secondary,
  },
  bookedPillCompact: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  bookedPillCompactText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.successText,
  },
  appShell: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.background,
  },
  desktopSidebar: {
    width: 264,
    backgroundColor: COLORS.surface,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  mainWorkspace: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.background,
  },
  desktopTopBar: {
    minHeight: 50,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
  },
  desktopBreadcrumbWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  desktopStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  desktopBreadcrumbText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  drawerHeaderDocked: {
    paddingTop: 18,
    paddingBottom: 14,
  },
  devStudioToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  devStudioToggleText: {
    flex: 1,
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  devStudioToggleChevron: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  devStudioListWrap: {
    marginTop: 6,
    gap: 4,
  },
  sidebarStudioCard: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    marginBottom: 8,
  },
  sidebarStudioLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  sidebarStudioChip: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sidebarStudioChipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  sidebarStudioChipText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  sidebarStudioMeta: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  sidebarStudioChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  drawerSellerActionBtn: {
    backgroundColor: COLORS.secondary,
    minHeight: 36,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  hamburgerTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hamburgerTriggerIcon: {
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 17,
  },
  hamburgerTriggerText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  drawerRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 16, 12, 0.45)',
  },
  drawerPanel: {
    width: 300,
    maxWidth: '84%',
    height: '100%',
    backgroundColor: COLORS.surface,
    borderRightWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'web' ? 20 : 48,
    paddingBottom: 14,
    backgroundColor: COLORS.surfaceWarm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  drawerBrandTitle: {
    fontFamily: FONTS.display,
    fontSize: 17,
    color: COLORS.textPrimary,
  },
  drawerRoleBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  drawerRoleBadgeText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  drawerIdentityText: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  drawerCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerCloseBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  drawerScrollContent: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  drawerSectionHeading: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
    paddingHorizontal: 6,
  },
  drawerNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    marginBottom: 3,
  },
  drawerNavItemActive: {
    backgroundColor: COLORS.primarySoft,
  },
  drawerNavItemActiveSeller: {
    backgroundColor: COLORS.secondarySoft,
  },
  drawerNavItemActiveAdmin: {
    backgroundColor: COLORS.surfaceWarm,
  },
  drawerNavText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
    flex: 1,
  },
  drawerNavTextActive: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.primary,
  },
  drawerNavTextActiveSeller: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.secondary,
  },
  drawerNavTextActiveAdmin: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.textPrimary,
  },
  drawerCountPill: {
    backgroundColor: COLORS.surfaceWarm,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  drawerCountPillText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  drawerPrimaryActionBtn: {
    backgroundColor: COLORS.primary,
    minHeight: 36,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  drawerPrimaryActionText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  drawerSubCard: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 10,
    marginHorizontal: 4,
    marginBottom: 8,
    gap: 6,
  },
  drawerSubMuted: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  drawerCouponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  drawerCouponCode: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.primary,
  },
  drawerCouponMeta: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  drawerSoonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    opacity: 0.65,
  },
  drawerSoonText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  drawerSoonPill: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  drawerSoonPillText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    color: COLORS.textMuted,
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  drawerFooterLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  drawerRoleSwitchRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  drawerRoleSwitchBtn: {
    flex: 1,
    minHeight: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerRoleSwitchText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  drawerVersionText: {
    fontFamily: FONTS.body,
    fontSize: 10,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  purposeStripWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  purposeStripContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  purposeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  purposeBadgeText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  purposeMessageText: {
    flex: 1,
    minWidth: 180,
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 17,
  },
  purposeCtaBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  purposeCtaText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.textOnPrimary,
  },
  purposeDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  purposeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
  },
  purposeDotActive: {
    width: 16,
    backgroundColor: COLORS.primary,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Workspace Switcher
  roleToggleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginTop: 0,
  },
  roleLabel: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textSecondary,
  },
  togglePillContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleBtn: {
    minHeight: 28,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleBtnBuyerActive: {
    backgroundColor: COLORS.primary,
  },
  toggleBtnSellerActive: {
    backgroundColor: COLORS.secondary,
  },
  toggleBtnAdminActive: {
    backgroundColor: COLORS.textPrimary,
  },
  toggleBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  toggleBtnTextActive: {
    color: COLORS.textOnPrimary,
  },

  // Buyer Header & Navigation
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 12,
    backgroundColor: COLORS.background,
  },
  headerTextGroup: {
    flex: 1,
    marginRight: 12,
  },
  platformTitle: {
    ...TYPOGRAPHY.display,
  },
  subGreeting: {
    ...TYPOGRAPHY.bodySm,
    marginTop: 2,
  },
  customOrderBtn: {
    backgroundColor: COLORS.primary,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  customOrderText: {
    ...TYPOGRAPHY.button,
    color: COLORS.textOnPrimary,
  },
  buyerTabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
  },
  sellerTabBarWrap: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  sellerTabScrollContent: {
    paddingHorizontal: SPACING.lg,
  },
  buyerTabBtn: {
    paddingVertical: 10,
    marginRight: 18,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  buyerTabBtnActive: {
    borderBottomColor: COLORS.primary,
  },
  buyerTabText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  buyerTabTextActive: {
    color: COLORS.primary,
  },
  sellerTabBtnActive: {
    borderBottomColor: COLORS.secondary,
  },
  sellerTabTextActive: {
    color: COLORS.secondary,
  },

  // Buyer Catalog
  innerBuyerContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  tabSubDesc: {
    ...TYPOGRAPHY.bodySm,
    marginTop: 3,
    marginBottom: SPACING.lg,
  },
  searchContainer: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingRight: 8,
    ...SHADOWS.card,
  },
  searchInput: {
    ...TYPOGRAPHY.input,
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  searchClearBtn: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchClearText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: FONTS.bodyBold,
  },
  scrollContent: {
    paddingBottom: 36,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h2,
  },
  clearLinkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.primary,
  },
  eventScrollView: {
    paddingLeft: SPACING.lg,
    marginVertical: SPACING.xs,
  },
  eventCard: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#FDE2CE',
    borderWidth: 1.5,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginRight: 12,
    width: 230,
    ...SHADOWS.card,
  },
  eventCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFE8D9',
  },
  eventBadge: {
    backgroundColor: COLORS.accent,
    alignSelf: 'flex-start',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginBottom: 10,
  },
  eventBadgeActive: {
    backgroundColor: COLORS.primary,
  },
  eventBadgeText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.textOnPrimary,
    fontSize: 10,
  },
  eventTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: 4,
  },
  eventSubtitle: {
    ...TYPOGRAPHY.bodySm,
  },
  categoryContainer: {
    paddingVertical: 12,
    paddingLeft: SPACING.lg,
  },
  categoryChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    minHeight: 30,
    paddingVertical: 5,
    paddingHorizontal: 12,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeCategoryChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  activeAdminFilterChip: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  categoryText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  activeCategoryText: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textOnPrimary,
  },
  catalogEmptyWrap: {
    paddingHorizontal: SPACING.lg,
  },
  emptyActionPair: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginTop: 4,
  },
  productCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    width: '48%',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  imagePlaceholder: {
    height: 128,
    backgroundColor: COLORS.surfaceWarm,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imagePlaceholderText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  dealPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  dealPillText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.textOnPrimary,
    fontSize: 10,
  },
  occasionTagPill: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(255, 253, 249, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  occasionTagText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  productDetails: {
    padding: 12,
  },
  sellerLinkText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontFamily: FONTS.bodySemiBold,
    marginBottom: 3,
  },
  artisanLinkName: {
    ...TYPOGRAPHY.body,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.secondary,
    marginTop: 2,
  },
  productName: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  productCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    ...TYPOGRAPHY.price,
    color: COLORS.primary,
  },
  cardMiniCta: {
    backgroundColor: COLORS.primarySoft,
    minHeight: 24,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardMiniCtaCustom: {
    backgroundColor: COLORS.secondarySoft,
  },
  cardMiniCtaText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.primary,
  },
  cardMiniCtaTextCustom: {
    color: COLORS.secondary,
  },

  // Product Detail Modal
  detailHeroBox: {
    height: 170,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 14,
  },
  detailHeroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  detailHeroPlaceholder: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textMuted,
  },
  detailMetaRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  detailOccasionPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  detailOccasionText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.primary,
  },
  detailTitle: {
    ...TYPOGRAPHY.h1,
    fontSize: 20,
    lineHeight: 27,
  },
  detailStudioLink: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginTop: 6,
    marginBottom: 10,
  },
  detailStudioLinkText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.secondary,
  },
  detailPrice: {
    ...TYPOGRAPHY.price,
    fontSize: 22,
    color: COLORS.primary,
    marginBottom: 10,
  },
  detailDescription: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  detailCheckoutCard: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailCheckoutTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: 4,
  },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  qtyCount: {
    ...TYPOGRAPHY.price,
    minWidth: 32,
    textAlign: 'center',
  },
  escrowGuaranteeBox: {
    backgroundColor: COLORS.successBg,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  escrowGuaranteeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.successText,
    lineHeight: 17,
  },

  // Requests & Orders Cards
  requestCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderTypeTagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderTypeTag: {
    backgroundColor: COLORS.surfaceWarm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orderTypeTagText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontFamily: FONTS.bodySemiBold,
  },
  infoPill: {
    backgroundColor: COLORS.infoBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  infoPillText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.infoText,
  },
  pincodeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  reqDescription: {
    ...TYPOGRAPHY.body,
    fontFamily: FONTS.bodyMedium,
    marginBottom: 8,
  },
  reqBudgetText: {
    ...TYPOGRAPHY.bodySm,
    marginBottom: 12,
  },
  reqBudgetValue: {
    ...TYPOGRAPHY.price,
    fontSize: 14,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 32,
    alignItems: 'center',
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  emptyText: {
    ...TYPOGRAPHY.bodySm,
    textAlign: 'center',
  },
  emptyCtaBtn: {
    backgroundColor: COLORS.primary,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    marginTop: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCtaText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },
  acceptedBadgeBox: {
    backgroundColor: COLORS.successBg,
    padding: 10,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  acceptedBadgeText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.successText,
  },
  viewQuotesBtn: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  viewQuotesBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.primary,
  },

  // Order Cards & Badges
  orderCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  badgeProtected: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeProtectedText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.warningText,
  },
  badgeCompleted: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeCompletedText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.successText,
  },
  badgeDisputed: {
    backgroundColor: COLORS.dangerBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeDisputedText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.dangerText,
  },
  orderIdText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
  },
  orderItemTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 16,
    marginBottom: 3,
  },
  orderTimestamp: {
    ...TYPOGRAPHY.caption,
    marginBottom: 8,
  },
  priceHighlight: {
    ...TYPOGRAPHY.price,
    marginTop: 2,
  },
  statusLine: {
    ...TYPOGRAPHY.bodySm,
    marginTop: 4,
  },
  statusHighlight: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textPrimary,
  },
  trackingBox: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  trackingText: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.textPrimary,
  },
  confirmDeliveryBtn: {
    backgroundColor: COLORS.successText,
    borderRadius: RADIUS.md,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  confirmDeliveryBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },
  protectionActiveBox: {
    backgroundColor: COLORS.warningBg,
    borderRadius: RADIUS.md,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  protectionActiveTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.warningText,
  },
  protectionActiveDesc: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.warningText,
    marginTop: 4,
  },
  raiseDisputeBtn: {
    backgroundColor: COLORS.dangerText,
    borderRadius: RADIUS.md,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginTop: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  raiseDisputeBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  orderUtilityRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  openChatBtn: {
    flex: 1,
    backgroundColor: COLORS.secondarySoft,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  openChatBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.secondary,
  },
  reviewBtn: {
    flex: 1,
    backgroundColor: COLORS.successBg,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewBtnDisabled: {
    backgroundColor: COLORS.surfaceWarm,
  },
  reviewBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.successText,
  },
  reviewBtnTextDisabled: {
    color: COLORS.textMuted,
  },
  disputeBanner: {
    backgroundColor: COLORS.dangerBg,
    borderColor: '#F8B4B4',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 14,
    marginTop: 12,
  },
  disputeBannerTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.dangerText,
  },
  disputeBannerBody: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  disputeBannerHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.dangerText,
    marginTop: 4,
  },
  mediationTriggerBtn: {
    backgroundColor: COLORS.dangerText,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    marginTop: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediationTriggerText: {
    ...TYPOGRAPHY.button,
    color: COLORS.textOnPrimary,
  },

  // Seller Portal
  sellerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  sellerHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 12,
    backgroundColor: COLORS.background,
  },
  sellerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sellerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    marginBottom: 6,
  },
  sellerBadgeText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.secondary,
  },
  sellerTitle: {
    ...TYPOGRAPHY.h1,
  },
  addCraftBtn: {
    backgroundColor: COLORS.secondary,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  addCraftBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  sellerScrollContent: {
    padding: SPACING.lg,
    paddingBottom: 36,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  quoteActionBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quoteActionBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  sellerOrderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  sellerActionRow: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  prodActionBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  prodActionBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  shipActionBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shipActionBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  sellerChatBtn: {
    backgroundColor: COLORS.secondarySoft,
    borderRadius: RADIUS.md,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerChatBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.secondary,
  },
  dispatchedBox: {
    backgroundColor: COLORS.infoBg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  dispatchedText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.infoText,
  },
  deliveredBox: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  deliveredText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.successText,
  },

  // Seller Listings Tab & Modal
  listingsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 4,
  },
  sellerListingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOWS.card,
  },
  sellerListingThumb: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
    resizeMode: 'cover',
  },
  sellerListingPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceWarm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
  },
  sellerListingInfo: {
    flex: 1,
  },
  deleteListingBtn: {
    backgroundColor: COLORS.dangerBg,
    minHeight: 28,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteListingBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.dangerText,
  },
  listingPhotoBox: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  listingPhotoPreview: {
    width: '100%',
    height: 150,
    borderRadius: RADIUS.md,
    resizeMode: 'cover',
  },
  listingPhotoBtn: {
    backgroundColor: COLORS.secondarySoft,
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listingPhotoBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.secondary,
  },
  chipPickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  pickerChip: {
    minHeight: 28,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerChipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  pickerChipText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  pickerChipTextActive: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textOnPrimary,
  },

  // Admin Portal
  adminContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  adminHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 14,
    backgroundColor: COLORS.surfaceWarm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  adminGovernancePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    marginBottom: 6,
  },
  adminGovernanceText: {
    ...TYPOGRAPHY.badge,
    color: COLORS.textOnPrimary,
  },
  adminTitle: {
    ...TYPOGRAPHY.h1,
  },
  adminTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  adminTabBtn: {
    minHeight: 30,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adminTabBtnActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  adminTabText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  adminTabTextActive: {
    color: COLORS.textOnPrimary,
  },
  adminScrollContent: {
    padding: SPACING.lg,
    paddingBottom: 40,
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SPACING.lg,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  metricLabel: {
    ...TYPOGRAPHY.badge,
    color: COLORS.textMuted,
  },
  metricValue: {
    fontFamily: FONTS.bodyBold,
    fontSize: 24,
    color: COLORS.textPrimary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  adminCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  adminSectionTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: 12,
  },
  adminInput: {
    ...TYPOGRAPHY.input,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  adminRoleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  adminRolePickBtn: {
    flex: 1,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceWarm,
  },
  adminRolePickText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  adminPrimaryBtn: {
    backgroundColor: COLORS.textPrimary,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adminPrimaryBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },
  filterChipsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  adminRowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  adminItemTitle: {
    ...TYPOGRAPHY.h3,
  },
  adminItemSub: {
    ...TYPOGRAPHY.bodySm,
    marginTop: 2,
  },
  badgePairRow: {
    flexDirection: 'row',
    gap: 6,
  },
  statusPill: {
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: RADIUS.pill,
  },
  statusPillText: {
    ...TYPOGRAPHY.badge,
    fontSize: 10,
  },
  adminCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  captionText: {
    ...TYPOGRAPHY.caption,
  },
  bodySmText: {
    ...TYPOGRAPHY.bodySm,
  },
  statusToggleBtn: {
    minHeight: 28,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusToggleText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
  },
  adminProductCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  adminProductInfo: {
    flex: 1,
    marginRight: 12,
  },
  adminEditBtn: {
    backgroundColor: COLORS.textPrimary,
    minHeight: 34,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adminEditBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
  disputeAdminCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: '#F8B4B4',
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  disputeInfoBox: {
    marginTop: 10,
    padding: 12,
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
  },
  adminActionPair: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  refundActionBtn: {
    flex: 1,
    backgroundColor: COLORS.dangerText,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  releaseActionBtn: {
    flex: 1,
    backgroundColor: COLORS.successText,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnLabel: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },

  // Shared Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(41, 37, 36, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    width: '100%',
    maxWidth: 480,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.modal,
  },
  modalContainer: {
    backgroundColor: COLORS.surface,
    width: '100%',
    maxWidth: 500,
    maxHeight: '85%',
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.modal,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 12,
    marginBottom: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
  },
  modalCloseCircle: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  modalBody: {
    flexGrow: 0,
  },
  modalEmptyState: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  modalInput: {
    ...TYPOGRAPHY.input,
    fontSize: 13,
    minHeight: 38,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  textArea: {
    height: 84,
    textAlignVertical: 'top',
  },
  submitCustomBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  submitCustomBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },
  cancelSecondaryBtn: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  cancelSecondaryBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  quoteDetailCard: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 14,
    marginTop: 10,
  },
  deliveryTimeText: {
    ...TYPOGRAPHY.bodySm,
    marginTop: 4,
  },
  quoteNoteText: {
    ...TYPOGRAPHY.bodySm,
    fontStyle: 'italic',
    marginVertical: 6,
  },
  acceptQuoteBtn: {
    backgroundColor: COLORS.successText,
    borderRadius: RADIUS.md,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  acceptQuoteBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },

  // Mediation Modal
  orderSummaryBox: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  summaryLabel: {
    ...TYPOGRAPHY.caption,
    marginTop: 6,
  },
  summaryValue: {
    ...TYPOGRAPHY.body,
    fontFamily: FONTS.bodySemiBold,
  },
  disputeReasonContainer: {
    backgroundColor: COLORS.dangerBg,
    padding: 12,
    borderRadius: RADIUS.md,
    marginTop: 10,
  },
  disputeReasonLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  disputeReasonText: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.textPrimary,
    marginTop: 2,
    fontStyle: 'italic',
  },
  inputHeading: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
    marginBottom: 8,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  actionChoiceBtn: {
    flex: 1,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  actionChoiceBtnRefundActive: {
    borderColor: COLORS.dangerText,
    backgroundColor: COLORS.dangerBg,
  },
  actionChoiceBtnReleaseActive: {
    borderColor: COLORS.successText,
    backgroundColor: COLORS.successBg,
  },
  actionChoiceText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  actionChoiceTextActive: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.textPrimary,
  },
  notesInput: {
    ...TYPOGRAPHY.input,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    minHeight: 86,
    textAlignVertical: 'top',
    backgroundColor: COLORS.background,
    marginBottom: 18,
  },
  submitResolutionBtn: {
    backgroundColor: COLORS.secondary,
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitResolutionText: {
    ...TYPOGRAPHY.button,
    color: COLORS.textOnPrimary,
  },

  // Currency Edit Input
  currencyInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  currencyPrefix: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    color: COLORS.textMuted,
    marginRight: 6,
  },
  currencyField: {
    ...TYPOGRAPHY.input,
    fontFamily: FONTS.bodySemiBold,
    flex: 1,
    paddingVertical: 11,
  },

  // Chat Modal
  chatBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(41, 37, 36, 0.42)',
    justifyContent: 'flex-end',
  },
  chatSheet: {
    height: '80%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    ...SHADOWS.modal,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chatList: {
    flex: 1,
    marginBottom: 12,
  },
  chatBubble: {
    padding: 12,
    borderRadius: RADIUS.lg,
    marginBottom: 8,
    maxWidth: '80%',
  },
  chatBubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: '#FDE2CE',
  },
  chatBubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chatSenderLabel: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    marginBottom: 3,
  },
  chatImage: {
    width: 150,
    height: 150,
    borderRadius: RADIUS.md,
    marginBottom: 8,
  },
  chatText: {
    ...TYPOGRAPHY.body,
  },
  chatPreviewWrap: {
    marginBottom: 10,
    alignSelf: 'flex-start',
    position: 'relative',
  },
  chatPreviewThumb: {
    width: 80,
    height: 80,
    borderRadius: RADIUS.md,
  },
  chatRemoveThumbBtn: {
    position: 'absolute',
    backgroundColor: COLORS.dangerText,
    width: 22,
    height: 22,
    borderRadius: RADIUS.pill,
    right: -6,
    top: -6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatRemoveThumbText: {
    color: COLORS.textOnPrimary,
    fontSize: 11,
    fontFamily: FONTS.bodyBold,
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chatAttachBtn: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chatInput: {
    ...TYPOGRAPHY.input,
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chatSendBtn: {
    backgroundColor: COLORS.primary,
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatSendBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },
});