/**
 * Audit Logs Page
 * 
 * Admin-only sayfa. Tüm sistem aktivitelerini gösterir.
 * Filtreleme, arama ve pagination destekler.
 * 
 * @page /dashboard/audit-logs
 * @access Admin only
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { AuditLogTable } from '@/components/audit/audit-log-table';
import { AuditLogFilters } from '@/components/audit/audit-log-filters';
import { useAuditLogsQuery } from '@/lib/hooks/use-audit-logs-query';
import { useAuth } from '@/context/AuthContext';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import type { AuditAction } from '@/types/audit';

export default function AuditLogsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [filters, setFilters] = useState<{
    action?: AuditAction;
    userId?: string;
    entityType?: string;
    dateFrom?: string;
    dateTo?: string;
    searchQuery?: string;
  }>({});
  const [page, setPage] = useState(1);

  // Admin kontrolü
  if (!authLoading && user?.role !== 'admin') {
    redirect('/dashboard');
  }

  const { logs, total, isLoading, error } = useAuditLogsQuery({
    ...filters,
    page,
    pageSize: 50,
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
            Audit Logs
          </h1>
          <p className="text-muted-foreground mt-1">
            Monitor system activities and review security events
          </p>
        </div>
      </div>

      {/* Info Alert */}
      <Alert className="bg-gradient-to-r from-primary/5 to-purple-500/5 border-primary/20">
        <ShieldAlert className="h-4 w-4 text-primary" />
        <AlertDescription>
          Audit logs are retained for 90 days. Automatic alerts are enabled for critical security events.
        </AlertDescription>
      </Alert>

      {/* Filters */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>
            Filter audit logs by action, user, date or entity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuditLogFilters
            filters={filters}
            onFiltersChange={setFilters}
            onReset={() => {
              setFilters({});
              setPage(1);
            }}
          />
        </CardContent>
      </Card>

      {/* Audit Logs Table */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Activity History
            {total > 0 && (
              <Badge variant="secondary" className="ml-2 font-normal">
                {total.toLocaleString()} records
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>
                Failed to load audit logs: {error.message}
              </AlertDescription>
            </Alert>
          ) : (
            <AuditLogTable
              logs={logs}
              isLoading={isLoading}
              pagination={{
                page,
                pageSize: 50,
                total,
                onPageChange: setPage,
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
