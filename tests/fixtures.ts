/**
 * Test Fixtures
 * 
 * Reusable test data for all test files.
 * Provides consistent mock data across tests.
 * 
 * @module tests/fixtures
 */

import type { DocumentChunk, ChunkMetadata, VectorSearchResult } from '@/lib/ai/vector/types';

// ============================================================================
// DOCUMENT CHUNK FIXTURES
// ============================================================================

/**
 * Sample chunk metadata
 */
export const sampleChunkMetadata: ChunkMetadata = {
  category: 'RETURNS',
  keywords: ['return', 'refund', 'policy'],
  hasPricingInfo: false,
  hasZoneInfo: false,
  hasLegalInfo: true,
  hasTableData: false,
  language: 'en',
  importanceScore: 0.8,
  serviceTypes: [],
};

/**
 * Sample document chunks for testing
 */
export const sampleChunks: DocumentChunk[] = [
  {
    id: 'chunk-001',
    documentId: 'service-guide-2024',
    documentName: 'FedEx Service Guide 2024',
    pageNumber: 179,
    sectionName: 'Return Policy',
    content: 'For shipments returned from international points to the U.S., return charges and fees will be assessed to the original shipper, along with the original charges and fees.',
    contentType: 'TEXT',
    tokenCount: 42,
    sequenceNumber: 1,
    parentChunkId: undefined,
    metadata: sampleChunkMetadata,
    embedding: undefined,
    createdAt: new Date('2024-01-15'),
  },
  {
    id: 'chunk-002',
    documentId: 'service-guide-2024',
    documentName: 'FedEx Service Guide 2024',
    pageNumber: 171,
    sectionName: 'Duties and Taxes',
    content: 'Duties and taxes are assessed by customs officials and must be paid by the recipient or shipper as specified.',
    contentType: 'TEXT',
    tokenCount: 28,
    sequenceNumber: 2,
    parentChunkId: undefined,
    metadata: { ...sampleChunkMetadata, category: 'DUTIES_TAXES', hasPricingInfo: true },
    embedding: undefined,
    createdAt: new Date('2024-01-15'),
  },
  {
    id: 'chunk-003',
    documentId: 'service-guide-2024',
    documentName: 'FedEx Service Guide 2024',
    pageNumber: 175,
    sectionName: 'Prohibited Items',
    content: 'You are prohibited from tendering the following items: explosives, firearms, ammunition, illegal drugs, and hazardous materials without proper documentation.',
    contentType: 'LIST',
    tokenCount: 35,
    sequenceNumber: 3,
    parentChunkId: undefined,
    metadata: { ...sampleChunkMetadata, category: 'PROHIBITED_ITEMS', hasLegalInfo: true },
    embedding: undefined,
    createdAt: new Date('2024-01-15'),
  },
];

// ============================================================================
// SEARCH RESULT FIXTURES
// ============================================================================

/**
 * Sample vector search results
 */
export const sampleSearchResults: VectorSearchResult[] = [
  {
    chunk: sampleChunks[0],
    similarity: 0.89,
    rank: 1,
    maskedContent: 'For shipments returned from international points to the U.S., return charges and fees will be assessed to the original shipper...',
  },
  {
    chunk: sampleChunks[1],
    similarity: 0.75,
    rank: 2,
    maskedContent: 'Duties and taxes are assessed by customs officials...',
  },
];

// ============================================================================
// TICKET FIXTURES
// ============================================================================

/**
 * Sample tickets for testing various scenarios
 */
export const sampleTickets = {
  // Happy path: Simple policy inquiry
  policyInquiry: {
    id: 'ticket-001',
    customer_name: 'Alice Turner',
    customer_email: 'alice@example.com',
    message_text: 'What is your return policy for damaged items shipped internationally?',
    status: 'open',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
  },
  
  // With order ID: Tracking lookup
  trackingLookup: {
    id: 'ticket-002',
    customer_name: 'Bob Smith',
    customer_email: 'bob@example.com',
    message_text: 'Where is my order ORD-123456? It has been 5 days since shipment.',
    status: 'open',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
  },
  
  // Angry customer: Complaint
  angryComplaint: {
    id: 'ticket-003',
    customer_name: 'Carol Davis',
    customer_email: 'carol@example.com',
    message_text: 'This is unacceptable! My package ORD-789012 arrived completely destroyed! I want a full refund NOW!',
    status: 'open',
    ai_sentiment: 'angry',
    ai_priority: 'urgent',
  },
  
  // Pricing inquiry
  pricingInquiry: {
    id: 'ticket-004',
    customer_name: 'David Lee',
    customer_email: 'david@example.com',
    message_text: 'How much does it cost to ship a 15kg package to Zone 5? Are there any surcharges?',
    status: 'open',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
  },
  
  // Complex multi-issue
  complexIssue: {
    id: 'ticket-005',
    customer_name: 'Emma Wilson',
    customer_email: 'emma@example.com',
    message_text: 'My order ORD-345678 is delayed by 10 days, the tracking shows no updates, I need to know the current location, when it will arrive, and what compensation I can get. Also, can I redirect it to a different address?',
    status: 'open',
    ai_sentiment: 'angry',
    ai_priority: 'urgent',
  },
  
  // Short query
  shortQuery: {
    id: 'ticket-006',
    customer_name: 'Frank Brown',
    customer_email: 'frank@example.com',
    message_text: 'refund policy?',
    status: 'open',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
  },
  
  // Edge case: Empty fields
  emptyMessage: {
    id: 'ticket-007',
    customer_name: '',
    customer_email: '',
    message_text: '',
    status: 'open',
    ai_sentiment: null,
    ai_priority: null,
  },
  
  // Edge case: Special characters
  specialChars: {
    id: 'ticket-008',
    customer_name: 'José García',
    customer_email: 'jose@example.com',
    message_text: 'Où est mon colis? 我的包裹在哪里? Order #ABC-123 & tracking "456"',
    status: 'open',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
  },
};

// ============================================================================
// ORDER FIXTURES
// ============================================================================

/**
 * Sample orders for testing
 */
export const sampleOrders = {
  delivered: {
    orderId: 'ORD-123456',
    status: 'DELIVERED',
    trackingNumber: 'TRK-ABC123',
    estimatedDelivery: new Date('2024-01-10'),
    actualDelivery: new Date('2024-01-10'),
    isDelayed: false,
  },
  
  inTransit: {
    orderId: 'ORD-234567',
    status: 'IN_TRANSIT',
    trackingNumber: 'TRK-DEF456',
    estimatedDelivery: new Date('2024-01-15'),
    actualDelivery: null,
    isDelayed: false,
  },
  
  delayed: {
    orderId: 'ORD-345678',
    status: 'IN_TRANSIT',
    trackingNumber: 'TRK-GHI789',
    estimatedDelivery: new Date('2024-01-05'),
    actualDelivery: null,
    isDelayed: true,
    delayDays: 10,
  },
  
  lost: {
    orderId: 'ORD-456789',
    status: 'LOST',
    trackingNumber: 'TRK-JKL012',
    estimatedDelivery: new Date('2024-01-01'),
    actualDelivery: null,
    isDelayed: true,
  },
};

// ============================================================================
// EMBEDDING FIXTURES
// ============================================================================

/**
 * Sample embeddings (truncated for testing)
 */
export const sampleEmbedding = new Array(1536).fill(0).map((_, i) => Math.sin(i) * 0.1);

/**
 * Mock embedding response
 */
export const mockEmbeddingResponse = {
  embedding: sampleEmbedding,
  tokenCount: 15,
  model: 'text-embedding-3-small',
};
