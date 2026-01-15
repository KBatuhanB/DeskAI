# ============================================
# 🐳 DESK-AI PRODUCTION DOCKERFILE
# ============================================
# Multi-stage build optimized for production
# - Stage 1: Dependencies installation
# - Stage 2: Build application
# - Stage 3: Production runtime (minimal image)
# ============================================

# ============================================
# STAGE 1: Dependencies
# Node.js LTS Alpine - minimal base image
# ============================================
FROM node:20-alpine AS deps

# libc6-compat: glibc uyumluluğu için gerekli (bazı npm paketleri için)
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Package manager lock dosyalarını kopyala
# Cache katmanını optimize etmek için sadece dependency dosyaları
COPY package.json package-lock.json* ./

# Dependencies kurulumu (clean install - production için daha güvenilir)
RUN npm ci --legacy-peer-deps

# ============================================
# STAGE 2: Builder
# Uygulamayı derle
# ============================================
FROM node:20-alpine AS builder

WORKDIR /app

# Dependencies'i önceki stage'den kopyala
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Environment variables (build time)
# Bu değerler build sırasında gerekli, runtime'da override edilecek
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Next.js uygulamasını build et
RUN npm run build

# ============================================
# STAGE 3: Runner (Production)
# Minimal runtime image
# ============================================
FROM node:20-alpine AS runner

WORKDIR /app

# Production ortamı
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Güvenlik: Non-root user oluştur
# Container'ın root olarak çalışmasını engelle
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Public klasörünü kopyala (statik dosyalar)
COPY --from=builder /app/public ./public

# Standalone output klasörünü kopyala
# Next.js standalone mode: Sadece gerekli dosyalar
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Non-root user'a geç
USER nextjs

# Port expose (Next.js default: 3000)
EXPOSE 3000

# Environment variable olarak port ayarla
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Health check: Container sağlık durumunu kontrol et
# Her 30 saniyede bir /api/health endpoint'ini kontrol eder
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Uygulamayı başlat
# standalone mode'da server.js kullanılır
CMD ["node", "server.js"]
