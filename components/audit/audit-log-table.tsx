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
          <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-12">
        <Info className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No audit logs found</h3>
        <p className="text-sm text-muted-foreground">
          No records found matching the selected filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]"></TableHead>
              <TableHead>Action</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Timestamp</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log) => {
              const severity = ACTION_SEVERITY[log.action] || {
                color: 'default',
                icon: Info,
              };
              const SeverityIcon = severity.icon;

              return (
                <TableRow key={log.id}>
                  {/* Severity Icon */}
                  <TableCell>
                    <SeverityIcon
                      className={cn(
                        'h-4 w-4',
                        severity.color === 'destructive' && 'text-destructive',
                        severity.color === 'warning' && 'text-orange-500',
                        severity.color === 'default' && 'text-muted-foreground'
                      )}
                    />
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

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {total > 0 && (
            <>
              Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> -{' '}
              <span className="font-medium">
                {Math.min(page * pageSize, total)}
              </span>{' '}
              of <span className="font-medium">{total}</span> records
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(1)}
            disabled={page === 1}
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="text-sm">
            Page {page} of {totalPages}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page === totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(totalPages)}
            disabled={page === totalPages}
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Audit Log Details</DialogTitle>
            <DialogDescription>
              Detailed information about this activity
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-4">
              {/* Action */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  Action
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{selectedLog.action}</Badge>
                  <span className="text-sm">
                    {ACTION_LABELS[selectedLog.action] || selectedLog.action}
                  </span>
                </div>
              </div>

              {/* User */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  User
                </div>
                <div className="text-sm">
                  {selectedLog.user_email || 'System'}
                  {selectedLog.user_id && (
                    <div className="text-xs text-muted-foreground font-mono mt-1">
                      ID: {selectedLog.user_id}
                    </div>
                  )}
                </div>
              </div>

              {/* Entity */}
              {(selectedLog.entity_type || selectedLog.entity_id) && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Entity
                  </div>
                  <div className="text-sm">
                    <div>Type: {selectedLog.entity_type}</div>
                    {selectedLog.entity_id && (
                      <div className="text-xs text-muted-foreground font-mono mt-1">
                        ID: {selectedLog.entity_id}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* IP & User Agent */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  Connection Info
                </div>
                <div className="text-sm space-y-1">
                  <div className="font-mono">{selectedLog.ip_address || '-'}</div>
                  {selectedLog.user_agent && (
                    <div className="text-xs text-muted-foreground break-all">
                      {selectedLog.user_agent}
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              {selectedLog.metadata && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Metadata
                  </div>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-auto max-h-48">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}

              {/* Timestamp */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  Timestamp
                </div>
                <div className="text-sm">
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
