/**
 * Audit Logs Page
 * 
 * Admin kullanıcılar için sistem aktivite loglarını görüntüleme sayfası.
 * Filtreleme, arama ve sayfalama destekler.
 * 
 * ERİŞİM: Sadece admin rolündeki kullanıcılar
 * 
 * @module app/dashboard/admin/audit-logs/page
 */

import { Suspense } from 'react';
import { AuditLogsClient } from './audit-logs-client';
import { AuditLogsSkeleton } from './audit-logs-skeleton';

// Metadata
export const metadata = {
  title: 'Audit Logs | DeskAI Admin',
  description: 'View and filter system activity logs',
};

/**
 * Audit Logs Page Component
 * 
 * Server component - client component'i Suspense ile sarar.
 * Bu sayede sayfa hızlı yüklenir ve data streaming yapılır.
 */
export default function AuditLogsPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Sayfa Başlığı */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
          Audit Logs
        </h1>
        <p className="text-muted-foreground">
          Sistem genelindeki tüm aktiviteleri görüntüleyin ve analiz edin.
        </p>
      </div>

      {/* Ana İçerik - Suspense ile lazy loading */}
      <Suspense fallback={<AuditLogsSkeleton />}>
        <AuditLogsClient />
      </Suspense>
    </div>
  );
}
