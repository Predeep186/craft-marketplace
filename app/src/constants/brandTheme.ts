export const BRAND = {
  name: 'Craft Marketplace', // Replace with your final brand name anytime
  tagline: 'Handcrafted with heart, protected by escrow',
  currencySymbol: '₹',
};

export const COLORS = {
  // Primary: Modern Heritage Terracotta (Buyer & Brand)
  primary: '#B84A27',        // Burnt Terracotta
  primaryDark: '#92381B',    // Kiln Clay
  primarySoft: '#FBF0EB',    // Warm Blush Clay
  accent: '#C48B28',         // Antique Brass
  accentSoft: '#FDF7E7',     // Soft Marigold Tint

  // Secondary: Deep Botanical Forest (Artisan Studio & Trust)
  secondary: '#1B4D3E',      // Botanical Forest
  secondarySoft: '#EAF3EF',  // Soft Sage Wash

  // Elevated Craft Surfaces
  background: '#FAF7F2',     // Warm Alabaster
  surface: '#FFFFFF',        // Pure Gallery White
  surfaceWarm: '#F3EDE3',    // Artisan Linen
  border: '#E6DDD0',         // Fine Sand Hairline

  // Crisp Warm Inks
  textPrimary: '#1C1917',    // Espresso Charcoal
  textSecondary: '#57534E',  // Warm Stone
  textMuted: '#8A8178',      // Muted Clay
  textOnPrimary: '#FFFFFF',

  // Semantic & Escrow Statuses
  successText: '#16654E',    // Heritage Emerald
  successBg: '#E7F5EF',
  warningText: '#9A5B13',    // Burnished Amber
  warningBg: '#FEF3DC',
  infoText: '#1B4D3E',       // Botanical Forest
  infoBg: '#EAF3EF',
  dangerText: '#B42318',     // Deep Vermilion
  dangerBg: '#FEECEB',
};

export const FONTS = {
  display: 'Lora_700Bold',
  headingBold: 'Lora_700Bold',
  headingSemiBold: 'Lora_600SemiBold',
  body: 'PlusJakartaSans_400Regular',
  bodyRegular: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
};

export const TYPOGRAPHY = {
  display: {
    fontFamily: FONTS.headingBold,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.35,
    color: COLORS.textPrimary,
  },
  h1: {
    fontFamily: FONTS.headingBold,
    fontSize: 22,
    lineHeight: 29,
    letterSpacing: -0.25,
    color: COLORS.textPrimary,
  },
  h2: {
    fontFamily: FONTS.headingSemiBold,
    fontSize: 18,
    lineHeight: 25,
    letterSpacing: -0.15,
    color: COLORS.textPrimary,
  },
  h3: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  price: {
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.1,
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  input: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  body: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textPrimary,
  },
  bodySm: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  button: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.15,
  },
  caption: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.1,
    color: COLORS.textMuted,
  },
  badge: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
};

export const RADIUS = {
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  pill: 999,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 18,
  xl: 24,
};

export const SHADOWS = {
  card: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  modal: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 10,
  },
};
