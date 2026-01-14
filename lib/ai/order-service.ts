/**
 * Order Service Module - Supabase Integration
 * 
 * This module handles order data retrieval from Supabase.
 * It's the "Retrieval" step in Retrieval-Augmented Generation (RAG).
 * 
 * ARCHITECTURE:
 * - Queries Supabase orders table for real order data
 * - Provides structured order information for AI context
 * - Maps database rows to OrderData interface
 * 
 * INTEGRATION:
 * - Called by RAG pipeline after entity extraction
 * - Provides order context to AI for accurate responses
 * - Supports batch lookups for multiple order IDs
 * 
 * @see lib/ai/services.ts - RAG pipeline that uses this
 * @see lib/ai/entity-extractor.ts - Extracts order IDs for lookup
 */

import { z } from 'zod';
import { supabaseAdmin } from '@/lib/db/supabase';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Possible order statuses in the logistics system
 */
export type OrderStatus = 
  | 'PENDING'           // Order placed, not yet processed
  | 'PROCESSING'        // Being prepared for shipment
  | 'SHIPPED'           // Handed to carrier
  | 'IN_TRANSIT'        // In transit to destination
  | 'OUT_FOR_DELIVERY'  // Out for final delivery
  | 'DELIVERED'         // Successfully delivered
  | 'DELAYED'           // Experiencing delays
  | 'LOST'              // Package lost or missing
  | 'RETURNED'          // Returned to sender
  | 'CANCELLED';        // Order cancelled

/**
 * Order urgency level (for priority routing)
 */
export type OrderUrgency = 
  | 'SAME_DAY'          // Must be delivered today
  | 'EXPRESS'           // 1-2 day delivery
  | 'STANDARD'          // 3-5 day delivery
  | 'ECONOMY';          // 5+ day delivery

/**
 * Single tracking history event
 */
export interface TrackingEvent {
  timestamp: Date;
  status: string;
  location: string;
  description: string;
}

/**
 * Complete order data structure
 * This is what the RAG system uses for context
 */
export interface OrderData {
  // Core identifiers
  orderId: string;
  trackingNumber: string | null;
  
  // Status information
  status: OrderStatus;
  statusDescription: string;
  lastStatusUpdate?: Date;
  
  // Customer information
  customerName: string;
  customerEmail?: string;
  deliveryAddress?: string;
  
  // Delivery timeline
  orderDate: Date;
  estimatedDelivery: Date | null;
  actualDelivery: Date | null;
  
  // Delay tracking
  isDelayed: boolean;
  delayDays: number;
  delayReason: string | null;
  
  // Logistics details
  carrier: string;
  urgency: OrderUrgency;
  packageCount?: number;
  trackingHistory?: TrackingEvent[];
  
  // Financial
  orderTotal?: number;
  currency?: string;
  
  // Metadata
  lastRetrievedAt?: Date;
  dataSource?: 'DATABASE' | 'MOCK';
}

/**
 * Result of an order lookup operation
 * Includes success/error status and timing metrics
 */
export interface OrderLookupResult {
  success: boolean;
  order: OrderData | null;
  error: string | null;
  lookupTimeMs: number;
}

/**
 * Summary of order status with problem severity
 * Used for priority detection in the RAG system
 */
export interface OrderStatusSummary {
  orderId: string;
  status: OrderStatus;
  isProblematic: boolean;
  problemSeverity: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  summaryText: string;
  actionRequired: boolean;
  suggestedAction: string | null;
}

// ============================================================================
// DATABASE MAPPING FUNCTIONS
// ============================================================================

/**
 * Map Supabase row to OrderData interface
 */
function mapDbRowToOrder(row: any): OrderData {
  return {
    orderId: row.order_id,
    trackingNumber: row.tracking_number,
    status: (row.status?.toUpperCase() || 'PROCESSING') as OrderStatus,
    statusDescription: row.status_description || 'Order in progress',
    lastStatusUpdate: new Date(),
    customerName: row.customer_name || 'Customer',
    customerEmail: row.customer_email || undefined,
    deliveryAddress: row.delivery_address || undefined,
    orderDate: row.order_date ? new Date(row.order_date) : new Date(),
    estimatedDelivery: row.estimated_delivery ? new Date(row.estimated_delivery) : null,
    actualDelivery: row.actual_delivery ? new Date(row.actual_delivery) : null,
    isDelayed: row.is_delayed || false,
    delayDays: row.delay_days || 0,
    delayReason: row.delay_reason,
    carrier: row.carrier || 'Nova Kargo',
    urgency: (row.urgency?.toUpperCase() || 'STANDARD') as OrderUrgency,
    packageCount: row.package_count || 1,
    orderTotal: row.order_total || undefined,
    currency: row.currency || 'TRY',
    trackingHistory: [],
    lastRetrievedAt: new Date(),
    dataSource: 'DATABASE',
  };
}

