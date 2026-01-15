# ============================================
# 🐳 DESK-AI DOCKER MAKEFILE
# ============================================
# Kolay Docker komutları için Makefile
# 
# Kullanım: make <komut>
# Örnek: make build, make up, make logs
# ============================================

# Değişkenler
IMAGE_NAME = desk-ai
CONTAINER_NAME = desk-ai-app
TAG = latest

# ============================================
# PRODUCTION COMMANDS
# ============================================

## Image'ı build et
build:
	docker build -t $(IMAGE_NAME):$(TAG) .

## Container'ı başlat (arka planda)
up:
	docker-compose up -d

## Container'ı durdur
down:
	docker-compose down

## Container'ı yeniden başlat
restart:
	docker-compose restart

## Logları görüntüle (canlı)
logs:
	docker-compose logs -f

## Container durumunu göster
status:
	docker-compose ps

## Container'a shell bağlantısı
shell:
	docker exec -it $(CONTAINER_NAME) /bin/sh

## Health check
health:
	curl -s http://localhost:3000/api/health | jq .

# ============================================
# DEVELOPMENT COMMANDS
# ============================================

## Development ortamını başlat
dev:
	docker-compose -f docker-compose.dev.yml up

## Development ortamını build et ve başlat
dev-build:
	docker-compose -f docker-compose.dev.yml up --build

## Development ortamını durdur
dev-down:
	docker-compose -f docker-compose.dev.yml down

# ============================================
# CLEANUP COMMANDS
# ============================================

## Tüm desk-ai container ve image'larını temizle
clean:
	docker-compose down -v --rmi local
	docker system prune -f

## Sadece dangling image'ları temizle
prune:
	docker image prune -f

# ============================================
# UTILITY COMMANDS
# ============================================

## Production environment dosyasını oluştur
env:
	cp .env.production.example .env.production
	@echo "✅ .env.production dosyası oluşturuldu. Lütfen değerleri doldurun."

## Build ve başlat (tek komut)
deploy: build up
	@echo "✅ Deployment tamamlandı!"

## Full rebuild (cache olmadan)
rebuild:
	docker-compose build --no-cache
	docker-compose up -d

## Image boyutunu göster
size:
	docker images $(IMAGE_NAME):$(TAG) --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"

# ============================================
# HELP
# ============================================
help:
	@echo "Kullanılabilir komutlar:"
	@echo ""
	@echo "  PRODUCTION:"
	@echo "    make build    - Docker image oluştur"
	@echo "    make up       - Container'ı başlat"
	@echo "    make down     - Container'ı durdur"
	@echo "    make restart  - Container'ı yeniden başlat"
	@echo "    make logs     - Logları görüntüle"
	@echo "    make status   - Container durumu"
	@echo "    make health   - Health check"
	@echo ""
	@echo "  DEVELOPMENT:"
	@echo "    make dev      - Dev ortamını başlat"
	@echo "    make dev-down - Dev ortamını durdur"
	@echo ""
	@echo "  CLEANUP:"
	@echo "    make clean    - Temizlik yap"
	@echo "    make prune    - Dangling image temizle"
	@echo ""
	@echo "  UTILITY:"
	@echo "    make env      - .env.production oluştur"
	@echo "    make deploy   - Build + Up"
	@echo "    make rebuild  - Cache olmadan rebuild"

.PHONY: build up down restart logs status shell health dev dev-build dev-down clean prune env deploy rebuild size help
