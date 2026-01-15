/**
 * Global Error Boundary
 * 
 * Next.js App Router için global hata yakalama komponenti.
 * Yakalanan hatalar Sentry'ye otomatik raporlanır ve kullanıcıya
 * anlaşılır bir hata mesajı gösterilir.
 * 
 * @see https://nextjs.org/docs/app/building-your-application/routing/error-handling
 * @module app/error
 */

'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';

/**
 * Error component props
 */
interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Global Error Component
 * 
 * Uygulama genelinde yakalanmamış hatalar için gösterilir.
 * Hata detayları Sentry'ye raporlanır.
 */
export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Hatayı Sentry'ye raporla
    Sentry.captureException(error, {
      tags: {
        errorBoundary: 'global',
        digest: error.digest,
      },
      extra: {
        componentStack: error.stack,
      },
    });

    // Console'a da logla (development için)
    console.error('[Error Boundary] Caught error:', error);
  }, [error]);

  // Development'ta daha detaylı bilgi göster
  const isDev = process.env.NODE_ENV === 'development';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center space-y-6">
        {/* Icon */}
        <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">
            Bir Hata Oluştu
          </h1>
          <p className="text-muted-foreground">
            Üzgünüz, beklenmeyen bir hata oluştu. Ekibimiz bilgilendirildi
            ve sorunu en kısa sürede çözeceğiz.
          </p>
        </div>

        {/* Error Details (Development Only) */}
        {isDev && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4 text-left">
            <p className="text-sm font-mono text-destructive break-all">
              {error.message}
            </p>
            {error.digest && (
              <p className="text-xs text-muted-foreground mt-2">
                Error ID: {error.digest}
              </p>
            )}
          </div>
        )}

        {/* Production Error ID */}
        {!isDev && error.digest && (
          <p className="text-xs text-muted-foreground">
            Referans Kodu: {error.digest}
          </p>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={reset} variant="default" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Tekrar Dene
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/dashboard">
              <Home className="w-4 h-4" />
              Ana Sayfaya Dön
            </Link>
          </Button>
        </div>

        {/* Sentry User Feedback */}
        <div className="pt-4 border-t">
          <button
            onClick={() => {
              Sentry.showReportDialog({
                eventId: Sentry.lastEventId(),
                title: 'Bir sorun mu yaşadınız?',
                subtitle: 'Ekibimiz sorunu çözmek için çalışıyor.',
                subtitle2: 'Ne olduğunu bize anlatırsanız daha hızlı çözebiliriz.',
                labelName: 'İsminiz',
                labelEmail: 'E-posta adresiniz',
                labelComments: 'Ne oldu?',
                labelClose: 'Kapat',
                labelSubmit: 'Gönder',
                successMessage: 'Geri bildiriminiz için teşekkürler!',
              });
            }}
            className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors"
          >
            Sorunu bildirmek ister misiniz?
          </button>
        </div>
      </div>
    </div>
  );
}
