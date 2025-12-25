/**
 * Profile Page Component Tests
 * 
 * Tests for the Profile page UI component.
 * Covers: rendering, data display, navigation, accessibility.
 * 
 * @module tests/unit/profile-page.test
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Mock Next.js components
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

// Import component
import ProfilePage from '@/app/dashboard/profile/page';

// ============================================================================
// RENDERING TESTS
// ============================================================================

describe('Profile Page - Rendering', () => {
  it('should render user name', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Admin User')).toBeInTheDocument();
  });

  it('should render user email', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('admin@novalojistik.com')).toBeInTheDocument();
  });

  it('should render user phone', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('+90 555 123 4567')).toBeInTheDocument();
  });

  it('should render user department', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Müşteri Hizmetleri')).toBeInTheDocument();
  });

  it('should render role badge', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Yönetici')).toBeInTheDocument();
  });

  it('should render avatar with initials', () => {
    render(<ProfilePage />);
    
    // Admin User -> AU
    expect(screen.getByText('AU')).toBeInTheDocument();
  });
});

// ============================================================================
// PERFORMANCE METRICS TESTS
// ============================================================================

describe('Profile Page - Performance Metrics', () => {
  it('should render performance metrics section', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Performans Metrikleri')).toBeInTheDocument();
  });

  it('should render resolved tickets metric', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Çözülen Ticketlar')).toBeInTheDocument();
  });

  it('should render average resolution time metric', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Ortalama Çözüm Süresi')).toBeInTheDocument();
  });

  it('should render customer satisfaction metric', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Müşteri Memnuniyeti')).toBeInTheDocument();
  });

  it('should render first response time metric', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('İlk Yanıt Süresi')).toBeInTheDocument();
  });

  it('should display metric values', () => {
    render(<ProfilePage />);
    
    // These are from mock data
    expect(screen.getByText('156')).toBeInTheDocument(); // Resolved tickets
    expect(screen.getByText('94')).toBeInTheDocument(); // Satisfaction %
  });
});

// ============================================================================
// ACTIVITY FEED TESTS
// ============================================================================

describe('Profile Page - Activity Feed', () => {
  it('should render activity section', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Son Aktiviteler')).toBeInTheDocument();
  });

  it('should render activity items', () => {
    render(<ProfilePage />);
    
    // From mock data
    expect(screen.getByText(/TKT-042 numaralı ticketı çözdü/i)).toBeInTheDocument();
  });

  it('should render ticket links in activities', () => {
    render(<ProfilePage />);
    
    const ticketLinks = screen.getAllByRole('link', { name: /TKT-/i });
    expect(ticketLinks.length).toBeGreaterThan(0);
  });

  it('should render view all button', () => {
    render(<ProfilePage />);
    
    expect(screen.getByRole('button', { name: /tüm aktiviteleri gör/i })).toBeInTheDocument();
  });
});

// ============================================================================
// ACHIEVEMENTS TESTS
// ============================================================================

describe('Profile Page - Achievements', () => {
  it('should render achievements section', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Başarılar')).toBeInTheDocument();
  });

  it('should render achievement badges', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Hız Şampiyonu')).toBeInTheDocument();
    expect(screen.getByText('Müşteri Dostu')).toBeInTheDocument();
    expect(screen.getByText('Takım Oyuncusu')).toBeInTheDocument();
  });

  it('should render achievement descriptions', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText(/100 ticketı 1 saat içinde çözdü/i)).toBeInTheDocument();
  });
});

// ============================================================================
// SECURITY STATUS TESTS
// ============================================================================

describe('Profile Page - Security Status', () => {
  it('should render security status section', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Güvenlik Durumu')).toBeInTheDocument();
  });

  it('should render password strength indicator', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('Şifre Gücü')).toBeInTheDocument();
    expect(screen.getByText('Güçlü')).toBeInTheDocument();
  });

  it('should render 2FA status', () => {
    render(<ProfilePage />);
    
    expect(screen.getByText('2FA')).toBeInTheDocument();
    expect(screen.getByText('Kapalı')).toBeInTheDocument();
  });

  it('should render security settings link', () => {
    render(<ProfilePage />);
    
    expect(screen.getByRole('button', { name: /güvenlik ayarları/i })).toBeInTheDocument();
  });
});

// ============================================================================
// NAVIGATION TESTS
// ============================================================================

describe('Profile Page - Navigation', () => {
  it('should have link to settings page', () => {
    render(<ProfilePage />);
    
    const settingsLinks = screen.getAllByRole('link').filter(
      link => link.getAttribute('href')?.includes('/dashboard/settings')
    );
    expect(settingsLinks.length).toBeGreaterThan(0);
  });

  it('should have edit profile button', () => {
    render(<ProfilePage />);
    
    expect(screen.getByRole('button', { name: /düzenle/i })).toBeInTheDocument();
  });

  it('should have ticket links in activity feed', () => {
    render(<ProfilePage />);
    
    const ticketLinks = screen.getAllByRole('link').filter(
      link => link.getAttribute('href')?.includes('/dashboard/tickets/')
    );
    expect(ticketLinks.length).toBeGreaterThan(0);
  });
});

// ============================================================================
// ACCESSIBILITY TESTS
// ============================================================================

describe('Profile Page - Accessibility', () => {
  it('should have user name as main heading context', () => {
    render(<ProfilePage />);
    
    // Main user name should be in a heading element
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('Admin User');
  });

  it('should have proper section headings', () => {
    render(<ProfilePage />);
    
    // Check for card titles
    expect(screen.getByText('Performans Metrikleri')).toBeInTheDocument();
    expect(screen.getByText('Son Aktiviteler')).toBeInTheDocument();
    expect(screen.getByText('Başarılar')).toBeInTheDocument();
    expect(screen.getByText('Güvenlik Durumu')).toBeInTheDocument();
  });

  it('should have accessible links', () => {
    render(<ProfilePage />);
    
    const links = screen.getAllByRole('link');
    links.forEach(link => {
      // Each link should have content
      expect(link.textContent?.length || link.querySelector('svg')).toBeTruthy();
    });
  });

  it('should have accessible buttons', () => {
    render(<ProfilePage />);
    
    const buttons = screen.getAllByRole('button');
    buttons.forEach(button => {
      // Each button should have text content or aria-label
      const hasContent = button.textContent && button.textContent.trim().length > 0;
      const hasAriaLabel = button.hasAttribute('aria-label');
      const hasSvg = button.querySelector('svg');
      expect(hasContent || hasAriaLabel || hasSvg).toBeTruthy();
    });
  });
});

// ============================================================================
// DATA DISPLAY TESTS
// ============================================================================

describe('Profile Page - Data Display', () => {
  it('should format relative time correctly', () => {
    render(<ProfilePage />);
    
    // Check for relative time formats (from mock data) - use queryAllByText to handle multiple matches
    const timePatterns = [/saat önce/i, /gün önce/i, /dk önce/i, /şimdi/i];
    const hasTimeFormat = timePatterns.some(pattern => 
      screen.queryAllByText(pattern).length > 0
    );
    
    // At least one time format should be present
    expect(hasTimeFormat).toBe(true);
  });

  it('should display trend indicators on metrics', () => {
    render(<ProfilePage />);
    
    // Trend percentages from mock data
    expect(screen.getByText(/12%/)).toBeInTheDocument();
    expect(screen.getByText(/8%/)).toBeInTheDocument();
  });
});

// ============================================================================
// RESPONSIVE TESTS
// ============================================================================

describe('Profile Page - Layout', () => {
  it('should render all main sections', () => {
    render(<ProfilePage />);
    
    // Profile header
    expect(screen.getByText('Admin User')).toBeInTheDocument();
    
    // Metrics section
    expect(screen.getByText('Performans Metrikleri')).toBeInTheDocument();
    
    // Activity section
    expect(screen.getByText('Son Aktiviteler')).toBeInTheDocument();
    
    // Sidebar sections
    expect(screen.getByText('Başarılar')).toBeInTheDocument();
    expect(screen.getByText('Güvenlik Durumu')).toBeInTheDocument();
  });

  it('should render all metric cards', () => {
    render(<ProfilePage />);
    
    const metricLabels = [
      'Çözülen Ticketlar',
      'Ortalama Çözüm Süresi',
      'Müşteri Memnuniyeti',
      'İlk Yanıt Süresi',
    ];
    
    metricLabels.forEach(label => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });
});
