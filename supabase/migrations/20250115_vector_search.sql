-- ============================================================================
-- SUPABASE MIGRATION: Vector Search Support for Hybrid RAG
-- ============================================================================
-- 
-- This migration enables vector similarity search for the NovaLogistics
-- knowledge base using pgvector extension. Used for semantic search of
-- policies, pricing, procedures, and zone information.
--
-- Prerequisites:
-- - Supabase project with PostgreSQL 15+
-- - Sufficient storage for embeddings (~6KB per chunk with 1536 dimensions)
--
-- Estimated storage requirements:
-- - 180 pages * ~10 chunks/page = 1,800 chunks
-- - 1,800 chunks * 6KB = ~11MB for embeddings
-- - Plus text content and metadata: ~5MB
-- - Total estimate: ~16MB
--
-- ============================================================================

-- Enable pgvector extension (requires superuser or cloud dashboard)
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================================
-- DOCUMENT CHUNKS TABLE
-- ============================================================================
-- Stores processed chunks from PDF documents with embeddings for semantic search

CREATE TABLE IF NOT EXISTS document_chunks (
    -- Primary identifier
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Document reference
    document_id TEXT NOT NULL,           -- e.g., 'fedex-service-guide-2024'
    document_name TEXT NOT NULL,         -- e.g., 'FedEx Service Guide 2024'
    
    -- Location within document
    page_number INTEGER,                 -- Original PDF page number
    section_name TEXT,                   -- Extracted section heading
    
    -- Content
    content TEXT NOT NULL,               -- The actual text content
    content_type TEXT NOT NULL DEFAULT 'TEXT',  -- TABLE, LIST, HEADING, etc.
    token_count INTEGER,                 -- Approximate token count
    
    -- Sequence for maintaining document order
    sequence_number INTEGER NOT NULL,    -- Order within document
    
    -- Hierarchical chunking support
    parent_chunk_id UUID REFERENCES document_chunks(id),
    
    -- Metadata (JSONB for flexibility)
    metadata JSONB DEFAULT '{}'::jsonb,
    
    -- Vector embedding (1536 dimensions for text-embedding-3-small)
    embedding vector(1536),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- HNSW index for fast approximate nearest neighbor search
-- Using cosine similarity (most common for text embeddings)
CREATE INDEX IF NOT EXISTS document_chunks_embedding_idx 
ON document_chunks 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- B-tree indexes for filtering
CREATE INDEX IF NOT EXISTS document_chunks_document_id_idx 
ON document_chunks(document_id);

CREATE INDEX IF NOT EXISTS document_chunks_content_type_idx 
ON document_chunks(content_type);

CREATE INDEX IF NOT EXISTS document_chunks_sequence_idx 
ON document_chunks(document_id, sequence_number);

-- GIN index for JSONB metadata queries
CREATE INDEX IF NOT EXISTS document_chunks_metadata_idx 
ON document_chunks USING gin(metadata);

-- ============================================================================
-- VECTOR SIMILARITY SEARCH FUNCTION
-- ============================================================================
-- This function performs similarity search using pgvector
-- Called from the application via Supabase RPC

CREATE OR REPLACE FUNCTION match_documents(
    query_embedding vector(1536),
    match_threshold float DEFAULT 0.7,
    match_count int DEFAULT 5
)
RETURNS TABLE (
    id UUID,
    document_id TEXT,
    document_name TEXT,
    page_number INTEGER,
    section_name TEXT,
    content TEXT,
    content_type TEXT,
    token_count INTEGER,
    sequence_number INTEGER,
    parent_chunk_id UUID,
    metadata JSONB,
    embedding vector(1536),
    created_at TIMESTAMPTZ,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        dc.id,
        dc.document_id,
        dc.document_name,
        dc.page_number,
        dc.section_name,
        dc.content,
        dc.content_type,
        dc.token_count,
        dc.sequence_number,
        dc.parent_chunk_id,
        dc.metadata,
        dc.embedding,
        dc.created_at,
        1 - (dc.embedding <=> query_embedding) as similarity
    FROM document_chunks dc
    WHERE dc.embedding IS NOT NULL
      AND 1 - (dc.embedding <=> query_embedding) > match_threshold
    ORDER BY dc.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- ============================================================================
-- FILTERED SEARCH FUNCTION
-- ============================================================================
-- Search with additional filters for content type, metadata, etc.

CREATE OR REPLACE FUNCTION match_documents_filtered(
    query_embedding vector(1536),
    match_threshold float DEFAULT 0.7,
    match_count int DEFAULT 5,
    filter_document_id TEXT DEFAULT NULL,
    filter_content_types TEXT[] DEFAULT NULL,
    filter_has_pricing BOOLEAN DEFAULT NULL,
    filter_has_zone BOOLEAN DEFAULT NULL
)
RETURNS TABLE (
    id UUID,
    document_id TEXT,
    document_name TEXT,
    page_number INTEGER,
    section_name TEXT,
    content TEXT,
    content_type TEXT,
    token_count INTEGER,
    sequence_number INTEGER,
    metadata JSONB,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        dc.id,
        dc.document_id,
        dc.document_name,
        dc.page_number,
        dc.section_name,
        dc.content,
        dc.content_type,
        dc.token_count,
        dc.sequence_number,
        dc.metadata,
        1 - (dc.embedding <=> query_embedding) as similarity
    FROM document_chunks dc
    WHERE dc.embedding IS NOT NULL
      AND 1 - (dc.embedding <=> query_embedding) > match_threshold
      AND (filter_document_id IS NULL OR dc.document_id = filter_document_id)
      AND (filter_content_types IS NULL OR dc.content_type = ANY(filter_content_types))
      AND (filter_has_pricing IS NULL OR (dc.metadata->>'hasPricingInfo')::boolean = filter_has_pricing)
      AND (filter_has_zone IS NULL OR (dc.metadata->>'hasZoneInfo')::boolean = filter_has_zone)
    ORDER BY dc.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- ============================================================================
-- DOCUMENTS TABLE
-- ============================================================================
-- Tracks uploaded/processed documents for management

CREATE TABLE IF NOT EXISTS knowledge_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id TEXT UNIQUE NOT NULL,     -- Matches document_chunks.document_id
    document_name TEXT NOT NULL,
    document_type TEXT,                   -- 'pdf', 'markdown', 'txt'
    file_path TEXT,                       -- Original file location
    total_pages INTEGER,
    total_chunks INTEGER,
    processing_status TEXT DEFAULT 'pending',  -- pending, processing, completed, failed
    processing_error TEXT,
    
    -- Metadata
    source_brand TEXT,                    -- Original brand (for masking reference)
    target_brand TEXT DEFAULT 'NovaLogistics',
    version TEXT,
    effective_date DATE,
    
    -- Timestamps
    uploaded_at TIMESTAMPTZ DEFAULT now(),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- EMBEDDING JOBS TABLE
-- ============================================================================
-- Tracks embedding generation jobs for batch processing

CREATE TABLE IF NOT EXISTS embedding_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id TEXT NOT NULL,
    status TEXT DEFAULT 'pending',        -- pending, processing, completed, failed
    total_chunks INTEGER,
    processed_chunks INTEGER DEFAULT 0,
    failed_chunks INTEGER DEFAULT 0,
    error_message TEXT,
    
    -- Timing
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
-- Enable RLS for multi-tenant support (future use)

ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE embedding_jobs ENABLE ROW LEVEL SECURITY;

-- Public read access (adjust for production)
CREATE POLICY "Allow public read access on document_chunks"
ON document_chunks FOR SELECT
USING (true);

CREATE POLICY "Allow public read access on knowledge_documents"
ON knowledge_documents FOR SELECT
USING (true);

-- Service role full access (for backend operations)
CREATE POLICY "Allow service role full access on document_chunks"
ON document_chunks FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Allow service role full access on knowledge_documents"
ON knowledge_documents FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Allow service role full access on embedding_jobs"
ON embedding_jobs FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_document_chunks_updated_at
    BEFORE UPDATE ON document_chunks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_knowledge_documents_updated_at
    BEFORE UPDATE ON knowledge_documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- UTILITY FUNCTIONS
-- ============================================================================

-- Get document statistics
CREATE OR REPLACE FUNCTION get_document_stats(p_document_id TEXT)
RETURNS TABLE (
    total_chunks BIGINT,
    chunks_with_embeddings BIGINT,
    total_tokens BIGINT,
    avg_tokens_per_chunk NUMERIC,
    content_type_distribution JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_chunks,
        COUNT(embedding) as chunks_with_embeddings,
        COALESCE(SUM(dc.token_count), 0) as total_tokens,
        COALESCE(AVG(dc.token_count), 0) as avg_tokens_per_chunk,
        jsonb_object_agg(dc.content_type, type_count) as content_type_distribution
    FROM document_chunks dc
    LEFT JOIN (
        SELECT content_type, COUNT(*) as type_count
        FROM document_chunks
        WHERE document_id = p_document_id
        GROUP BY content_type
    ) type_counts ON dc.content_type = type_counts.content_type
    WHERE dc.document_id = p_document_id
    GROUP BY dc.document_id;
END;
$$;

-- Delete document and all chunks
CREATE OR REPLACE FUNCTION delete_document(p_document_id TEXT)
RETURNS TABLE (
    deleted_chunks BIGINT,
    deleted_document BOOLEAN
)
LANGUAGE plpgsql
AS $$
DECLARE
    chunks_deleted BIGINT;
    doc_deleted BOOLEAN;
BEGIN
    -- Delete chunks
    DELETE FROM document_chunks WHERE document_id = p_document_id;
    GET DIAGNOSTICS chunks_deleted = ROW_COUNT;
    
    -- Delete document record
    DELETE FROM knowledge_documents WHERE document_id = p_document_id;
    doc_deleted := FOUND;
    
    RETURN QUERY SELECT chunks_deleted, doc_deleted;
END;
$$;

-- ============================================================================
-- SAMPLE DATA (Development/Testing)
-- ============================================================================
-- Uncomment to insert sample chunks for testing

/*
INSERT INTO knowledge_documents (document_id, document_name, document_type, total_pages, processing_status, source_brand)
VALUES ('sample-guide', 'NovaLogistics Service Guide', 'pdf', 10, 'completed', 'FedEx');

INSERT INTO document_chunks (document_id, document_name, page_number, section_name, content, content_type, token_count, sequence_number, metadata)
VALUES 
('sample-guide', 'NovaLogistics Service Guide', 1, 'Return Policy', 
 'NovaLogistics offers a 30-day return policy for all damaged or incorrect shipments. To initiate a return, contact customer support with your tracking number and order details. Returns must be in original packaging.',
 'TEXT', 50, 1, '{"category": "returns", "hasPricingInfo": false, "hasZoneInfo": false}'),

('sample-guide', 'NovaLogistics Service Guide', 5, 'Pricing',
 '| Service | Zone 1-3 | Zone 4-6 | Zone 7-8 |
 |---------|----------|----------|----------|
 | Standard | $8.99 | $12.99 | $18.99 |
 | Express | $15.99 | $22.99 | $29.99 |
 | Priority | $24.99 | $34.99 | $44.99 |',
 'TABLE', 80, 10, '{"category": "pricing", "hasPricingInfo": true, "hasZoneInfo": true}'),

('sample-guide', 'NovaLogistics Service Guide', 8, 'Delivery Zones',
 'NovaLogistics delivery zones are determined by distance from origin. Zone 1-3 covers local and regional deliveries within 500 miles. Zone 4-6 covers extended regional up to 1000 miles. Zone 7-8 covers nationwide deliveries.',
 'TEXT', 45, 20, '{"category": "zones", "hasPricingInfo": false, "hasZoneInfo": true}');
*/

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE document_chunks IS 'Stores processed document chunks with vector embeddings for semantic search';
COMMENT ON TABLE knowledge_documents IS 'Tracks uploaded knowledge base documents';
COMMENT ON TABLE embedding_jobs IS 'Tracks batch embedding generation jobs';
COMMENT ON FUNCTION match_documents IS 'Performs cosine similarity search on document chunks';
COMMENT ON FUNCTION match_documents_filtered IS 'Performs filtered cosine similarity search with metadata constraints';