/**
 * Get human-readable status description
 */
function getStatusDescription(status: OrderStatus): string {
  const descriptions: Record<OrderStatus, string> = {
    PENDING: 'Order received, awaiting processing',
    PROCESSING: 'Order being prepared',
    SHIPPED: 'Package handed to carrier',
    IN_TRANSIT: 'Package in transit',
    OUT_FOR_DELIVERY: 'Out for delivery today',
    DELIVERED: 'Successfully delivered',
    DELAYED: 'Delivery delayed',
    LOST: 'Package lost - under investigation',
    RETURNED: 'Package returned',
    CANCELLED: 'Order cancelled',
  };
  return descriptions[status] || 'Status unknown';
}

// ============================================================================
// CORE SERVICE FUNCTIONS
// ============================================================================

/**
 * Look up an order by its ID from Supabase
 * 
 * This is the primary "Retrieval" function in the RAG pipeline.
 * Queries the orders table and returns structured order data.
 * 
 * @param orderId - The order ID to look up (normalized format)
 * @returns OrderLookupResult with order data or error
 * 
 * @example
 * const result = await lookupOrder("ORD-12345");
 * if (result.success) {
 *   console.log(result.order?.status); // "IN_TRANSIT"
 * }
 */
export async function lookupOrder(orderId: string): Promise<OrderLookupResult> {
  const startTime = performance.now();
  
  try {
    // Normalize order ID (uppercase, alphanumeric + dashes only)
    const normalizedId = orderId.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    
    console.log('[lookupOrder] Looking up order:', normalizedId);
    
    // Query Supabase orders table using admin client (bypasses RLS)
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('order_id', normalizedId)
      .single();

    console.log('[lookupOrder] Query result:', { data: data ? 'found' : 'null', error: error?.message || 'none' });

    if (error) {
      // Order not found in database
      if (error.code === 'PGRST116') {
        return {
          success: false,
          order: null,
          error: `Order ${normalizedId} not found`,
          lookupTimeMs: performance.now() - startTime,
        };
      }
      
      // Other database errors
      throw error;
    }

    // Map database row to OrderData interface
    const order = mapDbRowToOrder(data);

    return {
      success: true,
      order,
      error: null,
      lookupTimeMs: performance.now() - startTime,
    };
    
  } catch (error: any) {
    return {
      success: false,
      order: null,
      error: error.message || 'Failed to lookup order',
      lookupTimeMs: performance.now() - startTime,
    };
  }
}

/**
 * Look up multiple orders at once
 * 
 * @param orderIds - Array of order IDs to look up
 * @returns Map of order ID to lookup result
 */
export async function lookupOrders(orderIds: string[]): Promise<Map<string, OrderLookupResult>> {
  const results = new Map<string, OrderLookupResult>();
  
  // Process in parallel with Promise.all
  const lookups = await Promise.all(
    orderIds.map(async (id) => ({
      id,
      result: await lookupOrder(id),
    }))
  );
  
  for (const { id, result } of lookups) {
    results.set(id, result);
  }
  
  return results;
}

/**
 * Get a summary of order status with problem severity
 * 
 * This is used for priority detection - even polite messages
 * about LOST or heavily DELAYED orders should be escalated.
 * 
 * @param order - The order data to analyze
 * @returns OrderStatusSummary with severity classification
 */
