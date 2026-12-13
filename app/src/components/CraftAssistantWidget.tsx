import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { BRAND, COLORS, FONTS, RADIUS, SHADOWS } from '../constants/brandTheme';

interface QuickReply {
  label: string;
  action: string;
  payload?: Record<string, any>;
}

interface AssistantProduct {
  id: string;
  name: string;
  price: string;
  category: string;
  sellerId: string;
  seller: string;
  occasion?: string;
  deal?: string | null;
  imageUrl?: string | null;
  availableQuantity?: number;
  stockStatus?: string;
}

interface AssistantStudio {
  sellerId: string;
  studioName: string;
  city: string;
  pincode: string;
  yearsExperience: number;
  craftCategories: string[];
  productCount: number;
  isLocalMatch?: boolean;
}

interface AssistantMetric {
  label: string;
  value: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
}

interface AssistantHandoff {
  label: string;
  type: 'FILTER_CATALOG' | 'OPEN_CUSTOM_REQUEST' | 'OPEN_BUYER_ORDERS' | 'OPEN_ADMIN_TAB';
  payload?: Record<string, any>;
  style?: 'primary' | 'secondary';
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  quickReplies?: QuickReply[];
  products?: AssistantProduct[];
  studios?: AssistantStudio[];
  metrics?: AssistantMetric[];
  handoffs?: AssistantHandoff[];
}

export interface CraftAssistantWidgetProps {
  activeRole: 'buyer' | 'seller' | 'admin';
  buyerId?: string;
  onOpenProduct: (product: AssistantProduct) => void;
  onOpenStudio: (sellerId: string, studioName: string) => void;
  onFilterCatalog: (opts: { category?: string; search?: string; occasion?: string | null }) => void;
  onOpenCustomRequest: (prefill: {
    category?: string;
    budget?: string;
    pincode?: string;
    requirement?: string;
  }) => void;
  onOpenBuyerOrders: () => void;
  onOpenAdminSection: (section: 'users' | 'products' | 'disputes' | 'coupons') => void;
}

function getAssistantApiUrls(): string[] {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    const alt = host === 'localhost' ? '127.0.0.1' : 'localhost';
    return [
      `http://${host}:5000/api/assistant/query`,
      `http://${alt}:5000/api/assistant/query`,
    ];
  }
  return [
    'http://localhost:5000/api/assistant/query',
    'http://127.0.0.1:5000/api/assistant/query',
  ];
}

async function postAssistantWithTimeout(body: Record<string, any>, timeoutMs = 8000) {
  const urls = getAssistantApiUrls();
  let lastError = 'Request timed out';

  for (const url of urls) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        ...(controller ? { signal: controller.signal } : {}),
      });
      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        throw new Error(`Non-JSON response (HTTP ${res.status})`);
      }
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      return data;
    } catch (err: any) {
      lastError =
        err?.name === 'AbortError'
          ? `Timed out after ${timeoutMs / 1000}s (${url})`
          : err?.message || String(err);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw new Error(lastError);
}

