/**
 * Settings Hook Tests
 * 
 * Comprehensive tests for useSettings hook functionality.
 * Covers: initialization, updates, persistence, error handling, edge cases.
 * 
 * @module tests/unit/useSettings.test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSettings } from '@/hooks/useSettings';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_APPEARANCE_SETTINGS,
} from '@/types/settings';

// ============================================================================
// MOCKS
// ============================================================================

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Mock matchMedia
const createMatchMedia = (matches: boolean = false) => {
  return vi.fn().mockImplementation((query) => ({
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
};

Object.defineProperty(window, 'matchMedia', { 
  value: createMatchMedia(false),
  writable: true,
});

// Mock document.documentElement
const mockClassList = {
  add: vi.fn(),
  remove: vi.fn(),
  toggle: vi.fn(),
  contains: vi.fn(),
};

Object.defineProperty(document.documentElement, 'classList', {
  value: mockClassList,
  configurable: true,
});

// ============================================================================
// SETUP & TEARDOWN
// ============================================================================

beforeEach(() => {
  localStorageMock.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.resetAllMocks();
});

// ============================================================================
// HAPPY PATH TESTS
// ============================================================================

describe('useSettings - Happy Path', () => {
  describe('Initialization', () => {
    it('should initialize with default notification settings', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.notifications).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    });

    it('should initialize with default appearance settings', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.appearance).toEqual(DEFAULT_APPEARANCE_SETTINGS);
    });

    it('should load saved settings from localStorage', async () => {
      const savedNotifications = {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        email: { ...DEFAULT_NOTIFICATION_SETTINGS.email, enabled: false },
      };
      localStorageMock.setItem(
        'deskai-notification-settings',
        JSON.stringify(savedNotifications)
      );

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.notifications.email.enabled).toBe(false);
    });

    it('should have no error on successful initialization', async () => {
      // Ensure matchMedia is properly mocked
      Object.defineProperty(window, 'matchMedia', {
        value: createMatchMedia(false),
        writable: true,
      });

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Error should be null after successful initialization
      expect(result.current.error).toBeNull();
    });
  });

  describe('Notification Settings Updates', () => {
    it('should update email notification settings', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.updateNotificationSettings({
          email: { ...result.current.notifications.email, enabled: false },
        });
      });

      expect(result.current.notifications.email.enabled).toBe(false);
    });

    it('should update push notification settings', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.updateNotificationSettings({
          push: { ...result.current.notifications.push, urgentTickets: false },
        });
      });

      expect(result.current.notifications.push.urgentTickets).toBe(false);
    });

    it('should update quiet hours settings', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.updateNotificationSettings({
          quietHours: {
            enabled: true,
            startTime: '22:00',
            endTime: '08:00',
          },
        });
      });

      expect(result.current.notifications.quietHours.enabled).toBe(true);
      expect(result.current.notifications.quietHours.startTime).toBe('22:00');
    });

    it('should persist notification settings to localStorage', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.updateNotificationSettings({
          desktop: { enabled: false, sound: false },
        });
      });

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'deskai-notification-settings',
        expect.any(String)
      );
    });
  });

  describe('Appearance Settings Updates', () => {
    it('should update theme setting', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.updateAppearanceSettings({ theme: 'dark' });
      });

      expect(result.current.appearance.theme).toBe('dark');
    });

    it('should update font size setting', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.updateAppearanceSettings({ fontSize: 'large' });
      });

      expect(result.current.appearance.fontSize).toBe('large');
    });

    it('should update compact mode setting', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.updateAppearanceSettings({ compactMode: true });
      });

      expect(result.current.appearance.compactMode).toBe(true);
    });

    it('should apply dark theme to document', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.updateTheme('dark');
      });

      expect(mockClassList.toggle).toHaveBeenCalled();
    });

    it('should apply light theme to document', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.updateTheme('light');
      });

      expect(mockClassList.toggle).toHaveBeenCalled();
    });
  });

  describe('Reset to Defaults', () => {
    it('should reset notification settings to defaults', async () => {
      // Ensure matchMedia is properly mocked for reset
      Object.defineProperty(window, 'matchMedia', {
        value: createMatchMedia(false),
        writable: true,
      });

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // First modify settings
      await act(async () => {
        await result.current.updateNotificationSettings({
          email: { ...result.current.notifications.email, enabled: false },
        });
      });

      // Then reset
      act(() => {
        result.current.resetToDefaults();
      });

      expect(result.current.notifications).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    });

    it('should reset appearance settings to defaults', async () => {
      // Ensure matchMedia is properly mocked for reset
      Object.defineProperty(window, 'matchMedia', {
        value: createMatchMedia(false),
        writable: true,
      });

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // First modify settings
      await act(async () => {
        await result.current.updateAppearanceSettings({ theme: 'dark' });
      });

      // Then reset
      act(() => {
        result.current.resetToDefaults();
      });

      expect(result.current.appearance).toEqual(DEFAULT_APPEARANCE_SETTINGS);
    });
  });

  describe('Export and Import', () => {
    it('should export settings as JSON string', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const exported = result.current.exportSettings();
      const parsed = JSON.parse(exported);

      expect(parsed.version).toBe('1.0');
      expect(parsed.notifications).toBeDefined();
      expect(parsed.appearance).toBeDefined();
      expect(parsed.exportedAt).toBeDefined();
    });

    it('should import valid settings JSON', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const importData = JSON.stringify({
        version: '1.0',
        notifications: {
          ...DEFAULT_NOTIFICATION_SETTINGS,
          email: { ...DEFAULT_NOTIFICATION_SETTINGS.email, enabled: false },
        },
        appearance: {
          ...DEFAULT_APPEARANCE_SETTINGS,
          theme: 'dark',
        },
      });

      let success: boolean = false;
      act(() => {
        success = result.current.importSettings(importData);
      });

      expect(success).toBe(true);
      expect(result.current.notifications.email.enabled).toBe(false);
      expect(result.current.appearance.theme).toBe('dark');
    });
  });
});

// ============================================================================
// UNHAPPY PATH TESTS
// ============================================================================

describe('useSettings - Unhappy Path', () => {
  describe('Invalid Data Handling', () => {
    it('should handle corrupted localStorage data gracefully', async () => {
      localStorageMock.setItem('deskai-notification-settings', 'invalid json{');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Should fallback to defaults
      expect(result.current.notifications).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    });

    it('should reject import with invalid JSON', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      let success: boolean = true;
      act(() => {
        success = result.current.importSettings('not valid json');
      });

      expect(success).toBe(false);
      expect(result.current.error).toBeTruthy();
    });

    it('should reject import without version field', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const invalidImport = JSON.stringify({
        notifications: DEFAULT_NOTIFICATION_SETTINGS,
        appearance: DEFAULT_APPEARANCE_SETTINGS,
      });

      let success: boolean = true;
      act(() => {
        success = result.current.importSettings(invalidImport);
      });

      expect(success).toBe(false);
    });

    it('should reject import without notifications field', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const invalidImport = JSON.stringify({
        version: '1.0',
        appearance: DEFAULT_APPEARANCE_SETTINGS,
      });

      let success: boolean = true;
      act(() => {
        success = result.current.importSettings(invalidImport);
      });

      expect(success).toBe(false);
    });
  });

  describe('Storage Failures', () => {
    it('should handle localStorage write failure', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock localStorage to throw on setItem
      localStorageMock.setItem.mockImplementationOnce(() => {
        throw new Error('QuotaExceededError');
      });

      await act(async () => {
        try {
          await result.current.updateNotificationSettings({
            email: { ...result.current.notifications.email, enabled: false },
          });
        } catch {
          // Expected
        }
      });

      expect(result.current.error).toBeTruthy();
    });
  });

  describe('Validation Errors', () => {
    it('should handle empty quiet hours times when enabled', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        try {
          await result.current.updateNotificationSettings({
            quietHours: {
              enabled: true,
              startTime: '',
              endTime: '',
            },
          });
        } catch {
          // Expected
        }
      });

      expect(result.current.error).toBeTruthy();
    });
  });
});

// ============================================================================
// EDGE CASE TESTS
// ============================================================================

describe('useSettings - Edge Cases', () => {
  describe('Partial Data', () => {
    it('should merge partial saved settings with defaults', async () => {
      // Save only email settings
      localStorageMock.setItem(
        'deskai-notification-settings',
        JSON.stringify({ email: { enabled: false } })
      );

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Email should be from saved, rest from defaults
      expect(result.current.notifications.email.enabled).toBe(false);
      expect(result.current.notifications.push).toEqual(DEFAULT_NOTIFICATION_SETTINGS.push);
    });

    it('should handle import with partial settings', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const partialImport = JSON.stringify({
        version: '1.0',
        notifications: { email: { enabled: false } },
        appearance: { theme: 'dark' },
      });

      let success: boolean = false;
      act(() => {
        success = result.current.importSettings(partialImport);
      });

      expect(success).toBe(true);
      // Should have merged with defaults
      expect(result.current.notifications.push).toBeDefined();
    });
  });

  describe('Concurrent Updates', () => {
    it('should handle rapid consecutive updates', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Multiple rapid updates
      await act(async () => {
        result.current.updateTheme('dark');
        result.current.updateTheme('light');
        result.current.updateTheme('dark');
      });

      // Should end up with last value
      expect(result.current.appearance.theme).toBe('dark');
    });
  });

  describe('System Theme', () => {
    it('should apply system dark theme when system prefers dark', async () => {
      // Reset matchMedia to return dark preference
      Object.defineProperty(window, 'matchMedia', {
        value: createMatchMedia(true),
        writable: true,
      });

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.updateTheme('system');
      });

      // Should toggle dark based on system preference
      expect(mockClassList.toggle).toHaveBeenCalled();
      
      // Reset to default
      Object.defineProperty(window, 'matchMedia', {
        value: createMatchMedia(false),
        writable: true,
      });
    });
  });

  describe('State Consistency', () => {
    it('should update lastSyncedAt after saving', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const beforeSync = result.current.lastSyncedAt;

      await act(async () => {
        await result.current.updateNotificationSettings({
          email: { ...result.current.notifications.email, enabled: false },
        });
      });

      expect(result.current.lastSyncedAt).not.toBe(beforeSync);
    });

    it('should not be saving when no operation in progress', async () => {
      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isSaving).toBe(false);
    });
  });

  describe('Empty Values', () => {
    it('should handle null localStorage gracefully', async () => {
      localStorageMock.getItem.mockReturnValueOnce(null);

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.notifications).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    });

    it('should handle empty string in localStorage', async () => {
      localStorageMock.setItem('deskai-notification-settings', '');

      const { result } = renderHook(() => useSettings());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.notifications).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    });
  });
});
