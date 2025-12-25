/**
 * useSettings Hook
 * 
 * Custom hook for managing user settings with localStorage persistence.
 * Provides type-safe access to all user preference settings.
 * 
 * @module hooks/useSettings
 */

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  UserSettings,
  NotificationSettings,
  AppearanceSettings,
  SecuritySettings,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_APPEARANCE_SETTINGS,
  ThemeMode,
} from '@/types/settings';
import { STORAGE_KEYS } from '@/config/constants';

// ============================================================================
// STORAGE KEYS
// ============================================================================

const SETTINGS_STORAGE_KEYS = {
  NOTIFICATIONS: 'deskai-notification-settings',
  APPEARANCE: 'deskai-appearance-settings',
  SECURITY: 'deskai-security-settings',
  LAST_SYNC: 'deskai-settings-last-sync',
} as const;

// ============================================================================
// TYPES
// ============================================================================

export interface UseSettingsReturn {
  // Settings Data
  notifications: NotificationSettings;
  appearance: AppearanceSettings;
  
  // Loading State
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  lastSyncedAt: string | null;
  
  // Update Functions
  updateNotificationSettings: (settings: Partial<NotificationSettings>) => Promise<void>;
  updateAppearanceSettings: (settings: Partial<AppearanceSettings>) => Promise<void>;
  updateTheme: (theme: ThemeMode) => void;
  
  // Utility Functions
  resetToDefaults: () => void;
  exportSettings: () => string;
  importSettings: (data: string) => boolean;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Safely parse JSON from localStorage
 */
function safeJsonParse<T>(data: string | null, fallback: T): T {
  if (!data) return fallback;
  
  try {
    const parsed = JSON.parse(data);
    // Type validation - ensure parsed data has expected structure
    if (typeof parsed !== 'object' || parsed === null) {
      return fallback;
    }
    return { ...fallback, ...parsed } as T;
  } catch {
    console.warn('[useSettings] Failed to parse settings from storage');
    return fallback;
  }
}

/**
 * Safely write to localStorage with error handling
 */
function safeLocalStorageSet(key: string, value: unknown): boolean {
  try {
    // Validate value before serialization
    const serialized = JSON.stringify(value);
    localStorage.setItem(key, serialized);
    return true;
  } catch (error) {
    console.error('[useSettings] Failed to save settings:', error);
    return false;
  }
}

/**
 * Apply theme to document
 */
function applyTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  
  const root = document.documentElement;
  
  if (theme === 'system') {
    // Safe check for matchMedia availability
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    const prefersDark = mediaQuery?.matches ?? false;
    root.classList.toggle('dark', prefersDark);
  } else {
    root.classList.toggle('dark', theme === 'dark');
  }
}

// ============================================================================
// HOOK IMPLEMENTATION
// ============================================================================

