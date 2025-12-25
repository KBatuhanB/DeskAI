/**
 * Settings Type Definitions
 * 
 * Type definitions for user settings and preferences.
 * Includes profile, notifications, appearance, and security settings.
 * 
 * @module types/settings
 */

// ============================================================================
// USER PROFILE TYPES
// ============================================================================

/**
 * User profile information
 */
export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: UserRole;
  department?: string;
  phone?: string;
  timezone: string;
  language: Language;
  createdAt: string;
  updatedAt: string;
}

/**
 * User roles in the system
 */
export type UserRole = 'admin' | 'manager' | 'agent' | 'viewer';

/**
 * Supported languages
 */
export type Language = 'tr' | 'en';

/**
 * Profile update payload
 */
export interface UpdateProfileDto {
  name?: string;
  phone?: string;
  department?: string;
  timezone?: string;
  language?: Language;
}

// ============================================================================
// NOTIFICATION SETTINGS
// ============================================================================

/**
 * Notification preferences
 */
export interface NotificationSettings {
  /** Email notifications */
  email: {
    enabled: boolean;
    urgentTickets: boolean;
    newTickets: boolean;
    ticketUpdates: boolean;
    dailyDigest: boolean;
    assignedTickets: boolean;
    mentions: boolean;
    weeklyDigest: boolean;
  };
  /** In-app push notifications */
  push: {
    enabled: boolean;
    urgentTickets: boolean;
    newTickets: boolean;
    ticketUpdates: boolean;
    mentions: boolean;
    assignedTickets: boolean;
  };
  /** Desktop notifications */
  desktop: {
    enabled: boolean;
    sound: boolean;
  };
  /** Quiet hours - no notifications during these times */
  quietHours: {
    enabled: boolean;
    startTime: string; // HH:mm format
    endTime: string;   // HH:mm format
  };
}

// ============================================================================
// APPEARANCE SETTINGS
// ============================================================================

/**
 * Theme options
 */
export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Accent color options
 */
export type AccentColor = 'blue' | 'green' | 'purple' | 'orange' | 'red';

/**
 * Font size options
 */
export type FontSize = 'small' | 'medium' | 'large';

/**
 * Appearance preferences
 */
export interface AppearanceSettings {
  theme: ThemeMode;
  accentColor: AccentColor;
  fontSize: FontSize;
  compactMode: boolean;
  sidebarCollapsed: boolean;
  showAvatars: boolean;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
}

// ============================================================================
// SECURITY SETTINGS
// ============================================================================

/**
 * Security and privacy settings
 */
export interface SecuritySettings {
  /** Two-factor authentication */
  twoFactorEnabled: boolean;
  /** Active sessions */
  activeSessions: Session[];
  /** Login history */
  loginHistory: LoginRecord[];
  /** Password last changed */
  passwordLastChanged: string;
  /** API keys (for integrations) */
  apiKeys: ApiKey[];
}

/**
 * Active session information
 */
export interface Session {
  id: string;
  device: string;
  browser: string;
  location: string;
  ip: string;
  lastActive: string;
  isCurrent: boolean;
}

/**
 * Login history record
 */
export interface LoginRecord {
  id: string;
  timestamp: string;
  ip: string;
  location: string;
  device: string;
  success: boolean;
}

/**
 * API key for integrations
 */
export interface ApiKey {
  id: string;
  name: string;
  key: string; // Masked, only last 4 chars visible
  createdAt: string;
  lastUsed: string | null;
  expiresAt: string | null;
}

// ============================================================================
// COMBINED SETTINGS
// ============================================================================

/**
 * All user settings combined
 */
export interface UserSettings {
  profile: UserProfile;
  notifications: NotificationSettings;
  appearance: AppearanceSettings;
  security: SecuritySettings;
}

/**
 * Settings update payload (partial)
 */
export interface UpdateSettingsDto {
  notifications?: Partial<NotificationSettings>;
  appearance?: Partial<AppearanceSettings>;
}

// ============================================================================
// DEFAULT VALUES
// ============================================================================

/**
 * Default notification settings
 */
export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  email: {
    enabled: true,
    urgentTickets: true,
    newTickets: true,
    ticketUpdates: false,
    dailyDigest: true,
    assignedTickets: true,
    mentions: true,
    weeklyDigest: true,
  },
  push: {
    enabled: true,
    urgentTickets: true,
    newTickets: true,
    ticketUpdates: false,
    mentions: true,
    assignedTickets: true,
  },
  desktop: {
    enabled: true,
    sound: true,
  },
  quietHours: {
    enabled: false,
    startTime: '22:00',
    endTime: '08:00',
  },
};

/**
 * Default appearance settings
 */
export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  theme: 'system',
  accentColor: 'blue',
  fontSize: 'medium',
  compactMode: false,
  sidebarCollapsed: false,
  showAvatars: true,
  animationsEnabled: true,
  reducedMotion: false,
  highContrast: false,
};
