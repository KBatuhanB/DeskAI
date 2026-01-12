-- ============================================================================
-- Sessions Table Migration
-- ============================================================================
-- Creates a persistent sessions table for server-side session management.
-- Replaces in-memory session storage for production reliability.
-- ============================================================================

-- Create sessions table
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token TEXT UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Optional: Store user agent and IP for security auditing
    user_agent TEXT,
    ip_address TEXT
);

-- Create index for fast token lookups
CREATE INDEX IF NOT EXISTS idx_sessions_token ON public.sessions(token);

-- Create index for user session lookups
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions(user_id);

-- Create index for expired session cleanup
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON public.sessions(expires_at);

-- Enable RLS (but we'll use service role key so it won't affect us)
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

-- Allow service role to manage sessions
CREATE POLICY "Service role can manage sessions" ON public.sessions
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on row update
DROP TRIGGER IF EXISTS sessions_updated_at ON public.sessions;
CREATE TRIGGER sessions_updated_at
    BEFORE UPDATE ON public.sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_sessions_updated_at();

-- Function to clean up expired sessions (can be called periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.sessions WHERE expires_at < NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Add comment for documentation
COMMENT ON TABLE public.sessions IS 'User session storage for authentication';
COMMENT ON COLUMN public.sessions.token IS 'Unique session token stored in HTTP-only cookie';
COMMENT ON COLUMN public.sessions.expires_at IS 'Session expiration timestamp';