export function useSettings(): UseSettingsReturn {
  // State
  const [notifications, setNotifications] = useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [appearance, setAppearance] = useState<AppearanceSettings>(DEFAULT_APPEARANCE_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  useEffect(() => {
    if (typeof window === 'undefined') {
      setIsLoading(false);
      return;
    }

    try {
      // Load notification settings
      const storedNotifications = localStorage.getItem(SETTINGS_STORAGE_KEYS.NOTIFICATIONS);
      setNotifications(safeJsonParse(storedNotifications, DEFAULT_NOTIFICATION_SETTINGS));

      // Load appearance settings
      const storedAppearance = localStorage.getItem(SETTINGS_STORAGE_KEYS.APPEARANCE);
      const parsedAppearance = safeJsonParse(storedAppearance, DEFAULT_APPEARANCE_SETTINGS);
      setAppearance(parsedAppearance);
      
      // Apply theme immediately
      applyTheme(parsedAppearance.theme);

      // Load last sync time
      const lastSync = localStorage.getItem(SETTINGS_STORAGE_KEYS.LAST_SYNC);
      setLastSyncedAt(lastSync);
    } catch (err) {
      console.error('[useSettings] Initialization error:', err);
      setError('Ayarlar yüklenirken bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============================================================================
  // SYSTEM THEME LISTENER
  // ============================================================================

  useEffect(() => {
    if (typeof window === 'undefined' || appearance.theme !== 'system') return;

    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mediaQuery) return;
    
    const handleChange = (e: MediaQueryListEvent) => {
      document.documentElement.classList.toggle('dark', e.matches);
    };

    mediaQuery.addEventListener?.('change', handleChange);
    return () => mediaQuery.removeEventListener?.('change', handleChange);
  }, [appearance.theme]);

  // ============================================================================
  // UPDATE FUNCTIONS
  // ============================================================================

  const updateNotificationSettings = useCallback(async (
    updates: Partial<NotificationSettings>
  ): Promise<void> => {
    setIsSaving(true);
    setError(null);

    try {
      const newSettings = { ...notifications };
      
      // Deep merge for nested objects
      if (updates.email) {
        newSettings.email = { ...newSettings.email, ...updates.email };
      }
      if (updates.push) {
        newSettings.push = { ...newSettings.push, ...updates.push };
      }
      if (updates.desktop) {
        newSettings.desktop = { ...newSettings.desktop, ...updates.desktop };
      }
      if (updates.quietHours) {
        newSettings.quietHours = { ...newSettings.quietHours, ...updates.quietHours };
      }

      // Validate settings before saving
      if (newSettings.quietHours.enabled) {
        const start = newSettings.quietHours.startTime;
        const end = newSettings.quietHours.endTime;
        if (!start || !end) {
          throw new Error('Sessiz saatler için başlangıç ve bitiş saati gerekli');
        }
      }

      if (!safeLocalStorageSet(SETTINGS_STORAGE_KEYS.NOTIFICATIONS, newSettings)) {
        throw new Error('Ayarlar kaydedilemedi');
      }

      const syncTime = new Date().toISOString();
      localStorage.setItem(SETTINGS_STORAGE_KEYS.LAST_SYNC, syncTime);
      
      setNotifications(newSettings);
      setLastSyncedAt(syncTime);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bilinmeyen hata';
      setError(message);
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, [notifications]);

  const updateAppearanceSettings = useCallback(async (
    updates: Partial<AppearanceSettings>
  ): Promise<void> => {
    setIsSaving(true);
    setError(null);

    try {
      const newSettings = { ...appearance, ...updates };

      // Apply theme if changed
      if (updates.theme && updates.theme !== appearance.theme) {
        applyTheme(updates.theme);
      }

      if (!safeLocalStorageSet(SETTINGS_STORAGE_KEYS.APPEARANCE, newSettings)) {
        throw new Error('Ayarlar kaydedilemedi');
      }

      const syncTime = new Date().toISOString();
      localStorage.setItem(SETTINGS_STORAGE_KEYS.LAST_SYNC, syncTime);
      
      setAppearance(newSettings);
      setLastSyncedAt(syncTime);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bilinmeyen hata';
      setError(message);
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, [appearance]);

  const updateTheme = useCallback((theme: ThemeMode): void => {
    applyTheme(theme);
    const newSettings = { ...appearance, theme };
    safeLocalStorageSet(SETTINGS_STORAGE_KEYS.APPEARANCE, newSettings);
    setAppearance(newSettings);
  }, [appearance]);

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  const resetToDefaults = useCallback((): void => {
    setNotifications(DEFAULT_NOTIFICATION_SETTINGS);
    setAppearance(DEFAULT_APPEARANCE_SETTINGS);
    
    safeLocalStorageSet(SETTINGS_STORAGE_KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATION_SETTINGS);
    safeLocalStorageSet(SETTINGS_STORAGE_KEYS.APPEARANCE, DEFAULT_APPEARANCE_SETTINGS);
    
    applyTheme(DEFAULT_APPEARANCE_SETTINGS.theme);
    
    const syncTime = new Date().toISOString();
    localStorage.setItem(SETTINGS_STORAGE_KEYS.LAST_SYNC, syncTime);
    setLastSyncedAt(syncTime);
    setError(null);
  }, []);

  const exportSettings = useCallback((): string => {
    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      notifications,
      appearance,
    };
    return JSON.stringify(exportData, null, 2);
  }, [notifications, appearance]);

  const importSettings = useCallback((data: string): boolean => {
    try {
      const parsed = JSON.parse(data);
      
      // Validate import data structure
      if (!parsed.version || !parsed.notifications || !parsed.appearance) {
        throw new Error('Geçersiz ayar dosyası formatı');
      }

      // Merge with defaults to ensure all fields exist
      const importedNotifications = {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...parsed.notifications,
      };
      const importedAppearance = {
        ...DEFAULT_APPEARANCE_SETTINGS,
        ...parsed.appearance,
      };

      setNotifications(importedNotifications);
      setAppearance(importedAppearance);
      
      safeLocalStorageSet(SETTINGS_STORAGE_KEYS.NOTIFICATIONS, importedNotifications);
      safeLocalStorageSet(SETTINGS_STORAGE_KEYS.APPEARANCE, importedAppearance);
      
      applyTheme(importedAppearance.theme);
      
      return true;
    } catch (err) {
      console.error('[useSettings] Import failed:', err);
      setError('Ayarlar içe aktarılamadı: Geçersiz format');
      return false;
    }
  }, []);

  // ============================================================================
  // RETURN
  // ============================================================================

  return useMemo(() => ({
    notifications,
    appearance,
    isLoading,
    isSaving,
    error,
    lastSyncedAt,
    updateNotificationSettings,
    updateAppearanceSettings,
    updateTheme,
    resetToDefaults,
    exportSettings,
    importSettings,
  }), [
    notifications,
    appearance,
    isLoading,
    isSaving,
    error,
    lastSyncedAt,
    updateNotificationSettings,
    updateAppearanceSettings,
    updateTheme,
    resetToDefaults,
    exportSettings,
    importSettings,
  ]);
}