export function getOrderStatusSummary(order: OrderData): OrderStatusSummary {
  let isProblematic = false;
  let problemSeverity: OrderStatusSummary['problemSeverity'] = 'NONE';
  let summaryText = '';
  let actionRequired = false;
  let suggestedAction: string | null = null;

  // Analyze status and delays
  switch (order.status) {
    case 'LOST':
      isProblematic = true;
      problemSeverity = 'CRITICAL';
      summaryText = 'Package lost. Urgent action required.';
      actionRequired = true;
      suggestedAction = 'Contact customer immediately and initiate refund/resend process.';
      break;
      
    case 'DELAYED':
      isProblematic = true;
      if (order.delayDays >= 7) {
        problemSeverity = 'CRITICAL';
        summaryText = `Delivery delayed ${order.delayDays} days. Critical situation.`;
        actionRequired = true;
        suggestedAction = 'Prioritize investigation and update customer.';
      } else if (order.delayDays >= 3) {
        problemSeverity = 'HIGH';
        summaryText = `Delivery delayed ${order.delayDays} days.`;
        actionRequired = true;
        suggestedAction = 'Investigate delay reason and update estimated delivery.';
      } else {
        problemSeverity = 'MEDIUM';
        summaryText = `Delivery delayed ${order.delayDays} days. Monitoring.`;
        actionRequired = false;
        suggestedAction = 'Continue monitoring status.';
      }
      break;
      
    case 'RETURNED':
      isProblematic = true;
      problemSeverity = 'HIGH';
      summaryText = 'Package returned. Customer notification required.';
      actionRequired = true;
      suggestedAction = 'Determine return reason and initiate resend or refund.';
      break;
      
    case 'CANCELLED':
      isProblematic = false;
      problemSeverity = 'LOW';
      summaryText = 'Order cancelled.';
      actionRequired = false;
      suggestedAction = null;
      break;
      
    case 'DELIVERED':
      isProblematic = false;
      problemSeverity = 'NONE';
      summaryText = 'Order successfully delivered.';
      actionRequired = false;
      suggestedAction = null;
      break;
      
    case 'OUT_FOR_DELIVERY':
      isProblematic = false;
      problemSeverity = 'NONE';
      summaryText = 'Out for delivery, arriving today.';
      actionRequired = false;
      suggestedAction = null;
      break;
      
    case 'IN_TRANSIT':
      // Check if it's taking longer than expected
      if (order.estimatedDelivery && new Date() > order.estimatedDelivery) {
        isProblematic = true;
        problemSeverity = 'MEDIUM';
        summaryText = 'Package in transit but past estimated delivery.';
        actionRequired = false;
        suggestedAction = 'Request status update.';
      } else {
        isProblematic = false;
        problemSeverity = 'NONE';
        summaryText = 'Package in normal transit.';
        actionRequired = false;
        suggestedAction = null;
      }
      break;
      
    default:
      isProblematic = false;
      problemSeverity = 'NONE';
      summaryText = `Order status: ${order.statusDescription}`;
      actionRequired = false;
      suggestedAction = null;
  }

  return {
    orderId: order.orderId,
    status: order.status,
    isProblematic,
    problemSeverity,
    summaryText,
    actionRequired,
    suggestedAction,
  };
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

export const OrderStatusSchema = z.enum([
  'PENDING', 'PROCESSING', 'SHIPPED', 'IN_TRANSIT', 
  'OUT_FOR_DELIVERY', 'DELIVERED', 'DELAYED', 'LOST', 
  'RETURNED', 'CANCELLED'
]);

export const OrderDataSchema = z.object({
  orderId: z.string(),
  trackingNumber: z.string().nullable(),
  status: OrderStatusSchema,
  statusDescription: z.string(),
  lastStatusUpdate: z.date(),
  customerName: z.string(),
  isDelayed: z.boolean(),
  delayDays: z.number(),
  delayReason: z.string().nullable(),
});

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format order data for logging
 */
export function formatOrderSummary(order: OrderData): string {
  const lines = [
    `📦 Order Summary: ${order.orderId}`,
    `├─ Status: ${order.status} (${order.statusDescription})`,
    `├─ Tracking: ${order.trackingNumber || 'N/A'}`,
    `├─ Customer: ${order.customerName}`,
    `├─ Delayed: ${order.isDelayed ? `Yes (${order.delayDays} days)` : 'No'}`,
    `├─ Estimated Delivery: ${order.estimatedDelivery?.toLocaleDateString('en-US') || 'N/A'}`,
    `└─ Data Source: ${order.dataSource}`,
  ];
  return lines.join('\n');
}

/**
 * Check if an order requires urgent attention
 */
export function isUrgentOrder(order: OrderData): boolean {
  return (
    order.status === 'LOST' ||
    (order.status === 'DELAYED' && order.delayDays >= 5) ||
    (order.isDelayed && order.urgency === 'SAME_DAY')
  );
}
