/**
 * Audit Log Table Component
 * 
 * Audit log kayıtlarını tablo formatında gösterir.
 * Pagination, sorting ve detail view destekler.
 * 
 * @component
 */

'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Shield,
  User,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { AuditLog, AuditAction } from '@/types/audit';
import { cn } from '@/lib/utils';

/**
 * Action severity mapping (renk ve icon için)
 */
const ACTION_SEVERITY: Record<
  string,
  { color: string; icon: React.ComponentType<{ className?: string }> }
> = {
  // Kritik (Kırmızı)
  USER_DELETED: { color: 'destructive', icon: AlertTriangle },
  LOGIN_FAILED: { color: 'destructive', icon: AlertTriangle },
  USER_ROLE_CHANGED: { color: 'destructive', icon: Shield },
  PASSWORD_RESET_COMPLETED: { color: 'destructive', icon: Shield },
  UNAUTHORIZED_ACCESS_ATTEMPT: { color: 'destructive', icon: AlertTriangle },
  SYSTEM_ERROR: { color: 'destructive', icon: AlertTriangle },
  DATABASE_ERROR: { color: 'destructive', icon: AlertTriangle },

  // Uyarı (Turuncu)
  USER_CREATED: { color: 'warning', icon: User },
  USER_UPDATED: { color: 'warning', icon: User },
  USER_PASSWORD_CHANGED: { color: 'warning', icon: Shield },
  PASSWORD_RESET_REQUESTED: { color: 'warning', icon: Shield },
  SETTINGS_UPDATED: { color: 'warning', icon: Shield },
  AI_CONFIG_CHANGED: { color: 'warning', icon: Shield },

  // Bilgi (Mavi)
  LOGIN_SUCCESS: { color: 'default', icon: Info },
  LOGOUT: { color: 'default', icon: Info },
  TICKET_CREATED: { color: 'default', icon: Info },
  TICKET_UPDATED: { color: 'default', icon: Info },
  TICKET_STATUS_CHANGED: { color: 'default', icon: Info },
  USER_PROFILE_UPDATED: { color: 'default', icon: Info },
};

/**
 * Action label mapping (English)
 */
const ACTION_LABELS: Partial<Record<AuditAction, string>> = {
  // Auth Actions
  LOGIN_SUCCESS: 'Login Successful',
  LOGOUT: 'Logged Out',
  LOGIN_FAILED: 'Login Failed',
  PASSWORD_RESET_REQUESTED: 'Password Reset Requested',
  PASSWORD_RESET_COMPLETED: 'Password Reset Completed',
  SESSION_EXPIRED: 'Session Expired',
  UNAUTHORIZED_ACCESS_ATTEMPT: 'Unauthorized Access Attempt',
  
  // User Actions
  USER_CREATED: 'User Created',
  USER_UPDATED: 'User Updated',
  USER_DELETED: 'User Deleted',
  USER_ROLE_CHANGED: 'Role Changed',
  USER_PASSWORD_CHANGED: 'Password Changed',
  USER_PROFILE_UPDATED: 'Profile Updated',
  
  // Ticket Actions
  TICKET_CREATED: 'Ticket Created',
  TICKET_UPDATED: 'Ticket Updated',
  TICKET_DELETED: 'Ticket Deleted',
  TICKET_STATUS_CHANGED: 'Ticket Status Changed',
  TICKET_ASSIGNED: 'Ticket Assigned',
  TICKET_CLOSED: 'Ticket Closed',
  TICKET_REOPENED: 'Ticket Reopened',
  
  // Settings Actions
  SETTINGS_UPDATED: 'Settings Updated',
  AI_CONFIG_CHANGED: 'AI Configuration Changed',
  RATE_LIMIT_CHANGED: 'Rate Limit Changed',
  
  // System Actions
  SYSTEM_ERROR: 'System Error',
  DATABASE_ERROR: 'Database Error',
  API_ERROR: 'API Error',
  RATE_LIMIT_EXCEEDED: 'Rate Limit Exceeded',
};

interface AuditLogTableProps {
  logs: AuditLog[];
  isLoading: boolean;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
  };
}

