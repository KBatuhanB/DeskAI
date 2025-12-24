/**
 * Export Button Component
 * 
 * Dropdown button for exporting dashboard data
 * to CSV or PDF formats.
 * 
 * @component
 */

'use client';

import * as React from 'react';
import { 
  Download, 
  FileSpreadsheet, 
  FileText,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/components/ui/use-toast';
import { 
  exportTicketsToCSV, 
  exportTicketsToPDF,
  exportDashboardStats,
} from '@/lib/services/export-service';
import { Ticket } from '@/types/ticket';
import { DashboardFilters } from '@/types/dashboard';

// ============================================================================
// TYPES
// ============================================================================

export interface ExportButtonProps {
  /** Tickets data to export */
  tickets?: Ticket[];
  /** Dashboard stats to export */
  stats?: Record<string, unknown>;
  /** Current filters applied */
  filters?: DashboardFilters;
  /** Disabled state */
  disabled?: boolean;
  /** Button variant */
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  /** Button size */
  size?: 'default' | 'sm' | 'lg' | 'icon';
  /** Optional className */
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function ExportButton({
  tickets = [],
  stats,
  filters,
  disabled = false,
  variant = 'outline',
  size = 'default',
  className,
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportType, setExportType] = React.useState<string | null>(null);
  const { toast } = useToast();

  // Handle CSV export for tickets
  const handleTicketsCSV = React.useCallback(async () => {
    if (tickets.length === 0) {
      toast({
        title: 'No data to export',
        description: 'There are no tickets matching your current filters.',
        variant: 'destructive',
      });
      return;
    }

    setIsExporting(true);
    setExportType('tickets-csv');

    try {
      const result = exportTicketsToCSV(tickets, filters);
      
      if (result.success) {
        toast({
          title: 'Export successful',
          description: `Exported ${result.recordCount} tickets to ${result.filename}`,
        });
      } else {
        toast({
          title: 'Export failed',
          description: result.error || 'An error occurred during export.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Export failed',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  }, [tickets, filters, toast]);

  // Handle PDF export for tickets
  const handleTicketsPDF = React.useCallback(async () => {
    if (tickets.length === 0) {
      toast({
        title: 'No data to export',
        description: 'There are no tickets matching your current filters.',
        variant: 'destructive',
      });
      return;
    }

    setIsExporting(true);
    setExportType('tickets-pdf');

    try {
      const result = await exportTicketsToPDF(tickets, filters);
      
      if (result.success) {
        toast({
          title: 'Export successful',
          description: `Exported ${result.recordCount} tickets to ${result.filename}`,
        });
      } else {
        toast({
          title: 'Export failed',
          description: result.error || 'An error occurred during export.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Export failed',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  }, [tickets, filters, toast]);

  // Handle stats export
  const handleStatsExport = React.useCallback(async (format: 'csv' | 'pdf') => {
    if (!stats) {
      toast({
        title: 'No data to export',
        description: 'Dashboard statistics are not available.',
        variant: 'destructive',
      });
      return;
    }

    setIsExporting(true);
    setExportType(`stats-${format}`);

    try {
      const result = await exportDashboardStats(stats, format);
      
      if (result.success) {
        toast({
          title: 'Export successful',
          description: `Dashboard statistics exported to ${result.filename}`,
        });
      } else {
        toast({
          title: 'Export failed',
          description: result.error || 'An error occurred during export.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Export failed',
        description: 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  }, [stats, toast]);

  const isDisabled = disabled || isExporting;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant={variant} 
          size={size} 
          disabled={isDisabled}
          className={className}
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-2" />
          )}
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {/* Tickets export */}
        <DropdownMenuLabel>Tickets ({tickets.length})</DropdownMenuLabel>
        <DropdownMenuItem 
          onClick={handleTicketsCSV}
          disabled={isExporting || tickets.length === 0}
        >
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Export as CSV
          {exportType === 'tickets-csv' && (
            <Loader2 className="h-3 w-3 ml-auto animate-spin" />
          )}
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={handleTicketsPDF}
          disabled={isExporting || tickets.length === 0}
        >
          <FileText className="h-4 w-4 mr-2" />
          Export as PDF
          {exportType === 'tickets-pdf' && (
            <Loader2 className="h-3 w-3 ml-auto animate-spin" />
          )}
        </DropdownMenuItem>

        {/* Stats export */}
        {stats && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Dashboard Stats</DropdownMenuLabel>
            <DropdownMenuItem 
              onClick={() => handleStatsExport('csv')}
              disabled={isExporting}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Stats as CSV
              {exportType === 'stats-csv' && (
                <Loader2 className="h-3 w-3 ml-auto animate-spin" />
              )}
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => handleStatsExport('pdf')}
              disabled={isExporting}
            >
              <FileText className="h-4 w-4 mr-2" />
              Stats as PDF
              {exportType === 'stats-pdf' && (
                <Loader2 className="h-3 w-3 ml-auto animate-spin" />
              )}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ExportButton;
