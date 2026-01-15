-- ============================================================================
-- AUDIT LOGS TABLE MIGRATION
-- ============================================================================
-- 
-- Bu migration audit_logs tablosunu oluşturur.
-- Sistem genelindeki tüm kritik aktiviteler bu tabloda loglanır.
-- 
-- ÇALIŞTIRMA: Supabase Dashboard > SQL Editor'dan çalıştırın
-- 
-- ============================================================================

-- Audit Logs tablosu
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Kullanıcı bilgileri
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_email TEXT, -- Denormalized - hızlı erişim için
  
  -- Aksiyon bilgileri
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  description TEXT NOT NULL,
  
  -- Metadata (JSON)
  metadata JSONB,
  
  -- Request bilgileri
  ip_address INET,
  user_agent TEXT,
  
  -- Önem derecesi
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Temel sorgular için indexler
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_id ON audit_logs(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON audit_logs(severity);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Composite index - en yaygın filtreler için
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity_created ON audit_logs(severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_type_created ON audit_logs(entity_type, created_at DESC);

-- Full-text search için
CREATE INDEX IF NOT EXISTS idx_audit_logs_description_search ON audit_logs USING gin(to_tsvector('turkish', description));

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- RLS etkinleştir
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Admin kullanıcılar tüm logları görebilir
CREATE POLICY "Admins can view all audit logs" ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );

-- Service role tüm işlemleri yapabilir (server-side için)
CREATE POLICY "Service role has full access" ON audit_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE audit_logs IS 'Sistem aktivite logları - GDPR ve güvenlik için';
COMMENT ON COLUMN audit_logs.user_id IS 'İşlemi yapan kullanıcı (null = sistem)';
COMMENT ON COLUMN audit_logs.user_email IS 'Denormalized email - hızlı erişim için';
COMMENT ON COLUMN audit_logs.action IS 'Yapılan aksiyon tipi (LOGIN_SUCCESS, TICKET_CREATED, vs.)';
COMMENT ON COLUMN audit_logs.entity_type IS 'Etkilenen entity tipi (user, ticket, auth, vs.)';
COMMENT ON COLUMN audit_logs.entity_id IS 'Etkilenen entity ID';
COMMENT ON COLUMN audit_logs.description IS 'İnsan okunabilir açıklama';
COMMENT ON COLUMN audit_logs.metadata IS 'Ek veriler (old_value, new_value, vs.)';
COMMENT ON COLUMN audit_logs.ip_address IS 'İstek IP adresi';
COMMENT ON COLUMN audit_logs.user_agent IS 'Tarayıcı/client bilgisi';
COMMENT ON COLUMN audit_logs.severity IS 'Önem derecesi: info, warning, error, critical';

-- ============================================================================
-- SAMPLE DATA (OPSIYONEL - TEST İÇİN)
-- ============================================================================

-- Test için örnek log ekle (production'da silin)
-- INSERT INTO audit_logs (action, entity_type, description, severity)
-- VALUES ('SYSTEM_ERROR', 'system', 'Migration test logu', 'info');

-- ============================================================================
-- CLEANUP FUNCTION (OPSIYONEL)
-- ============================================================================

-- 1 yıldan eski logları temizleyen fonksiyon
CREATE OR REPLACE FUNCTION cleanup_old_audit_logs(retention_days INTEGER DEFAULT 365)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM audit_logs
  WHERE created_at < NOW() - (retention_days || ' days')::INTERVAL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonksiyona yorum ekle
COMMENT ON FUNCTION cleanup_old_audit_logs(INTEGER) IS 'GDPR compliance için eski logları temizler';

-- ============================================================================
-- DONE
-- ============================================================================

-- Migration başarılı oldu mesajı
DO $$
BEGIN
  RAISE NOTICE 'Audit logs migration completed successfully!';
END $$;
