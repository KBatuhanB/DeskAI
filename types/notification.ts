/**
 * Notification Type Definitions
 * 
 * Simple types for mail notification system.
 * 
 * @module types/notification
 */

/**
 * Mail notification interface
 */
export interface MailNotification {
  id: string;
  customerName: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

/**
 * Return type for useNotifications hook
 */
export interface UseNotificationsReturn {
  notifications: MailNotification[];
  unreadCount: number;
  isLoading: boolean;
  isConnected: boolean;
  connectionMode: 'realtime' | 'polling' | 'disconnected';
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
}
