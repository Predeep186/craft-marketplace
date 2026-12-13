import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';

import {
  COLORS,
  FONTS,
  TYPOGRAPHY,
  RADIUS,
  SPACING,
  SHADOWS,
} from '@/constants/brandTheme';

export interface AppNotification {
  id: string;
  recipientId: string;
  recipientRole: 'BUYER' | 'SELLER' | 'ADMIN';
  type: 'QUOTE' | 'ORDER' | 'ESCROW' | 'DISPUTE' | 'MODERATION' | 'MESSAGE';
  title: string;
  message: string;
  referenceId?: string | null;
  isRead: boolean;
  createdAt: string;
}

interface NotificationBellProps {
  activeRole: 'buyer' | 'seller' | 'admin';
  onNotificationPress?: (notification: AppNotification) => void;
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  QUOTE: { bg: COLORS.infoBg, text: COLORS.infoText },
  ORDER: { bg: COLORS.successBg, text: COLORS.successText },
  ESCROW: { bg: COLORS.warningBg, text: COLORS.warningText },
  DISPUTE: { bg: COLORS.dangerBg, text: COLORS.dangerText },
  MODERATION: { bg: COLORS.primarySoft, text: COLORS.primaryDark },
  MESSAGE: { bg: COLORS.secondarySoft, text: COLORS.secondary },
};

function formatTimeAgo(isoDate: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export default function NotificationBell({
  activeRole,
  onNotificationPress,
}: NotificationBellProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [visible, setVisible] = useState(false);

  const apiRole = activeRole.toUpperCase();
  const roleLabel =
    activeRole === 'buyer' ? 'Buyer' : activeRole === 'seller' ? 'Artisan' : 'Admin';

  const fetchNotifications = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch(`http://localhost:5000/api/notifications?role=${apiRole}`, { signal });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      // Silent retry on next 8s tick so transient server restarts don't trigger sticky Expo LogBox toasts
      console.log('[NotificationBell] Transient poll retry:', err?.message || err);
    }
  }, [apiRole]);

  useEffect(() => {
    const controller = new AbortController();
    fetchNotifications(controller.signal);
    const interval = setInterval(() => fetchNotifications(controller.signal), 8000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [fetchNotifications]);

  const handleMarkOneRead = async (item: AppNotification) => {
    if (!item.isRead) {
      try {
        await fetch(`http://localhost:5000/api/notifications/${item.id}/read`, {
          method: 'PATCH',
        });
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error('Failed to mark notification read:', err);
      }
    }

    if (onNotificationPress) {
      setVisible(false);
      onNotificationPress(item);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch('http://localhost:5000/api/notifications/read-all', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: apiRole }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  const handleClearAll = async () => {
    try {
      const resp = await fetch(`http://localhost:5000/api/notifications?role=${apiRole}`, {
        method: 'DELETE',
      });
      if (resp.ok) {
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Failed to clear notifications:', err);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={styles.bellButton}
        onPress={() => {
          fetchNotifications();
          setVisible(true);
        }}
        accessibilityLabel="Notifications"
      >
        <Text style={styles.bellIcon}>🔔</Text>
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
          </View>
        )}
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.panel}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.panelTitle}>Notifications</Text>
                <Text style={styles.panelSubtitle}>{roleLabel} Activity Feed</Text>
              </View>
              <View style={styles.headerActions}>
                {unreadCount > 0 && (
                  <TouchableOpacity onPress={handleMarkAllRead} style={styles.markAllBtn}>
                    <Text style={styles.markAllText}>Mark all read</Text>
                  </TouchableOpacity>
                )}
                {notifications.length > 0 && (
                  <TouchableOpacity onPress={handleClearAll} style={styles.markAllBtn}>
                    <Text style={styles.markAllText}>Clear all</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeBtn}>
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.list}>
              {notifications.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>No alerts yet</Text>
                  <Text style={styles.emptyDesc}>
                    Updates for quotes, orders, escrow releases, and disputes will appear here.
                  </Text>
                </View>
              ) : (
                notifications.map((item) => {
                  const tagStyle = TYPE_COLORS[item.type] || TYPE_COLORS.ORDER;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.card, !item.isRead && styles.cardUnread]}
                      onPress={() => handleMarkOneRead(item)}
                    >
                      <View style={styles.cardTopRow}>
                        <View style={[styles.typeBadge, { backgroundColor: tagStyle.bg }]}>
                          <Text style={[styles.typeText, { color: tagStyle.text }]}>
                            {item.type}
                          </Text>
                        </View>
                        <View style={styles.metaRow}>
                          <Text style={styles.timeText}>{formatTimeAgo(item.createdAt)}</Text>
                          {!item.isRead && <View style={styles.unreadDot} />}
                        </View>
                      </View>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.cardMessage}>{item.message}</Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bellButton: {
    position: 'relative',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellIcon: {
    fontSize: 18,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.dangerText,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.textOnPrimary,
    fontSize: 10,
    lineHeight: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(41, 37, 36, 0.35)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'web' ? 68 : 52,
    paddingRight: SPACING.lg,
    paddingLeft: SPACING.lg,
  },
  panel: {
    width: '100%',
    maxWidth: 400,
    maxHeight: 520,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.modal,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
  },
  panelTitle: {
    ...TYPOGRAPHY.h2,
  },
  panelSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  markAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primarySoft,
  },
  markAllText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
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
  list: {
    maxHeight: 420,
  },
  emptyState: {
    padding: 36,
    alignItems: 'center',
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: 4,
  },
  emptyDesc: {
    ...TYPOGRAPHY.bodySm,
    textAlign: 'center',
  },
  card: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cardUnread: {
    backgroundColor: COLORS.secondarySoft,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  typeText: {
    ...TYPOGRAPHY.badge,
    fontSize: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    ...TYPOGRAPHY.caption,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
  },
  cardTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 2,
  },
  cardMessage: {
    ...TYPOGRAPHY.bodySm,
  },
});