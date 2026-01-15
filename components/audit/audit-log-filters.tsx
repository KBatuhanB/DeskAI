/**
 * Audit Log Filters Component
 * 
 * Audit log'ları filtrelemek için kullanılan form component'i.
 * Action, user, entity type, tarih aralığı ve keyword search destekler.
 * 
 * @component
 */

'use client';

import { useState, useEffect } from 'react';
import { Search, X, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AuditAction } from '@/types/audit';

/**
 * Tüm audit action'ları
 */
const AUDIT_ACTIONS: { value: AuditAction; label: string }[] = [
  { value: 'LOGIN_SUCCESS', label: 'Login Success' },
  { value: 'LOGOUT', label: 'Logout' },
  { value: 'LOGIN_FAILED', label: 'Login Failed' },
  { value: 'USER_CREATED', label: 'User Created' },
  { value: 'USER_UPDATED', label: 'User Updated' },
  { value: 'USER_DELETED', label: 'User Deleted' },
  { value: 'USER_ROLE_CHANGED', label: 'Role Changed' },
  { value: 'USER_PASSWORD_CHANGED', label: 'Password Changed' },
  { value: 'PASSWORD_RESET_REQUESTED', label: 'Password Reset Requested' },
  { value: 'PASSWORD_RESET_COMPLETED', label: 'Password Reset Completed' },
  { value: 'TICKET_CREATED', label: 'Ticket Created' },
  { value: 'TICKET_UPDATED', label: 'Ticket Updated' },
  { value: 'TICKET_DELETED', label: 'Ticket Deleted' },
  { value: 'TICKET_STATUS_CHANGED', label: 'Ticket Status Changed' },
  { value: 'SETTINGS_UPDATED', label: 'Settings Updated' },
];

/**
 * Entity type'lar
 */
const ENTITY_TYPES = [
  { value: 'user', label: 'User' },
  { value: 'ticket', label: 'Ticket' },
  { value: 'auth', label: 'Authentication' },
  { value: 'settings', label: 'Settings' },
];

interface AuditLogFiltersProps {
  filters: {
    action?: AuditAction;
    userId?: string;
    entityType?: string;
    dateFrom?: string;
    dateTo?: string;
    searchQuery?: string;
  };
  onFiltersChange: (filters: AuditLogFiltersProps['filters']) => void;
  onReset: () => void;
}

export function AuditLogFilters({
  filters,
  onFiltersChange,
  onReset,
}: AuditLogFiltersProps) {
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleApply = () => {
    onFiltersChange(localFilters);
  };

  const handleReset = () => {
    setLocalFilters({});
    onReset();
  };

  const hasActiveFilters =
    localFilters.action ||
    localFilters.userId ||
    localFilters.entityType ||
    localFilters.dateFrom ||
    localFilters.dateTo ||
    localFilters.searchQuery;

  return (
    <div className="space-y-4">
      {/* Search Query */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="search">Search</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Search user, IP, entity..."
              className="pl-9"
              value={localFilters.searchQuery || ''}
              onChange={(e) =>
                setLocalFilters({ ...localFilters, searchQuery: e.target.value })
              }
            />
          </div>
        </div>

        {/* Action Filter */}
        <div className="space-y-2">
          <Label htmlFor="action">Action</Label>
          <Select
            value={localFilters.action || 'all'}
            onValueChange={(value) =>
              setLocalFilters({
                ...localFilters,
                action: value === 'all' ? undefined : (value as AuditAction),
              })
            }
          >
            <SelectTrigger id="action">
              <SelectValue placeholder="All actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              {AUDIT_ACTIONS.map((action) => (
                <SelectItem key={action.value} value={action.value}>
                  {action.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Entity Type Filter */}
        <div className="space-y-2">
          <Label htmlFor="entityType">Entity Type</Label>
          <Select
            value={localFilters.entityType || 'all'}
            onValueChange={(value) =>
              setLocalFilters({
                ...localFilters,
                entityType: value === 'all' ? undefined : value,
              })
            }
          >
            <SelectTrigger id="entityType">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {ENTITY_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Date From */}
        <div className="space-y-2">
          <Label htmlFor="dateFrom">Start Date</Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="dateFrom"
              type="datetime-local"
              className="pl-9"
              value={localFilters.dateFrom || ''}
              onChange={(e) =>
                setLocalFilters({ ...localFilters, dateFrom: e.target.value })
              }
            />
          </div>
        </div>

        {/* Date To */}
        <div className="space-y-2">
          <Label htmlFor="dateTo">End Date</Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="dateTo"
              type="datetime-local"
              className="pl-9"
              value={localFilters.dateTo || ''}
              onChange={(e) =>
                setLocalFilters({ ...localFilters, dateTo: e.target.value })
              }
            />
          </div>
        </div>

        {/* User ID (Hidden - for future use) */}
        {/* <div className="space-y-2">
          <Label htmlFor="userId">User ID</Label>
          <Input
            id="userId"
            placeholder="User UUID..."
            value={localFilters.userId || ''}
            onChange={(e) =>
              setLocalFilters({ ...localFilters, userId: e.target.value })
            }
          />
        </div> */}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <Button onClick={handleApply} size="sm">
          <Search className="h-4 w-4 mr-2" />
          Filter
        </Button>
        {hasActiveFilters && (
          <Button onClick={handleReset} variant="outline" size="sm">
            <X className="h-4 w-4 mr-2" />
            Clear
          </Button>
        )}
        {hasActiveFilters && (
          <span className="text-sm text-muted-foreground ml-2">
            {Object.keys(localFilters).filter((k) => localFilters[k as keyof typeof localFilters]).length}{' '}
            active filter(s)
          </span>
        )}
      </div>
    </div>
  );
}