export function AuditLogTable({ logs, isLoading, pagination }: AuditLogTableProps) {
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { page, pageSize, total, onPageChange } = pagination;
  const totalPages = Math.ceil(total / pageSize);

  const handleViewDetails = (log: AuditLog) => {
    setSelectedLog(log);
    setDetailsOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(10)].map((_, i) => (
          <div 
            key={i} 
            className="h-16 bg-gradient-to-r from-muted/50 to-muted/30 animate-pulse rounded-xl"
            style={{ animationDelay: `${i * 50}ms` }}
          />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="inline-flex items-center justify-center p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 mb-4">
          <Info className="h-10 w-10 text-primary/60" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No audit logs found</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          No records found matching the selected filters. Try adjusting your search criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Table with enhanced styling */}
      <div className="border border-border/50 rounded-xl overflow-hidden bg-card/50 backdrop-blur-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-border/50">
              <TableHead className="w-[40px]"></TableHead>
              <TableHead className="font-semibold">Action</TableHead>
              <TableHead className="font-semibold">User</TableHead>
              <TableHead className="font-semibold">Entity</TableHead>
              <TableHead className="font-semibold">IP Address</TableHead>
              <TableHead className="font-semibold">Timestamp</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log, index) => {
              const severity = ACTION_SEVERITY[log.action] || {
                color: 'default',
                icon: Info,
              };
              const SeverityIcon = severity.icon;

              return (
                <TableRow 
                  key={log.id} 
                  className="hover:bg-accent/30 transition-colors border-border/30"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  {/* Severity Icon with gradient background */}
                  <TableCell>
                    <div className={cn(
                      'flex items-center justify-center w-8 h-8 rounded-lg',
                      severity.color === 'destructive' && 'bg-red-500/10',
                      severity.color === 'warning' && 'bg-orange-500/10',
                      severity.color === 'default' && 'bg-muted/50'
                    )}>
                      <SeverityIcon
                        className={cn(
                          'h-4 w-4',
                          severity.color === 'destructive' && 'text-red-500',
                          severity.color === 'warning' && 'text-orange-500',
                          severity.color === 'default' && 'text-muted-foreground'
                        )}
                      />
                    </div>
                  </TableCell>

                  {/* Action */}
                  <TableCell>
                    <div className="space-y-1">
                      <div className="font-medium text-sm">
                        {ACTION_LABELS[log.action] || log.action}
                      </div>
                      <Badge
                        variant={
                          severity.color === 'destructive'
                            ? 'destructive'
                            : 'secondary'
                        }
                        className="text-xs"
                      >
                        {log.action}
                      </Badge>
                    </div>
                  </TableCell>

                  {/* User */}
                  <TableCell>
                    <div className="text-sm">
                      {log.user_email || (
                        <span className="text-muted-foreground">System</span>
                      )}
                    </div>
                  </TableCell>

                  {/* Entity */}
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm text-muted-foreground">
                        {log.entity_type || '-'}
                      </div>
                      {log.entity_id && (
                        <div className="text-xs text-muted-foreground font-mono">
                          {log.entity_id.slice(0, 8)}...
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {/* IP Address */}
                  <TableCell>
                    <span className="text-sm font-mono">
                      {log.ip_address || '-'}
                    </span>
                  </TableCell>

                  {/* Timestamp */}
                  <TableCell>
                    <div className="text-sm">
                      {format(new Date(log.created_at), 'dd MMM yyyy HH:mm', {
                        locale: enUS,
                      })}
                    </div>
                  </TableCell>

                  {/* Actions */}
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewDetails(log)}
                      className="hover:bg-primary/10 hover:text-primary transition-colors rounded-lg"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination with enhanced styling */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="text-sm text-muted-foreground">
          {total > 0 && (
            <>
              Showing <span className="font-semibold text-foreground">{(page - 1) * pageSize + 1}</span> -{' '}
              <span className="font-semibold text-foreground">
                {Math.min(page * pageSize, total)}
              </span>{' '}
              of <span className="font-semibold text-foreground">{total}</span> records
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(1)}
            disabled={page === 1}
            className="bg-background/50 border-border/50 hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all disabled:opacity-30"
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
            className="bg-background/50 border-border/50 hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="px-3 py-1.5 text-sm font-medium bg-primary/10 text-primary rounded-lg mx-1">
            {page} / {totalPages}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page === totalPages}
            className="bg-background/50 border-border/50 hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(totalPages)}
            disabled={page === totalPages}
            className="bg-background/50 border-border/50 hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all disabled:opacity-30"
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Details Dialog with enhanced styling */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl bg-background/95 backdrop-blur-xl border-border/50">
          <DialogHeader>
            <DialogTitle className="text-xl">Audit Log Details</DialogTitle>
            <DialogDescription>
              Detailed information about this activity
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-5">
              {/* Action */}
              <div className="p-4 rounded-xl bg-muted/30 border border-border/30">
                <div className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                  Action
                </div>
                <div className="flex items-center gap-3">
                  <Badge className="bg-primary/10 text-primary border-primary/20">{selectedLog.action}</Badge>
                  <span className="text-sm font-medium">
                    {ACTION_LABELS[selectedLog.action] || selectedLog.action}
                  </span>
                </div>
              </div>

              {/* User */}
              <div className="p-4 rounded-xl bg-muted/30 border border-border/30">
                <div className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                  User
                </div>
                <div className="text-sm font-medium">
                  {selectedLog.user_email || 'System'}
                  {selectedLog.user_id && (
                    <div className="text-xs text-muted-foreground font-mono mt-1 bg-muted/50 px-2 py-1 rounded inline-block">
                      {selectedLog.user_id}
                    </div>
                  )}
                </div>
              </div>

              {/* Entity */}
              {(selectedLog.entity_type || selectedLog.entity_id) && (
                <div className="p-4 rounded-xl bg-muted/30 border border-border/30">
                  <div className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                    Entity
                  </div>
                  <div className="text-sm">
                    <span className="font-medium">{selectedLog.entity_type}</span>
                    {selectedLog.entity_id && (
                      <div className="text-xs text-muted-foreground font-mono mt-1 bg-muted/50 px-2 py-1 rounded inline-block">
                        {selectedLog.entity_id}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* IP & User Agent */}
              <div className="p-4 rounded-xl bg-muted/30 border border-border/30">
                <div className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                  Connection Info
                </div>
                <div className="text-sm space-y-2">
                  <div className="font-mono bg-muted/50 px-2 py-1 rounded inline-block">{selectedLog.ip_address || '-'}</div>
                  {selectedLog.user_agent && (
                    <div className="text-xs text-muted-foreground break-all bg-muted/30 p-2 rounded-lg">
                      {selectedLog.user_agent}
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              {selectedLog.metadata && (
                <div className="p-4 rounded-xl bg-muted/30 border border-border/30">
                  <div className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                    Metadata
                  </div>
                  <pre className="text-xs bg-background/50 p-3 rounded-lg overflow-auto max-h-48 border border-border/30">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}

              {/* Timestamp */}
              <div className="p-4 rounded-xl bg-muted/30 border border-border/30">
                <div className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                  Timestamp
                </div>
                <div className="text-sm font-medium">
                  {format(
                    new Date(selectedLog.created_at),
                    'dd MMMM yyyy HH:mm:ss',
                    { locale: enUS }
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