export default function CraftAssistantWidget({
  activeRole,
  buyerId = 'buyer_test_01',
  onOpenProduct,
  onOpenStudio,
  onFilterCatalog,
  onOpenCustomRequest,
  onOpenBuyerOrders,
  onOpenAdminSection,
}: CraftAssistantWidgetProps) {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 720;

  const [isOpen, setIsOpen] = useState(false);
  const [nudgeVisible, setNudgeVisible] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);

  const [buyerMessages, setBuyerMessages] = useState<ChatMessage[]>([]);
  const [adminMessages, setAdminMessages] = useState<ChatMessage[]>([]);
  const [buyerCtx, setBuyerCtx] = useState<Record<string, any>>({});
  const [adminCtx, setAdminCtx] = useState<Record<string, any>>({});

  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const isBuyer = activeRole === 'buyer';
  const isAdmin = activeRole === 'admin';
  const messages = isBuyer ? buyerMessages : adminMessages;
  const currentCtx = isBuyer ? buyerCtx : adminCtx;

  // Proactive idle engagement nudge for Buyer Experience
  useEffect(() => {
    if (!isBuyer || isOpen || nudgeDismissed) {
      setNudgeVisible(false);
      return;
    }
    const timer = setTimeout(() => {
      setNudgeVisible(true);
    }, 9000);
    return () => clearTimeout(timer);
  }, [isBuyer, isOpen, nudgeDismissed]);

  // Close panel gracefully if switched into Seller Portal
  useEffect(() => {
    if (activeRole === 'seller') {
      setIsOpen(false);
    }
  }, [activeRole]);

  // Auto-load welcome message when opening a role's chat for the first time
  useEffect(() => {
    if (!isOpen) return;
    if (isBuyer && buyerMessages.length === 0) {
      sendAssistantQuery({ action: 'START', silentUser: true });
    } else if (isAdmin && adminMessages.length === 0) {
      sendAssistantQuery({ action: 'START', silentUser: true });
    }
  }, [isOpen, activeRole]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 90);
    return () => clearTimeout(t);
  }, [messages.length, loading, isOpen]);

  // Keep hidden in Seller Portal for now
  if (activeRole === 'seller') {
    return null;
  }

  const appendMessage = (roleKey: 'buyer' | 'admin', msg: ChatMessage) => {
    if (roleKey === 'buyer') {
      setBuyerMessages((prev) => [...prev, msg]);
    } else {
      setAdminMessages((prev) => [...prev, msg]);
    }
  };

  const sendAssistantQuery = async (opts: {
    message?: string;
    action?: string;
    payload?: Record<string, any>;
    userDisplayLabel?: string;
    silentUser?: boolean;
    resetCtx?: boolean;
  }) => {
    const roleKey: 'buyer' | 'admin' = activeRole === 'admin' ? 'admin' : 'buyer';
    if (!opts.silentUser && (opts.userDisplayLabel || opts.message)) {
      appendMessage(roleKey, {
        id: 'u-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        sender: 'user',
        text: opts.userDisplayLabel || opts.message || '',
      });
    }

    setLoading(true);
    try {
      const data = await postAssistantWithTimeout({
        role: roleKey,
        buyerId,
        message: opts.message || '',
        action: opts.action || '',
        payload: opts.payload || {},
        context: opts.resetCtx ? {} : currentCtx,
      });

      if (roleKey === 'buyer') {
        setBuyerCtx(data.context || {});
      } else {
        setAdminCtx(data.context || {});
      }

      appendMessage(roleKey, {
        id: 'b-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        sender: 'bot',
        text: data.reply || 'How can I assist you?',
        quickReplies: data.quickReplies || [],
        products: data.products || [],
        studios: data.studios || [],
        metrics: data.metrics || [],
        handoffs: data.handoffs || [],
      });
    } catch (err: any) {
      console.error('[CraftAssistant] fetch failed:', err);
      appendMessage(roleKey, {
        id: 'err-' + Date.now(),
        sender: 'bot',
        text: `Could not reach the marketplace assistant (${err?.message || 'network error'}). Tap Try Again below.`,
        quickReplies: [{ label: '↻ Try Again', action: 'START' }],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendText = () => {
    const trimmed = inputText.trim();
    if (!trimmed || loading) return;
    setInputText('');
    sendAssistantQuery({ message: trimmed });
  };

  const handleResetChat = () => {
    if (isBuyer) {
      setBuyerMessages([]);
      setBuyerCtx({});
    } else {
      setAdminMessages([]);
      setAdminCtx({});
    }
    setTimeout(() => {
      sendAssistantQuery({ action: 'START', silentUser: true, resetCtx: true });
    }, 30);
  };

  const handleHandoff = (h: AssistantHandoff) => {
    const p = h.payload || {};
    if (h.type === 'FILTER_CATALOG') {
      onFilterCatalog({
        category: p.category || 'All',
        search: p.search || '',
        occasion: p.occasion ?? null,
      });
      setIsOpen(false);
    } else if (h.type === 'OPEN_CUSTOM_REQUEST') {
      onOpenCustomRequest({
        category: p.category,
        budget: p.budget,
        pincode: p.pincode,
        requirement: p.requirement,
      });
      setIsOpen(false);
    } else if (h.type === 'OPEN_BUYER_ORDERS') {
      onOpenBuyerOrders();
      setIsOpen(false);
    } else if (h.type === 'OPEN_ADMIN_TAB' && p.section) {
      onOpenAdminSection(p.section);
      setIsOpen(false);
    }
  };

  const accentBg = isAdmin ? COLORS.textPrimary : COLORS.primary;
  const toneColors = (tone?: string) => {
    if (tone === 'danger') return { bg: COLORS.dangerBg, text: COLORS.dangerText };
    if (tone === 'warning') return { bg: COLORS.warningBg, text: COLORS.warningText };
    if (tone === 'success') return { bg: COLORS.successBg, text: COLORS.successText };
    if (tone === 'primary') return { bg: COLORS.primarySoft, text: COLORS.primary };
    return { bg: COLORS.surfaceWarm, text: COLORS.textPrimary };
  };

  return (
    <View pointerEvents="box-none" style={styles.overlayRoot}>
      {/* Proactive Buyer Engagement Nudge Bubble */}
      {!isOpen && isBuyer && nudgeVisible && (
        <View style={[styles.nudgeBubble, isCompact && { right: 14, bottom: 76 }]}>
          <TouchableOpacity
            style={{ flex: 1, paddingRight: 6 }}
            onPress={() => {
              setNudgeVisible(false);
              setNudgeDismissed(true);
              setIsOpen(true);
            }}
          >
            <Text style={styles.nudgeTitle}>Not sure where to start?</Text>
            <Text style={styles.nudgeSub}>
              Tell me your occasion, budget, or pincode — I will point you to the right craft & studio.
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.nudgeCloseBtn}
            onPress={() => {
              setNudgeVisible(false);
              setNudgeDismissed(true);
            }}
          >
            <Text style={styles.nudgeCloseText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Expanded Chat Panel */}
      {isOpen && (
        <View
          style={[
            styles.chatPanel,
            isCompact
              ? {
                  right: 10,
                  left: 10,
                  bottom: 74,
                  height: Math.min(height * 0.76, 560),
                }
              : {
                  right: 20,
                  bottom: 78,
                  width: 400,
                  height: Math.min(height * 0.78, 590),
                },
          ]}
        >
          {/* Panel Header */}
          <View style={[styles.panelHeader, { backgroundColor: accentBg }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.panelTitle}>
                {isAdmin ? '✦ Admin Ops Insights' : '✦ Craft Discovery Guide'}
              </Text>
              <Text style={styles.panelSubtitle}>
                {isAdmin
                  ? 'Live orders, escrow, category demand & geo gaps'
                  : 'Guided shopping, studio finder & order help'}
              </Text>
            </View>
            <TouchableOpacity style={styles.headerIconBtn} onPress={handleResetChat}>
              <Text style={styles.headerIconText}>↺</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => setIsOpen(false)}>
              <Text style={styles.headerIconText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Messages Stream */}
          <ScrollView
            ref={scrollRef}
            style={styles.messagesScroll}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg, idx) => {
              const isUser = msg.sender === 'user';
              const isLatest = idx === messages.length - 1;
              return (
                <View key={msg.id} style={styles.msgGroup}>
                  <View
                    style={[
                      styles.bubble,
                      isUser
                        ? [styles.userBubble, { backgroundColor: accentBg }]
                        : styles.botBubble,
                    ]}
                  >
                    <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>
                      {msg.text}
                    </Text>

                    {/* Admin / Summary KPI Grid */}
                    {!isUser && msg.metrics && msg.metrics.length > 0 && (
                      <View style={styles.metricsGrid}>
                        {msg.metrics.map((m) => {
                          const tc = toneColors(m.tone);
                          return (
                            <View key={m.label} style={[styles.metricTile, { backgroundColor: tc.bg }]}>
                              <Text style={styles.metricTileLabel}>{m.label}</Text>
                              <Text style={[styles.metricTileVal, { color: tc.text }]} numberOfLines={1}>
                                {m.value}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    )}

                    {/* Recommended Product Cards (Buyer) */}
                    {!isUser && msg.products && msg.products.length > 0 && (
                      <View style={styles.cardsStack}>
                        {msg.products.map((prod) => (
                          <View key={prod.id} style={styles.miniCard}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.miniCardTitle} numberOfLines={1}>
                                {prod.name}
                              </Text>
                              <Text style={styles.miniCardMeta} numberOfLines={1}>
                                {prod.category} • {prod.seller}
                              </Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                <Text style={styles.miniCardPrice}>{prod.price}</Text>
                                {prod.deal && (
                                  <View style={styles.miniDealPill}>
                                    <Text style={styles.miniDealText}>{prod.deal}</Text>
                                  </View>
                                )}
                              </View>
                            </View>
                            <View style={styles.miniCardActions}>
                              <TouchableOpacity
                                style={styles.miniPrimaryBtn}
                                onPress={() => {
                                  onOpenProduct(prod);
                                  setIsOpen(false);
                                }}
                              >
                                <Text style={styles.miniPrimaryBtnText}>View & Buy</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.miniGhostBtn}
                                onPress={() => {
                                  onOpenStudio(prod.sellerId, prod.seller);
                                  setIsOpen(false);
                                }}
                              >
                                <Text style={styles.miniGhostBtnText}>Studio →</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Recommended Studio Cards (Buyer Geo/Category) */}
                    {!isUser && msg.studios && msg.studios.length > 0 && (
                      <View style={styles.cardsStack}>
                        {msg.studios.map((st) => (
                          <View key={st.sellerId} style={styles.miniCard}>
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                                <Text style={styles.miniCardTitle} numberOfLines={1}>
                                  {st.studioName}
                                </Text>
                                {st.isLocalMatch && (
                                  <View style={styles.localMatchPill}>
                                    <Text style={styles.localMatchText}>📍 Local</Text>
                                  </View>
                                )}
                              </View>
                              <Text style={styles.miniCardMeta} numberOfLines={1}>
                                {st.city} ({st.pincode}) • {st.productCount} craft(s)
                              </Text>
                              {st.craftCategories.length > 0 && (
                                <Text style={styles.miniCardSub} numberOfLines={1}>
                                  {st.craftCategories.slice(0, 3).join(' · ')}
                                </Text>
                              )}
                            </View>
                            <TouchableOpacity
                              style={styles.miniStudioBtn}
                              onPress={() => {
                                onOpenStudio(st.sellerId, st.studioName);
                                setIsOpen(false);
                              }}
                            >
                              <Text style={styles.miniStudioBtnText}>View Studio →</Text>
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Direct In-App Handoff Buttons */}
                    {!isUser && msg.handoffs && msg.handoffs.length > 0 && (
                      <View style={styles.handoffRow}>
                        {msg.handoffs.map((h) => (
                          <TouchableOpacity
                            key={h.label}
                            style={[
                              styles.handoffBtn,
                              h.style === 'primary'
                                ? { backgroundColor: accentBg, borderColor: accentBg }
                                : styles.handoffBtnSecondary,
                            ]}
                            onPress={() => handleHandoff(h)}
                          >
                            <Text
                              style={[
                                styles.handoffBtnText,
                                h.style === 'primary' && { color: COLORS.textOnPrimary },
                              ]}
                            >
                              {h.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>

                  {/* Guided Quick-Reply Chips on Latest Bot Message */}
                  {!isUser && isLatest && msg.quickReplies && msg.quickReplies.length > 0 && !loading && (
                    <View style={styles.chipsWrap}>
                      {msg.quickReplies.map((qr) => (
                        <TouchableOpacity
                          key={qr.label}
                          style={styles.quickChip}
                          onPress={() =>
                            sendAssistantQuery({
                              action: qr.action,
                              payload: qr.payload,
                              userDisplayLabel: qr.label,
                            })
                          }
                        >
                          <Text style={styles.quickChipText}>{qr.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}

            {loading && (
              <View style={[styles.bubble, styles.botBubble, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
                <ActivityIndicator size="small" color={accentBg} />
                <Text style={styles.loadingText}>Checking live marketplace data...</Text>
              </View>
            )}
          </ScrollView>

          {/* Input Bar */}
          <View style={styles.inputBar}>
            <TextInput
              style={styles.inputField}
              value={inputText}
              onChangeText={setInputText}
              placeholder={
                isAdmin
                  ? 'Order ID, "category demand", or pincode...'
                  : 'Ask by craft, gift budget, or pincode...'
              }
              placeholderTextColor={COLORS.textMuted}
              returnKeyType="send"
              onSubmitEditing={handleSendText}
            />
            <TouchableOpacity
              style={[styles.sendBtn, { backgroundColor: accentBg, opacity: loading || !inputText.trim() ? 0.55 : 1 }]}
              onPress={handleSendText}
              disabled={loading || !inputText.trim()}
            >
              <Text style={styles.sendBtnText}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Floating Corner Launcher Button */}
      <TouchableOpacity
        style={[
          styles.fabBtn,
          { backgroundColor: accentBg },
          isCompact && { right: 14, bottom: 16 },
        ]}
        activeOpacity={0.9}
        onPress={() => {
          setNudgeVisible(false);
          setNudgeDismissed(true);
          setIsOpen((v) => !v);
        }}
        accessibilityLabel="Open Craft Marketplace Assistant"
      >
        <View style={styles.fabOnlineDot} />
        <Text style={styles.fabLabel}>
          {isOpen ? '✕ Close' : isAdmin ? '✦ Ops Insights' : '✦ Craft Guide'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  fabBtn: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    ...SHADOWS.modal,
  },
  fabOnlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },
  fabLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.textOnPrimary,
    letterSpacing: 0.2,
  },
  nudgeBubble: {
    position: 'absolute',
    right: 20,
    bottom: 76,
    maxWidth: 290,
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 12,
    ...SHADOWS.modal,
  },
  nudgeTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.primary,
    marginBottom: 2,
  },
  nudgeSub: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  nudgeCloseBtn: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nudgeCloseText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  chatPanel: {
    position: 'absolute',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.modal,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  panelTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.textOnPrimary,
  },
  panelSubtitle: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 1,
  },
  headerIconBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.textOnPrimary,
  },
  messagesScroll: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  messagesContent: {
    padding: 12,
    gap: 10,
  },
  msgGroup: {
    gap: 7,
  },
  bubble: {
    maxWidth: '92%',
    borderRadius: RADIUS.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  userBubble: {
    alignSelf: 'flex-end',
  },
  bubbleText: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textPrimary,
  },
  userBubbleText: {
    color: COLORS.textOnPrimary,
    fontFamily: FONTS.bodyMedium,
  },
  loadingText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  metricTile: {
    width: '48%',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  metricTileLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  metricTileVal: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    marginTop: 2,
  },
  cardsStack: {
    gap: 7,
    marginTop: 10,
  },
  miniCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 9,
  },
  miniCardTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  miniCardMeta: {
    fontFamily: FONTS.bodyRegular,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  miniCardSub: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  miniCardPrice: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  miniDealPill: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  miniDealText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    color: COLORS.warningText,
  },
  localMatchPill: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  localMatchText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    color: COLORS.successText,
  },
  miniCardActions: {
    gap: 4,
    alignItems: 'flex-end',
  },
  miniPrimaryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
  },
  miniPrimaryBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    color: COLORS.textOnPrimary,
  },
  miniGhostBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  miniGhostBtnText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10,
    color: COLORS.secondary,
  },
  miniStudioBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  miniStudioBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    color: COLORS.textOnPrimary,
  },
  handoffRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  handoffBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  handoffBtnSecondary: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  handoffBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  quickChipText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  inputField: {
    flex: 1,
    minHeight: 36,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'web' ? 6 : 7,
    fontFamily: FONTS.bodyRegular,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    color: COLORS.textOnPrimary,
  },
});
