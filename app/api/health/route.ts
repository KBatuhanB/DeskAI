import { NextResponse } from 'next/server';

/**
 * Health Check Endpoint
 * 
 * Docker container'ın sağlık durumunu kontrol etmek için kullanılır.
 * HEALTHCHECK directive bu endpoint'i düzenli olarak kontrol eder.
 * 
 * Dönen bilgiler:
 * - status: 'healthy' | 'unhealthy'
 * - timestamp: ISO formatında zaman damgası
 * - uptime: Process çalışma süresi (saniye)
 * - environment: Çalışma ortamı
 * - version: Uygulama versiyonu
 */

// Her 30 saniyede bir çağrılacağı için cache'leme yapma
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // Temel sağlık kontrolü
    const healthData = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '0.1.0',
      nodejs: process.version,
      memory: {
        // Bellek kullanımı (MB cinsinden)
        heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      },
    };

    return NextResponse.json(healthData, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    // Hata durumunda unhealthy döndür
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      {
        status: 503, // Service Unavailable
        headers: {
          'Cache-Control': 'no-store',
          'Content-Type': 'application/json',
        },
      }
    );
  }
}
