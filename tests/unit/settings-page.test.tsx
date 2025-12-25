/**
 * Settings Page Component Tests
 * 
 * Tests for the Settings page UI component.
 * Covers: rendering, tab navigation, form interactions, accessibility.
 * 
 * @module tests/unit/settings-page.test
 */

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Mock Next.js components
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

// Mock useSettings hook
const mockUpdateNotificationSettings = vi.fn();
const mockUpdateAppearanceSettings = vi.fn();
const mockUpdateTheme = vi.fn();
const mockResetToDefaults = vi.fn();
const mockExportSettings = vi.fn(() => JSON.stringify({ version: '1.0' }));
const mockImportSettings = vi.fn(() => true);

vi.mock('@/hooks/useSettings', () => ({
  useSettings: () => ({
    notifications: {
      email: { 
        enabled: true, 
        urgentTickets: true, 
        newTickets: true,
        ticketUpdates: false,
        dailyDigest: true,
        assignedTickets: true, 
        mentions: true, 
        weeklyDigest: false 
      },
      push: { 
        enabled: true, 
        urgentTickets: true, 
        newTickets: true,
        ticketUpdates: false,
        mentions: false,
        assignedTickets: true
      },
      desktop: { enabled: true, sound: true },
      quietHours: { enabled: false, startTime: '22:00', endTime: '08:00' },
    },
    appearance: {
      theme: 'system',
      accentColor: 'blue',
      fontSize: 'medium',
      compactMode: false,
      sidebarCollapsed: false,
      showAvatars: true,
      animationsEnabled: true,
      reducedMotion: false,
      highContrast: false,
    },
    isLoading: false,
    isSaving: false,
    error: null,
    lastSyncedAt: null,
    updateNotificationSettings: mockUpdateNotificationSettings,
    updateAppearanceSettings: mockUpdateAppearanceSettings,
    updateTheme: mockUpdateTheme,
    resetToDefaults: mockResetToDefaults,
    exportSettings: mockExportSettings,
    importSettings: mockImportSettings,
  }),
}));

// Import component after mocks
import SettingsPage from '@/app/dashboard/settings/page';

// ============================================================================
// SETUP
// ============================================================================

beforeEach(() => {
  vi.clearAllMocks();
});

// ============================================================================
// RENDERING TESTS
// ============================================================================

describe('Settings Page - Rendering', () => {
  it('should render the page title', () => {
    render(<SettingsPage />);
    
    // Use level: 1 to specifically find h1
    expect(screen.getByRole('heading', { name: /ayarlar/i, level: 1 })).toBeInTheDocument();
  });

  it('should render all tab triggers', () => {
    render(<SettingsPage />);
    
    expect(screen.getByRole('tab', { name: /profil/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /bildirimler/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /görünüm/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /güvenlik/i })).toBeInTheDocument();
  });

  it('should render action buttons', () => {
    render(<SettingsPage />);
    
    // Action buttons are hidden on mobile (hidden md:flex)
    // They exist in DOM but are hidden by CSS on small screens
    // We can check they exist in the document even if not visible
    const exportBtn = screen.queryByText(/dışa aktar/i);
    const importBtn = screen.queryByText(/içe aktar/i);
    const resetBtn = screen.queryByText(/sıfırla/i);
    
    // At least one should be in the document (even if hidden)
    // If they're all null, the component structure is wrong
    const hasActionButtons = exportBtn || importBtn || resetBtn;
    expect(hasActionButtons).toBeTruthy();
  });

  it('should render profile tab content by default', () => {
    render(<SettingsPage />);
    
    expect(screen.getByText(/kişisel bilgiler/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/ad soyad/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/e-posta/i)).toBeInTheDocument();
  });
});

// ============================================================================
// TAB NAVIGATION TESTS
// ============================================================================

