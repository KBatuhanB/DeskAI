/**
 * Sentry Client Configuration
 * 
 * Client-side (browser) Sentry yapılandırması.
 * Hata yakalama, performance monitoring ve session replay sağlar.
 * 
 * Bu dosya otomatik olarak Next.js tarafından yüklenir.
 * 
 * @see https://docs.sentry.io/platforms/javascript/guides/nextjs/
 * @module sentry.client.config
 */

import * as Sentry from '@sentry/nextjs';

// Sentry sadece DSN varsa başlatılır
const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (SENTRY_DSN) {
  Sentry.init({
    // Sentry DSN - Sentry Dashboard'dan alınır
    dsn: SENTRY_DSN,

    // Environment ayarı - development/production ayrımı
    environment: process.env.NODE_ENV,

    // Release versiyonu - package.json'dan otomatik alınır
    release: process.env.NEXT_PUBLIC_APP_VERSION || 'development',

    // =========================================================================
    // PERFORMANCE MONITORING
    // =========================================================================
    
    // Transaction sample rate
    // Development: %100 (tüm işlemler izlenir)
    // Production: %10 (performans için sınırlı)
    tracesSampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,

    // =========================================================================
    // SESSION REPLAY (Production Only)
    // =========================================================================
    
    // Session replay oranı - production'da %10
    replaysSessionSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 0,
    
    // Hata durumunda replay yakalama - production'da %100
    replaysOnErrorSampleRate: process.env.NODE_ENV === 'production' ? 1.0 : 0,

    // =========================================================================
    // INTEGRATIONS
    // =========================================================================
    
    integrations: [
      // Browser tracing - sayfa geçişlerini izler
      Sentry.browserTracingIntegration(),
      
      // Session replay - kullanıcı oturumlarını kaydeder
      Sentry.replayIntegration({
        // PII (Personally Identifiable Information) maskeleme
        maskAllText: false,
        maskAllInputs: true, // Form inputlarını maskele
        blockAllMedia: false,
      }),
    ],

    // =========================================================================
    // FILTERING
    // =========================================================================
    
    // Yakalanmayacak hatalar (gürültüyü azaltmak için)
    ignoreErrors: [
      // Network hataları (kullanıcı tarafı)
      'Network request failed',
      'Failed to fetch',
      'NetworkError',
      'AbortError',
      
      // Tarayıcı uzantıları kaynaklı hatalar
      'chrome-extension://',
      'moz-extension://',
      
      // Genel JavaScript hataları (genellikle 3rd party scriptler)
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
      
      // Kullanıcı etkileşimi hataları
      'User denied geolocation',
      'Permission denied',
    ],

    // Yakalanmayacak URL'ler
    denyUrls: [
      // Browser extensions
      /extensions\//i,
      /^chrome:\/\//i,
      /^chrome-extension:\/\//i,
      /^moz-extension:\/\//i,
      
      // Analytics & ads
      /analytics/i,
      /googletagmanager/i,
    ],

    // =========================================================================
    // DEBUG (Development Only)
    // =========================================================================
    
    // Debug mode - sadece development'ta aktif
    debug: process.env.NODE_ENV === 'development',

    // =========================================================================
    // BEFORE SEND HOOK
    // =========================================================================
    
    // Hata gönderilmeden önce işlem yap
    beforeSend(event, hint) {
      // Development'ta console'a da logla
      if (process.env.NODE_ENV === 'development') {
        console.error('[Sentry] Captured error:', hint.originalException);
      }

      // Hassas verileri temizle
      if (event.request?.cookies) {
        delete event.request.cookies;
      }

      // User bilgilerinden hassas alanları kaldır
      if (event.user) {
        delete event.user.ip_address;
        // Email'i maskele
        if (event.user.email) {
          const [localPart, domain] = event.user.email.split('@');
          event.user.email = `${localPart.substring(0, 2)}***@${domain}`;
        }
      }

      return event;
    },
  });

  // Sentry başarıyla başlatıldı
  console.log('[Sentry] Client initialized for environment:', process.env.NODE_ENV);
}
