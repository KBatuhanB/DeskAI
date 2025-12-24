/**
 * Export Service
 * 
 * Secure data export functionality for CSV and PDF formats.
 * Implements proper sanitization and security measures.
 * 
 * @module lib/services/export-service
 */

import { 
  ExportConfig, 
  ExportColumn, 
  ExportResult,
  DashboardFilters 
} from '@/types/dashboard';
import { Ticket } from '@/types/ticket';
import { escapeHtml, sanitizeInput } from '@/lib/utils/sanitize';
import { createLogger } from '@/lib/utils/logger';
import { format } from 'date-fns';

const logger = createLogger('ExportService');

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Maximum records per export (security limit)
 */
const MAX_EXPORT_RECORDS = 10000;

/**
 * Default ticket export columns
 */
export const DEFAULT_TICKET_COLUMNS: ExportColumn[] = [
  { key: 'id', header: 'ID', width: 80 },
  { key: 'customer_name', header: 'Customer Name', width: 120 },
  { key: 'customer_email', header: 'Email', width: 150 },
  { key: 'message_text', header: 'Message', width: 250 },
  { key: 'status', header: 'Status', width: 80 },
  { key: 'ai_sentiment', header: 'Sentiment', width: 80 },
  { key: 'ai_priority', header: 'Priority', width: 80 },
  { 
    key: 'created_at', 
    header: 'Created At', 
    width: 120,
    formatter: (value) => formatDate(value as string),
  },
  { 
    key: 'resolved_at', 
    header: 'Resolved At', 
    width: 120,
    formatter: (value) => value ? formatDate(value as string) : '-',
  },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  try {
    return format(new Date(dateString), 'dd/MM/yyyy HH:mm');
  } catch {
    return dateString;
  }
}

/**
 * Sanitize value for CSV export
 * Prevents CSV injection attacks
 */
function sanitizeCSVValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  let stringValue = String(value);

  // Remove or escape dangerous characters that could be interpreted as formulas
  // CSV injection prevention: escape leading =, +, -, @, tab, carriage return
  if (/^[=+\-@\t\r]/.test(stringValue)) {
    stringValue = `'${stringValue}`;
  }

  // Escape double quotes by doubling them
  stringValue = stringValue.replace(/"/g, '""');

  // Wrap in quotes if contains comma, newline, or quotes
  if (/[,\n\r"]/.test(stringValue)) {
    stringValue = `"${stringValue}"`;
  }

  return stringValue;
}

/**
 * Sanitize value for PDF export
 */
function sanitizePDFValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '-';
  }

  // Truncate long text for PDF display
  let stringValue = String(value);
  if (stringValue.length > 100) {
    stringValue = stringValue.substring(0, 97) + '...';
  }

  return escapeHtml(stringValue);
}

/**
 * Generate safe filename
 */
function generateFilename(baseName: string, extension: string): string {
  // Sanitize filename - remove unsafe characters
  const safeName = baseName
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .substring(0, 50);
  
  const timestamp = format(new Date(), 'yyyyMMdd_HHmmss');
  return `${safeName}_${timestamp}.${extension}`;
}

// ============================================================================
// CSV EXPORT
// ============================================================================

/**
 * Export data to CSV format
 * 
 * @param data - Array of records to export
 * @param columns - Column definitions
 * @param config - Export configuration
 * @returns Export result with success status
 */
export function exportToCSV<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn[],
  config: ExportConfig
): ExportResult {
  try {
    logger.info('Starting CSV export', { recordCount: data.length });

    // Security check: limit records
    if (data.length > MAX_EXPORT_RECORDS) {
      logger.warn('Export limit exceeded', { 
        requested: data.length, 
        limit: MAX_EXPORT_RECORDS 
      });
      return {
        success: false,
        error: `Export limit exceeded. Maximum ${MAX_EXPORT_RECORDS} records allowed.`,
      };
    }

    // Build CSV header
    const headerRow = columns
      .map(col => sanitizeCSVValue(col.header))
      .join(',');

    // Build CSV rows
    const dataRows = data.map(record => {
      return columns.map(col => {
        const value = record[col.key];
        const formattedValue = col.formatter 
          ? col.formatter(value) 
          : value;
        return sanitizeCSVValue(formattedValue);
      }).join(',');
    });

    // Combine header and data
    const csvContent = [headerRow, ...dataRows].join('\n');

    // Add BOM for Excel UTF-8 compatibility
    const bom = '\uFEFF';
    const blob = new Blob([bom + csvContent], { 
      type: 'text/csv;charset=utf-8;' 
    });

    // Generate filename and trigger download
    const filename = generateFilename(config.filename, 'csv');
    downloadBlob(blob, filename);

    logger.info('CSV export completed', { filename, recordCount: data.length });

    return {
      success: true,
      filename,
      recordCount: data.length,
    };
  } catch (error) {
    logger.error('CSV export failed', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'CSV export failed',
    };
  }
}

// ============================================================================
// PDF EXPORT
// ============================================================================