describe('Settings Page - Tab Navigation', () => {
  it('should switch to notifications tab', async () => {
    render(<SettingsPage />);
    
    const notificationsTab = screen.getByRole('tab', { name: /bildirimler/i });
    await userEvent.click(notificationsTab);
    
    await waitFor(() => {
      // Use getAllByText since there may be multiple elements
      const elements = screen.getAllByText(/e-posta bildirimleri/i);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('should switch to appearance tab', async () => {
    render(<SettingsPage />);
    
    const appearanceTab = screen.getByRole('tab', { name: /görünüm/i });
    await userEvent.click(appearanceTab);
    
    await waitFor(() => {
      // Look for theme section heading or theme options
      expect(screen.getByText('Açık')).toBeInTheDocument();
    });
  });

  it('should switch to security tab', async () => {
    render(<SettingsPage />);
    
    const securityTab = screen.getByRole('tab', { name: /güvenlik/i });
    await userEvent.click(securityTab);
    
    await waitFor(() => {
      // Look for specific security section content
      expect(screen.getByText(/Şifre Değiştir/i)).toBeInTheDocument();
    });
  });

  it('should highlight active tab', async () => {
    render(<SettingsPage />);
    
    const profileTab = screen.getByRole('tab', { name: /profil/i });
    expect(profileTab).toHaveAttribute('data-state', 'active');
    
    const notificationsTab = screen.getByRole('tab', { name: /bildirimler/i });
    await userEvent.click(notificationsTab);
    
    await waitFor(() => {
      expect(notificationsTab).toHaveAttribute('data-state', 'active');
      expect(profileTab).toHaveAttribute('data-state', 'inactive');
    });
  });
});

// ============================================================================
// PROFILE TAB TESTS
// ============================================================================

describe('Settings Page - Profile Tab', () => {
  it('should render profile form fields', () => {
    render(<SettingsPage />);
    
    expect(screen.getByLabelText(/ad soyad/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/e-posta/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/telefon/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/departman/i)).toBeInTheDocument();
  });

  it('should render regional settings', () => {
    render(<SettingsPage />);
    
    expect(screen.getByText(/bölgesel ayarlar/i)).toBeInTheDocument();
  });

  it('should render save button', () => {
    render(<SettingsPage />);
    
    expect(screen.getByRole('button', { name: /değişiklikleri kaydet/i })).toBeInTheDocument();
  });

  it('should allow editing name field', async () => {
    render(<SettingsPage />);
    
    const nameInput = screen.getByLabelText(/ad soyad/i);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'New Name');
    
    expect(nameInput).toHaveValue('New Name');
  });
});

// ============================================================================
// NOTIFICATIONS TAB TESTS
// ============================================================================

describe('Settings Page - Notifications Tab', () => {
  beforeEach(async () => {
    render(<SettingsPage />);
    const notificationsTab = screen.getByRole('tab', { name: /bildirimler/i });
    await userEvent.click(notificationsTab);
  });

  it('should render email notification section', async () => {
    await waitFor(() => {
      // Use getAllByText since there can be multiple matching elements (title + toggle label)
      const elements = screen.getAllByText(/e-posta bildirimleri/i);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('should render push notification section', async () => {
    await waitFor(() => {
      // Use getAllByText since there can be multiple matching elements (title + toggle label)
      const elements = screen.getAllByText(/push bildirimleri/i);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('should render desktop notification section', async () => {
    await waitFor(() => {
      // Use getAllByText since there can be multiple matching elements (title + description)
      const elements = screen.getAllByText(/masaüstü bildirimleri/i);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('should render quiet hours section', async () => {
    await waitFor(() => {
      // Use getAllByText since there can be multiple matching elements (title + label)
      const elements = screen.getAllByText(/sessiz saatler/i);
      expect(elements.length).toBeGreaterThan(0);
    });
  });
});

// ============================================================================
// APPEARANCE TAB TESTS
// ============================================================================

describe('Settings Page - Appearance Tab', () => {
  beforeEach(async () => {
    render(<SettingsPage />);
    const appearanceTab = screen.getByRole('tab', { name: /görünüm/i });
    await userEvent.click(appearanceTab);
  });

  it('should render theme options', async () => {
    await waitFor(() => {
      expect(screen.getByText('Açık')).toBeInTheDocument();
      expect(screen.getByText('Koyu')).toBeInTheDocument();
      expect(screen.getByText('Sistem')).toBeInTheDocument();
    });
  });

  it('should render font size selector', async () => {
    await waitFor(() => {
      // Use getAllByText since there can be multiple matching elements (title + description)
      const elements = screen.getAllByText(/yazı boyutu/i);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('should render compact mode toggle', async () => {
    await waitFor(() => {
      expect(screen.getByText(/kompakt mod/i)).toBeInTheDocument();
    });
  });

  it('should render reduced motion toggle', async () => {
    await waitFor(() => {
      expect(screen.getByText(/animasyonları azalt/i)).toBeInTheDocument();
    });
  });

  it('should render high contrast toggle', async () => {
    await waitFor(() => {
      expect(screen.getByText(/yüksek kontrast/i)).toBeInTheDocument();
    });
  });

  it('should call updateTheme when theme is selected', async () => {
    await waitFor(() => {
      expect(screen.getByText('Koyu')).toBeInTheDocument();
    });
    
    const darkButton = screen.getByText('Koyu').closest('button');
    if (darkButton) {
      await userEvent.click(darkButton);
      expect(mockUpdateTheme).toHaveBeenCalledWith('dark');
    }
  });
});

// ============================================================================
// SECURITY TAB TESTS
// ============================================================================

describe('Settings Page - Security Tab', () => {
  beforeEach(async () => {
    render(<SettingsPage />);
    const securityTab = screen.getByRole('tab', { name: /güvenlik/i });
    await userEvent.click(securityTab);
  });

  it('should render password section', async () => {
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /şifre değiştir/i })).toBeInTheDocument();
    });
  });

  it('should render 2FA section', async () => {
    await waitFor(() => {
      // Use getAllByText since there are multiple elements containing 2FA
      const elements = screen.getAllByText(/2FA/i);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('should render active sessions section', async () => {
    await waitFor(() => {
      expect(screen.getByText(/aktif oturumlar/i)).toBeInTheDocument();
    });
  });

  it('should render danger zone', async () => {
    await waitFor(() => {
      expect(screen.getByText(/tehlikeli bölge/i)).toBeInTheDocument();
    });
  });

  it('should show password form when change button clicked', async () => {
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /şifre değiştir/i })).toBeInTheDocument();
    });
    
    const changeButton = screen.getByRole('button', { name: /şifre değiştir/i });
    await userEvent.click(changeButton);
    
    await waitFor(() => {
      expect(screen.getByLabelText(/mevcut şifre/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/yeni şifre$/i)).toBeInTheDocument();
    });
  });
});

// ============================================================================
// ACTION BUTTON TESTS
// ============================================================================

describe('Settings Page - Action Buttons', () => {
  it('should call resetToDefaults when reset button clicked', async () => {
    render(<SettingsPage />);
    
    const resetButton = screen.getByRole('button', { name: /sıfırla/i });
    await userEvent.click(resetButton);
    
    expect(mockResetToDefaults).toHaveBeenCalled();
  });

  it('should call exportSettings when export button clicked', async () => {
    render(<SettingsPage />);
    
    const exportButton = screen.getByRole('button', { name: /dışa aktar/i });
    await userEvent.click(exportButton);
    
    expect(mockExportSettings).toHaveBeenCalled();
  });
});

// ============================================================================
// ACCESSIBILITY TESTS
// ============================================================================

describe('Settings Page - Accessibility', () => {
  it('should have proper heading hierarchy', () => {
    render(<SettingsPage />);
    
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(/ayarlar/i);
  });

  it('should have accessible tab list', () => {
    render(<SettingsPage />);
    
    const tabList = screen.getByRole('tablist');
    expect(tabList).toBeInTheDocument();
  });

  it('should have labeled form inputs', () => {
    render(<SettingsPage />);
    
    const nameInput = screen.getByLabelText(/ad soyad/i);
    const emailInput = screen.getByLabelText(/e-posta/i);
    
    expect(nameInput).toHaveAccessibleName();
    expect(emailInput).toHaveAccessibleName();
  });

  it('should have accessible buttons', () => {
    render(<SettingsPage />);
    
    const saveButton = screen.getByRole('button', { name: /değişiklikleri kaydet/i });
    expect(saveButton).toBeInTheDocument();
  });
});
