import * as ImagePicker from 'expo-image-picker';
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Image,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from 'react-native';
import {
  COLORS,
  FONTS,
  TYPOGRAPHY,
  RADIUS,
  SPACING,
  SHADOWS,
} from '../constants/brandTheme';

export const CRAFT_CATEGORIES = [
  'Woodwork',
  'Pottery',
  'Textiles',
  'Metalcraft',
  'Jewelry',
  'Handicrafts',
] as const;

export interface GalleryItem {
  id: string;
  imageUrl: string;
  caption: string;
}

export interface ArtisanProfileData {
  profile: {
    id: string;
    sellerId: string;
    studioName: string;
    city: string;
    pincode: string;
    latitude: number | null;
    longitude: number | null;
    craftCategories: string[];
    yearsExperience: number;
    bio: string;
    qualityStandards: string;
    bannerImageUrl: string | null;
    gallery: GalleryItem[];
  };
  metrics: {
    deliveredOrdersCount: number;
    totalOrdersCount: number;
    averageRating: number;
    reviewCount: number;
    positiveReviews?: number;
    activeListingsCount: number;
  };
  reviews: Array<{
    id: string;
    orderId: string;
    rating: number;
    comment?: string | null;
    createdAt: string;
  }>;
  listings: Array<{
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
  }>;
}

export interface GpsResult {
  latitude?: number;
  longitude?: number;
  error?: string;
}

/**
 * Captures current GPS coordinates via browser/device Geolocation API.
 * Gracefully returns an error string so the UI falls back to 6-digit Pincode matching.
 */