/**
 * Export data to PDF format
 * 
 * @param data - Array of records to export
 * @param columns - Column definitions
 * @param config - Export configuration
 * @param title - Document title
 * @returns Export result with success status
 */
export async function exportToPDF<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn[],
  config: ExportConfig,
  title: string = 'Export Report'
): Promise<ExportResult> {
  try {
    logger.info('Starting PDF export', { recordCount: data.length });

    // Security check: limit records
    if (data.length > MAX_EXPORT_RECORDS) {
      logger.warn('Export limit exceeded', { 
        requested: data.length, 
        limit: MAX_EXPORT_RECORDS 
      });
      return {
        success: false,
        error: `Export limit exceeded. Maximum ${MAX_EXPORT_RECORDS} records allowed.`,
      };
    }

    // Dynamic import for client-side only
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');

    // Create PDF document
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    // Add title
    const sanitizedTitle = escapeHtml(title);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizedTitle, 14, 15);

    // Add metadata
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text(`Generated: ${format(new Date(), 'dd/MM/yyyy HH:mm:ss')}`, 14, 22);
    doc.text(`Total Records: ${data.length}`, 14, 27);

    // Add filter summary if requested
    if (config.includeFilters && config.dateRange) {
      let filterText = 'Filters: ';
      if (config.dateRange.from) {
        filterText += `From: ${format(config.dateRange.from, 'dd/MM/yyyy')} `;
      }
      if (config.dateRange.to) {
        filterText += `To: ${format(config.dateRange.to, 'dd/MM/yyyy')}`;
      }
      doc.text(filterText, 14, 32);
    }

    // Prepare table data
    const tableHeaders = columns.map(col => col.header);
    const tableData = data.map(record => {
      return columns.map(col => {
        const value = record[col.key];
        const formattedValue = col.formatter 
          ? col.formatter(value) 
          : value;
        return sanitizePDFValue(formattedValue);
      });
    });

    // Add table using autoTable plugin
    autoTable(doc, {
      head: [tableHeaders],
      body: tableData,
      startY: config.includeFilters ? 38 : 33,
      styles: {
        fontSize: 8,
        cellPadding: 2,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [59, 130, 246], // Primary blue
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: columns.reduce((acc, col, index) => {
        if (col.width) {
          acc[index] = { cellWidth: col.width / 3 }; // Convert to mm
        }
        return acc;
      }, {} as Record<number, { cellWidth: number }>),
    });

    // Add page numbers
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Page ${i} of ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    }

    // Generate filename and trigger download
    const filename = generateFilename(config.filename, 'pdf');
    doc.save(filename);

    logger.info('PDF export completed', { filename, recordCount: data.length });

    return {
      success: true,
      filename,
      recordCount: data.length,
    };
  } catch (error) {
    logger.error('PDF export failed', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'PDF export failed',
    };
  }
}

// ============================================================================
// DOWNLOAD HELPER
// ============================================================================

/**
 * Trigger browser download for a blob
 */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  
  // Security: noopener and noreferrer
  link.rel = 'noopener noreferrer';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up blob URL
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// ============================================================================
// TICKET EXPORT HELPERS
// ============================================================================

/**
 * Export tickets to CSV
 */
export function exportTicketsToCSV(
  tickets: Ticket[],
  filters?: DashboardFilters
): ExportResult {
  return exportToCSV(
    tickets as unknown as Record<string, unknown>[],
    DEFAULT_TICKET_COLUMNS,
    {
      format: 'csv',
      filename: 'tickets_export',
      includeFilters: !!filters,
      dateRange: filters?.dateRange,
    }
  );
}

/**
 * Export tickets to PDF
 */
export async function exportTicketsToPDF(
  tickets: Ticket[],
  filters?: DashboardFilters
): Promise<ExportResult> {
  return exportToPDF(
    tickets as unknown as Record<string, unknown>[],
    DEFAULT_TICKET_COLUMNS,
    {
      format: 'pdf',
      filename: 'tickets_export',
      includeFilters: !!filters,
      dateRange: filters?.dateRange,
    },
    'Support Tickets Report'
  );
}

// ============================================================================
// DASHBOARD STATS EXPORT
// ============================================================================

/**
 * Export dashboard statistics summary
 */
export async function exportDashboardStats(
  stats: Record<string, unknown>,
  format: 'csv' | 'pdf'
): Promise<ExportResult> {
  const columns: ExportColumn[] = [
    { key: 'metric', header: 'Metric', width: 150 },
    { key: 'value', header: 'Value', width: 100 },
  ];

  const data = [
    { metric: 'Total Tickets', value: stats.total_tickets },
    { metric: 'Open Tickets', value: stats.open_tickets },
    { metric: 'Closed Today', value: stats.closed_today },
    { metric: 'Urgent Tickets', value: stats.urgent_tickets },
    { metric: 'AI Resolved', value: stats.ai_resolved },
  ];

  if (format === 'csv') {
    return exportToCSV(data, columns, {
      format: 'csv',
      filename: 'dashboard_stats',
    });
  }

  return exportToPDF(data, columns, {
    format: 'pdf',
    filename: 'dashboard_stats',
  }, 'Dashboard Statistics Summary');
}