export function captureCurrentGPS(): Promise<GpsResult> {
  return new Promise((resolve) => {
    const geo = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo || typeof geo.getCurrentPosition !== 'function') {
      resolve({
        error: 'GPS is not supported in this browser/device. Your 6-digit pincode will be used instead.',
      });
      return;
    }

    geo.getCurrentPosition(
      (position) => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(5)),
          longitude: Number(position.coords.longitude.toFixed(5)),
        });
      },
      (err) => {
        const msg =
          err?.code === 1
            ? 'Location permission denied — falling back to 6-digit pincode matching.'
            : 'Could not lock GPS signal — falling back to 6-digit pincode matching.';
        resolve({ error: msg });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

export async function uploadImageToBackend(localUri: string): Promise<string | null> {
  try {
    const formData = new FormData();
    if (Platform.OS === 'web') {
      const response = await fetch(localUri);
      const blob = await response.blob();
      formData.append('image', blob, `craft-${Date.now()}.jpg`);
    } else {
      const filename = localUri.split('/').pop() || `craft-${Date.now()}.jpg`;
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';
      formData.append('image', {
        uri: localUri,
        name: filename,
        type,
      } as any);
    }

    const res = await fetch('http://localhost:5000/api/upload', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.imageUrl || null;
  } catch (err) {
    console.error('Image upload failed:', err);
    return null;
  }
}

/* =========================================================
1. SELLER STUDIO PROFILE MANAGER (EDITABLE IN SELLER PORTAL)
   ========================================================= */
interface SellerProfileEditorProps {
  sellerId?: string;
  onProfileSaved?: (studioName: string) => void;
}

export function SellerProfileEditor({
  sellerId = 'seller_artisan_01',
  onProfileSaved,
}: SellerProfileEditorProps) {
  const [data, setData] = useState<ArtisanProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingWork, setUploadingWork] = useState(false);
  const [capturingGps, setCapturingGps] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);

  // Editable form fields
  const [studioName, setStudioName] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('613001');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [craftCategories, setCraftCategories] = useState<string[]>(['Woodwork']);
  const [yearsExperience, setYearsExperience] = useState('5');
  const [bio, setBio] = useState('');
  const [qualityStandards, setQualityStandards] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState<string | null>(null);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [newWorkCaption, setNewWorkCaption] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setSaveNotice(null);
      setGpsStatusMsg(null);
      const res = await fetch(`http://localhost:5000/api/artisans/${sellerId}/profile`);
      if (res.ok) {
        const payload: ArtisanProfileData = await res.json();
        setData(payload);
        setStudioName(payload.profile.studioName || '');
        setCity(payload.profile.city || '');
        setPincode(payload.profile.pincode || '613001');
        setLatitude(payload.profile.latitude ?? null);
        setLongitude(payload.profile.longitude ?? null);
        setCraftCategories(
          Array.isArray(payload.profile.craftCategories) && payload.profile.craftCategories.length > 0
            ? payload.profile.craftCategories
            : ['Handicrafts']
        );
        setYearsExperience(String(payload.profile.yearsExperience ?? 0));
        setBio(payload.profile.bio || '');
        setQualityStandards(payload.profile.qualityStandards || '');
        setBannerImageUrl(payload.profile.bannerImageUrl || null);
        setGallery(payload.profile.gallery || []);
      }
    } catch (err) {
      console.error('Failed to load studio profile:', err);
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const toggleCraftCategory = (category: string) => {
    setCraftCategories((prev) => {
      if (prev.includes(category)) {
        if (prev.length === 1) return prev; // Keep at least 1 active category
        return prev.filter((c) => c !== category);
      }
      return [...prev, category];
    });
  };

  const handleCaptureStudioGps = async () => {
    setCapturingGps(true);
    setGpsStatusMsg(null);
    const result = await captureCurrentGPS();
    setCapturingGps(false);

    if (typeof result.latitude === 'number' && typeof result.longitude === 'number') {
      setLatitude(result.latitude);
      setLongitude(result.longitude);
      setGpsStatusMsg(
        `✓ Studio GPS locked (${result.latitude.toFixed(4)}, ${result.longitude.toFixed(4)}) — tap Save Studio Profile to apply.`
      );
    } else {
      setGpsStatusMsg(result.error || 'Could not capture GPS. Pincode fallback will be used.');
    }
  };

  const handlePickBanner = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 7],
      quality: 0.75,
    });
    if (result.canceled) return;

    setUploadingBanner(true);
    const uploadedUrl = await uploadImageToBackend(result.assets[0].uri);
    setUploadingBanner(false);

    if (uploadedUrl) {
      setBannerImageUrl(uploadedUrl);
    } else {
      alert('Could not upload banner image. Please ensure your backend server is running.');
    }
  };

  const handleAddQualityWorkPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
    });
    if (result.canceled) return;

    setUploadingWork(true);
    const uploadedUrl = await uploadImageToBackend(result.assets[0].uri);
    setUploadingWork(false);

    if (uploadedUrl) {
      const nextItem: GalleryItem = {
        id: `work-${Date.now()}`,
        imageUrl: uploadedUrl,
        caption: newWorkCaption.trim() || 'Handcrafted studio showcase piece',
      };
      setGallery((prev) => [nextItem, ...prev]);
      setNewWorkCaption('');
    } else {
      alert('Could not upload showcase photo.');
    }
  };

  const handleRemoveGalleryItem = (id: string) => {
    setGallery((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveProfile = async () => {
    if (!studioName.trim()) {
      setSaveNotice('Studio name is required.');
      return;
    }
    if (craftCategories.length === 0) {
      setSaveNotice('Select at least one craft category you sell.');
      return;
    }

    try {
      setSaving(true);
      setSaveNotice(null);
      const res = await fetch(`http://localhost:5000/api/artisans/${sellerId}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studioName: studioName.trim(),
          city: city.trim(),
          pincode: pincode.replace(/\D/g, '').slice(0, 6),
          latitude,
          longitude,
          craftCategories,
          yearsExperience: Number(yearsExperience) || 0,
          bio: bio.trim(),
          qualityStandards: qualityStandards.trim(),
          bannerImageUrl,
          gallery,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setData(updated);
        setLatitude(updated.profile.latitude ?? null);
        setLongitude(updated.profile.longitude ?? null);
        if (onProfileSaved) onProfileSaved(updated.profile.studioName);
        setSaveNotice('✓ Studio profile, craft categories & location saved!');
      } else {
        setSaveNotice('Could not save profile. Please try again.');
      }
    } catch (err) {
      setSaveNotice('Network error saving studio profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="small" color={COLORS.secondary} />
        <Text style={styles.captionText}>Loading studio profile...</Text>
      </View>
    );
  }

  const metrics = data?.metrics || {
    deliveredOrdersCount: 0,
    totalOrdersCount: 0,
    averageRating: 0,
    reviewCount: 0,
    positiveReviews: 0,
    activeListingsCount: 0,
  };

  return (
    <View>
      {/* Page Background / Cover Banner Preview */}
      <View style={styles.bannerCard}>
        {bannerImageUrl ? (
          <Image source={{ uri: bannerImageUrl }} style={styles.bannerImage} />
        ) : (
          <View style={styles.bannerPlaceholder}>
            <Text style={styles.bannerPlaceholderTitle}>{studioName || 'Your Artisan Studio'}</Text>
            <Text style={styles.bannerPlaceholderSub}>
              Upload a workshop or craft background banner to welcome buyers
            </Text>
          </View>
        )}

        <View style={styles.bannerActionsBar}>
          <TouchableOpacity
            style={styles.bannerUploadBtn}
            onPress={handlePickBanner}
            disabled={uploadingBanner}
          >
            <Text style={styles.bannerUploadBtnText}>
              {uploadingBanner
                ? 'Uploading...'
                : bannerImageUrl
                ? 'Change Cover Image'
                : '+ Upload Background Image'}
            </Text>
          </TouchableOpacity>

          {bannerImageUrl && (
            <TouchableOpacity
              style={styles.bannerRemoveBtn}
              onPress={() => setBannerImageUrl(null)}
            >
              <Text style={styles.bannerRemoveBtnText}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Live Verified Trust Metrics (Read-Only from Database) */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>DELIVERED</Text>
          <Text style={[styles.metricValue, { color: COLORS.successText }]}>
            {metrics.deliveredOrdersCount}
          </Text>
          <Text style={styles.metricSub}>Orders till date</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>QUALITY RATING</Text>
          <Text style={[styles.metricValue, { color: COLORS.accent }]}>
            {metrics.reviewCount > 0 ? `${metrics.averageRating}★` : 'New'}
          </Text>
          <Text style={styles.metricSub}>
            {metrics.positiveReviews ?? 0} positive (4★–5★)
          </Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>CATALOG</Text>
          <Text style={[styles.metricValue, { color: COLORS.secondary }]}>
            {metrics.activeListingsCount}
          </Text>
          <Text style={styles.metricSub}>Active crafts</Text>
        </View>
      </View>

      {/* Craft Categories & Broadcast Location Card */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Craft Specialties & Broadcast Location</Text>
        <Text style={styles.sectionSub}>
          Custom requests are routed in Adaptive Waves based on matching craft category, proximity,
          and positive 4★–5★ reviews.
        </Text>

        <Text style={styles.inputLabel}>Craft Categories You Sell *</Text>
        <View style={styles.categoryWrap}>
          {CRAFT_CATEGORIES.map((cat) => {
            const active = craftCategories.includes(cat);
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryChip, active && styles.categoryChipActive]}
                onPress={() => toggleCraftCategory(cat)}
              >
                <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                  {active ? `✓ ${cat}` : cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.twoColRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>Studio Pincode (Fallback) *</Text>
            <TextInput
              style={styles.input}
              value={pincode}
              onChangeText={(v) => setPincode(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="numeric"
              maxLength={6}
              placeholder="e.g. 605001"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={{ flex: 1.4, justifyContent: 'flex-end', marginBottom: 12 }}>
            <TouchableOpacity
              style={styles.gpsBtn}
              onPress={handleCaptureStudioGps}
              disabled={capturingGps}
            >
              <Text style={styles.gpsBtnText}>
                {capturingGps ? 'Locating...' : '📍 Capture Studio GPS'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {latitude !== null && longitude !== null ? (
          <View style={styles.gpsPillRow}>
            <Text style={styles.gpsActiveText}>
              ✓ GPS Active: {latitude.toFixed(4)}, {longitude.toFixed(4)}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setLatitude(null);
                setLongitude(null);
                setGpsStatusMsg('GPS cleared — Pincode proximity will be used.');
              }}
            >
              <Text style={styles.gpsClearText}>Use Pincode Only</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={[styles.captionText, { marginBottom: 6 }]}>
            Using 6-digit Pincode proximity fallback until GPS is captured.
          </Text>
        )}

        {gpsStatusMsg ? (
          <Text
            style={[
              styles.captionText,
              {
                color: gpsStatusMsg.startsWith('✓') ? COLORS.successText : COLORS.secondary,
                fontFamily: FONTS.bodySemiBold,
                marginTop: 4,
              },
            ]}
          >
            {gpsStatusMsg}
          </Text>
        ) : null}
      </View>

      {/* Studio Identity & Craft Quality Form */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Studio Story & Craftsmanship</Text>
        <Text style={styles.sectionSub}>
          This information is shown whenever buyers tap your studio name on a listing or quote.
        </Text>

        <Text style={styles.inputLabel}>Studio / Artisan Name *</Text>
        <TextInput
          style={styles.input}
          value={studioName}
          onChangeText={setStudioName}
          placeholder="e.g. Jaipur Heritage Studio"
          placeholderTextColor={COLORS.textMuted}
        />

        <View style={styles.twoColRow}>
          <View style={{ flex: 2 }}>
            <Text style={styles.inputLabel}>Craft City / Origin</Text>
            <TextInput
              style={styles.input}
              value={city}
              onChangeText={setCity}
              placeholder="e.g. Jaipur, Rajasthan"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>Years of Craft</Text>
            <TextInput
              style={styles.input}
              value={yearsExperience}
              onChangeText={(v) => setYearsExperience(v.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              placeholder="12"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        </View>

        <Text style={styles.inputLabel}>About Your Workshop & Heritage</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          multiline
          value={bio}
          onChangeText={setBio}
          placeholder="Tell buyers about your craft lineage, tools, and workshop process..."
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.inputLabel}>Quality of Work & Material Standards</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          multiline
          value={qualityStandards}
          onChangeText={setQualityStandards}
          placeholder="e.g. Seasoned Sheesham wood • Hand-rubbed natural oils • 3-point quality check before dispatch"
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      {/* Quality-of-Work Portfolio Gallery */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Quality of Work Showcase ({gallery.length})</Text>
        <Text style={styles.sectionSub}>
          Upload close-up photos of finishes, carvings, weave detail, or packaging to build buyer confidence.
        </Text>

        <Text style={styles.inputLabel}>Caption for Next Photo (Optional)</Text>
        <TextInput
          style={styles.input}
          value={newWorkCaption}
          onChangeText={setNewWorkCaption}
          placeholder="e.g. Hand-chiselled lotus detail before natural wax polish"
          placeholderTextColor={COLORS.textMuted}
        />

        <TouchableOpacity
          style={styles.secondaryOutlineBtn}
          onPress={handleAddQualityWorkPhoto}
          disabled={uploadingWork}
        >
          <Text style={styles.secondaryOutlineBtnText}>
            {uploadingWork ? 'Uploading Photo...' : '+ Add Quality-of-Work Photo'}
          </Text>
        </TouchableOpacity>

        {gallery.length > 0 && (
          <View style={styles.galleryGrid}>
            {gallery.map((item) => (
              <View key={item.id} style={styles.galleryCard}>
                <Image source={{ uri: item.imageUrl }} style={styles.galleryImage} />
                <Text style={styles.galleryCaption} numberOfLines={2}>
                  {item.caption}
                </Text>
                <TouchableOpacity
                  style={styles.galleryDeleteBtn}
                  onPress={() => handleRemoveGalleryItem(item.id)}
                >
                  <Text style={styles.galleryDeleteText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

      {saveNotice && (
        <View
          style={{
            backgroundColor: saveNotice.startsWith('✓') ? COLORS.successBg : COLORS.dangerBg,
            borderRadius: RADIUS.md,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              color: saveNotice.startsWith('✓') ? COLORS.successText : COLORS.dangerText,
              fontFamily: FONTS.bodySemiBold,
              fontSize: 13,
            }}
          >
            {saveNotice}
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.saveProfileBtn, saving && { opacity: 0.7 }]}
        onPress={handleSaveProfile}
        disabled={saving}
      >
        <Text style={styles.saveProfileBtnText}>
          {saving ? 'Saving Studio Profile...' : 'Save Studio Profile'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

/* =========================================================
2. BUYER-FACING PUBLIC ARTISAN PROFILE MODAL
   ========================================================= */
interface ArtisanPublicProfileModalProps {
  visible: boolean;
  sellerId: string | null;
  fallbackSellerName?: string;
  onClose: () => void;
  onSelectProduct?: (product: any) => void;
  onRequestCustom?: (studioName: string) => void;
}

export function ArtisanPublicProfileModal({
  visible,
  sellerId,
  fallbackSellerName,
  onClose,
  onSelectProduct,
  onRequestCustom,
}: ArtisanPublicProfileModalProps) {
  const [data, setData] = useState<ArtisanProfileData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !sellerId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`http://localhost:5000/api/artisans/${sellerId}/profile`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!cancelled && payload) setData(payload);
      })
      .catch((err) => console.error('Failed to load public artisan profile:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, sellerId]);

  if (!visible) return null;

  const studioName = data?.profile.studioName || fallbackSellerName || 'Artisan Studio';
  const metrics = data?.metrics;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalTopBar}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              Artisan Studio Profile
            </Text>
            <TouchableOpacity style={styles.closeCircle} onPress={onClose}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          {loading || !data ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.captionText}>Loading studio details...</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Studio Background Banner */}
              <View style={styles.publicBannerWrap}>
                {data.profile.bannerImageUrl ? (
                  <Image
                    source={{ uri: data.profile.bannerImageUrl }}
                    style={styles.publicBannerImage}
                  />
                ) : (
                  <View style={styles.publicBannerFallback}>
                    <Text style={styles.publicBannerFallbackText}>{studioName}</Text>
                  </View>
                )}
              </View>

              <Text style={styles.publicStudioName}>{studioName}</Text>
              <Text style={styles.publicStudioMeta}>
                📍 {data.profile.city || 'India'}
                {data.profile.pincode ? ` (${data.profile.pincode})` : ''} •{' '}
                {data.profile.yearsExperience} yrs craft heritage
              </Text>

              {/* Craft Categories Badges */}
              {Array.isArray(data.profile.craftCategories) && data.profile.craftCategories.length > 0 && (
                <View style={[styles.categoryWrap, { marginBottom: 14 }]}>
                  {data.profile.craftCategories.map((cat) => (
                    <View key={cat} style={styles.publicCategoryBadge}>
                      <Text style={styles.publicCategoryBadgeText}>{cat}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Verified Database Metrics */}
              <View style={styles.metricsRow}>
                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>DELIVERED</Text>
                  <Text style={[styles.metricValue, { color: COLORS.successText }]}>
                    {metrics?.deliveredOrdersCount ?? 0}
                  </Text>
                  <Text style={styles.metricSub}>Verified orders</Text>
                </View>

                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>RATING</Text>
                  <Text style={[styles.metricValue, { color: COLORS.accent }]}>
                    {metrics && metrics.reviewCount > 0 ? `${metrics.averageRating}★` : 'New'}
                  </Text>
                  <Text style={styles.metricSub}>
                    {metrics?.positiveReviews ?? 0} positive ({metrics?.reviewCount ?? 0} total)
                  </Text>
                </View>

                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>CRAFTS</Text>
                  <Text style={[styles.metricValue, { color: COLORS.primary }]}>
                    {metrics?.activeListingsCount ?? 0}
                  </Text>
                  <Text style={styles.metricSub}>In catalog</Text>
                </View>
              </View>

              {data.profile.bio ? (
                <View style={styles.publicBlock}>
                  <Text style={styles.publicBlockTitle}>About the Studio</Text>
                  <Text style={styles.bodyText}>{data.profile.bio}</Text>
                </View>
              ) : null}

              {data.profile.qualityStandards ? (
                <View style={styles.qualityBlock}>
                  <Text style={styles.qualityBlockTitle}>✓ Quality of Work & Material Standards</Text>
                  <Text style={styles.qualityBlockText}>{data.profile.qualityStandards}</Text>
                </View>
              ) : null}

              {/* Quality-of-Work Gallery */}
              {data.profile.gallery.length > 0 && (
                <View style={styles.publicBlock}>
                  <Text style={styles.publicBlockTitle}>Craftsmanship Showcase</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {data.profile.gallery.map((g) => (
                      <View key={g.id} style={styles.publicGalleryTile}>
                        <Image source={{ uri: g.imageUrl }} style={styles.publicGalleryImg} />
                        <Text style={styles.galleryCaption} numberOfLines={2}>
                          {g.caption}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Verified Buyer Reviews */}
              {data.reviews.length > 0 && (
                <View style={styles.publicBlock}>
                  <Text style={styles.publicBlockTitle}>
                    Verified Buyer Reviews ({data.reviews.length})
                  </Text>
                  {data.reviews.slice(0, 4).map((rev) => (
                    <View key={rev.id} style={styles.reviewItemCard}>
                      <View style={styles.reviewItemTop}>
                        <Text style={styles.reviewStars}>
                          {'★'.repeat(Math.min(5, Math.max(1, rev.rating)))} ({rev.rating}/5)
                        </Text>
                        <Text style={styles.captionText}>
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </Text>
                      </View>
                      {rev.comment ? (
                        <Text style={styles.bodySmText}>"{rev.comment}"</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              )}

              {/* Studio Catalog Listings */}
              {data.listings.length > 0 && (
                <View style={styles.publicBlock}>
                  <Text style={styles.publicBlockTitle}>Crafts by This Studio</Text>
                  {data.listings.slice(0, 4).map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.miniListingRow}
                      onPress={() => {
                        onClose();
                        if (onSelectProduct) onSelectProduct(item);
                      }}
                    >
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={styles.miniListingName}>{item.name}</Text>
                        <Text style={styles.captionText}>
                          {item.category} • {item.occasion || 'Cultural'}
                        </Text>
                      </View>
                      <Text style={styles.miniListingPrice}>{item.price}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {onRequestCustom && (
                <TouchableOpacity
                  style={styles.publicCustomBtn}
                  onPress={() => {
                    onClose();
                    onRequestCustom(studioName);
                  }}
                >
                  <Text style={styles.saveProfileBtnText}>
                    + Request Custom Piece from {studioName}
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  bannerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  bannerImage: {
    width: '100%',
    height: 170,
    resizeMode: 'cover',
  },
  bannerPlaceholder: {
    height: 150,
    backgroundColor: COLORS.secondarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  bannerPlaceholderTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.secondary,
  },
  bannerPlaceholderSub: {
    ...TYPOGRAPHY.bodySm,
    textAlign: 'center',
    marginTop: 4,
  },
  bannerActionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.surfaceWarm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bannerUploadBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  bannerUploadBtnText: {
    ...TYPOGRAPHY.button,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },
  bannerRemoveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerBg,
  },
  bannerRemoveBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SPACING.md,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  metricLabel: {
    ...TYPOGRAPHY.badge,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  metricValue: {
    fontFamily: FONTS.bodyBold,
    fontSize: 22,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  metricSub: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h2,
  },
  sectionSub: {
    ...TYPOGRAPHY.bodySm,
    marginTop: 2,
    marginBottom: 14,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  categoryChipActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondarySoft,
  },
  categoryChipText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  categoryChipTextActive: {
    color: COLORS.secondary,
  },
  publicCategoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  publicCategoryBadgeText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.primary,
  },
  gpsBtn: {
    backgroundColor: COLORS.secondarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  gpsBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.secondary,
  },
  gpsPillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.successBg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 4,
  },
  gpsActiveText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.successText,
  },
  gpsClearText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
    textDecorationLine: 'underline',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  input: {
    ...TYPOGRAPHY.input,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  textArea: {
    height: 84,
    textAlignVertical: 'top',
  },
  secondaryOutlineBtn: {
    borderWidth: 1.5,
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondarySoft,
    borderRadius: RADIUS.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryOutlineBtnText: {
    ...TYPOGRAPHY.button,
    color: COLORS.secondary,
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  galleryCard: {
    width: '48%',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    paddingBottom: 8,
  },
  galleryImage: {
    width: '100%',
    height: 110,
    resizeMode: 'cover',
  },
  galleryCaption: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    paddingHorizontal: 8,
    paddingTop: 6,
  },
  galleryDeleteBtn: {
    alignSelf: 'flex-start',
    marginLeft: 8,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerBg,
  },
  galleryDeleteText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.dangerText,
  },
  saveProfileBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  saveProfileBtnText: {
    ...TYPOGRAPHY.button,
    color: COLORS.textOnPrimary,
  },
  captionText: {
    ...TYPOGRAPHY.caption,
  },
  bodyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  bodySmText: {
    ...TYPOGRAPHY.bodySm,
  },

  // Public Buyer Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(41, 37, 36, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    width: '100%',
    maxWidth: 520,
    maxHeight: '88%',
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.modal,
  },
  modalTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 12,
    marginBottom: 14,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
  },
  closeCircle: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  publicBannerWrap: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  publicBannerImage: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  publicBannerFallback: {
    height: 120,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  publicBannerFallbackText: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    textAlign: 'center',
  },
  publicStudioName: {
    ...TYPOGRAPHY.h1,
    fontSize: 22,
  },
  publicStudioMeta: {
    ...TYPOGRAPHY.bodySm,
    marginTop: 2,
    marginBottom: 10,
  },
  publicBlock: {
    marginBottom: 16,
  },
  publicBlockTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: 8,
  },
  qualityBlock: {
    backgroundColor: COLORS.successBg,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 16,
  },
  qualityBlockTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.successText,
    marginBottom: 4,
  },
  qualityBlockText: {
    ...TYPOGRAPHY.bodySm,
    color: COLORS.successText,
  },
  publicGalleryTile: {
    width: 160,
    marginRight: 10,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    paddingBottom: 8,
  },
  publicGalleryImg: {
    width: '100%',
    height: 110,
    resizeMode: 'cover',
  },
  reviewItemCard: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reviewStars: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.accent,
  },
  miniListingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  miniListingName: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
  },
  miniListingPrice: {
    ...TYPOGRAPHY.price,
    color: COLORS.primary,
  },
  publicCustomBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
});