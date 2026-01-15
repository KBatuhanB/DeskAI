/**
 * Audit Logs Client Component
 * 
 * Audit loglarını görüntülemek için client-side interaktif bileşen.
 * Filtreleme, sayfalama ve real-time güncelleme destekler.
 * 
 * @module app/dashboard/admin/audit-logs/audit-logs-client
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  AlertCircle,
  AlertTriangle,
  Info,
  ShieldAlert,
  User,
  Ticket,
  MessageSquare,
  Settings,
  Lock,
  Server,
  Activity,
  RefreshCw,
  Download,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  fetchAuditLogsAction, 
  fetchAuditStatsAction 
} from '@/actions/audit-actions';
import type { 
  AuditLog, 
  AuditLogFilters, 
  AuditStats, 
  AuditSeverity, 
  AuditEntityType 
} from '@/types/audit';

// ============================================================================
// TİP VE SABİT TANIMLAMALARI
// ============================================================================

/**
 * Severity badge renkleri
 */
const severityConfig: Record<AuditSeverity, { 
  color: string; 
  icon: typeof Info; 
  label: string 
}> = {
  info: { color: 'bg-blue-100 text-blue-700', icon: Info, label: 'Bilgi' },
  warning: { color: 'bg-yellow-100 text-yellow-700', icon: AlertTriangle, label: 'Uyarı' },
  error: { color: 'bg-red-100 text-red-700', icon: AlertCircle, label: 'Hata' },
  critical: { color: 'bg-red-200 text-red-800', icon: ShieldAlert, label: 'Kritik' },
};

/**
 * Entity type ikonları
 */
const entityTypeConfig: Record<AuditEntityType, { 
  icon: typeof User; 
  label: string 
}> = {
  user: { icon: User, label: 'Kullanıcı' },
  ticket: { icon: Ticket, label: 'Ticket' },
  ai_chat: { icon: MessageSquare, label: 'AI Sohbet' },
  evaluation: { icon: Activity, label: 'Değerlendirme' },
  settings: { icon: Settings, label: 'Ayarlar' },
  auth: { icon: Lock, label: 'Kimlik Doğrulama' },
  system: { icon: Server, label: 'Sistem' },
};

// ============================================================================
// ANA COMPONENT
// ============================================================================

export function AuditLogsClient() {
  // State tanımlamaları
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  
  // Filter state
  const [filters, setFilters] = useState<AuditLogFilters>({
    page: 1,
    page_size: 20,
  });
  const [searchQuery, setSearchQuery] = useState('');

  // ============================================================================
  // VERİ YÜKLEME
  // ============================================================================

  /**
   * Audit loglarını yükler
   */
  const loadLogs = useCallback(async (currentFilters: AuditLogFilters) => {
    try {
      setError(null);
      const result = await fetchAuditLogsAction(currentFilters);
      
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Loglar yüklenemedi');
      }
      
      setLogs(result.data.logs);
      setTotal(result.data.total);
      setTotalPages(result.data.total_pages);
      setPage(result.data.page);
    } catch (err: any) {
      setError(err.message);
      console.error('[AuditLogsClient] Load error:', err);
    }
  }, []);

  /**
   * İstatistikleri yükler
   */
  const loadStats = useCallback(async () => {
    try {
      const result = await fetchAuditStatsAction();
      if (result.success && result.data) {
        setStats(result.data);
      }
    } catch (err) {
      console.error('[AuditLogsClient] Stats error:', err);
    }
  }, []);

  /**
   * İlk yükleme
   */
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      await Promise.all([loadLogs(filters), loadStats()]);
      setIsLoading(false);
    };
    init();
  }, [filters, loadLogs, loadStats]);

  /**
   * Yenile butonu
   */
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadLogs(filters), loadStats()]);
    setIsRefreshing(false);
  };

  // ============================================================================
  // FİLTRELEME
  // ============================================================================

  /**
   * Arama yapıldığında
   */
  const handleSearch = () => {
    setFilters(prev => ({
      ...prev,
      search: searchQuery || undefined,
      page: 1,
    }));
  };

  /**
   * Severity filtreleme
   */
  const handleSeverityFilter = (value: string) => {
    setFilters(prev => ({
      ...prev,
      severity: value === 'all' ? undefined : value as AuditSeverity,
      page: 1,
    }));
  };

  /**
   * Entity type filtreleme
   */
  const handleEntityTypeFilter = (value: string) => {
    setFilters(prev => ({
      ...prev,
      entity_type: value === 'all' ? undefined : value as AuditEntityType,
      page: 1,
    }));
  };

  /**
   * Filtreleri temizle
   */
  const clearFilters = () => {
    setSearchQuery('');
    setFilters({ page: 1, page_size: 20 });
  };

  // ============================================================================
  // SAYFALAMA
  // ============================================================================

  const handlePrevPage = () => {
    if (page > 1) {
      setFilters(prev => ({ ...prev, page: page - 1 }));
    }
  };

  const handleNextPage = () => {
    if (page < totalPages) {
      setFilters(prev => ({ ...prev, page: page + 1 }));
    }
  };

  // ============================================================================
  // YARDIMCI FONKSİYONLAR
  // ============================================================================

  /**
   * Tarih formatla
   */
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  };

  /**
   * Relative time (örn: "5 dakika önce")
   */
  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)} saat önce`;
    return `${Math.floor(diffMins / 1440)} gün önce`;
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  if (isLoading) {
    return <AuditLogsSkeleton />;
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="py-10 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2">Hata Oluştu</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={handleRefresh}>Tekrar Dene</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* İstatistik Kartları */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Toplam Log</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_logs.toLocaleString('tr-TR')}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Bugün</CardTitle>
              <Info className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.logs_today.toLocaleString('tr-TR')}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Uyarılar</CardTitle>
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.logs_by_severity.warning.toLocaleString('tr-TR')}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Hatalar</CardTitle>
              <AlertCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {(stats.logs_by_severity.error + stats.logs_by_severity.critical).toLocaleString('tr-TR')}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtre ve Arama Alanı */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Arama */}
            <div className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Açıklama veya email ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
              <Button onClick={handleSearch} variant="secondary">
                Ara
              </Button>
            </div>

            {/* Severity Filter */}
            <Select onValueChange={handleSeverityFilter} defaultValue="all">
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Önem Derecesi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="info">Bilgi</SelectItem>
                <SelectItem value="warning">Uyarı</SelectItem>
                <SelectItem value="error">Hata</SelectItem>
                <SelectItem value="critical">Kritik</SelectItem>
              </SelectContent>
            </Select>

            {/* Entity Type Filter */}
            <Select onValueChange={handleEntityTypeFilter} defaultValue="all">
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tümü</SelectItem>
                <SelectItem value="auth">Kimlik Doğrulama</SelectItem>
                <SelectItem value="user">Kullanıcı</SelectItem>
                <SelectItem value="ticket">Ticket</SelectItem>
                <SelectItem value="ai_chat">AI Sohbet</SelectItem>
                <SelectItem value="evaluation">Değerlendirme</SelectItem>
                <SelectItem value="settings">Ayarlar</SelectItem>
                <SelectItem value="system">Sistem</SelectItem>
              </SelectContent>
            </Select>

            {/* Temizle & Yenile */}
            <div className="flex gap-2">
              <Button variant="outline" onClick={clearFilters}>
                <X className="h-4 w-4 mr-1" />
                Temizle
              </Button>
              <Button 
                variant="outline" 
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                Yenile
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Log Tablosu */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px]">Tarih</TableHead>
                <TableHead className="w-[100px]">Önem</TableHead>
                <TableHead className="w-[120px]">Kategori</TableHead>
                <TableHead className="w-[180px]">Kullanıcı</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    Kayıt bulunamadı
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => {
                  const severity = severityConfig[log.severity];
                  const entityType = entityTypeConfig[log.entity_type];
                  const SeverityIcon = severity.icon;
                  const EntityIcon = entityType.icon;
                  
                  return (
                    <TableRow 
                      key={log.id} 
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedLog(log)}
                    >
                      <TableCell className="font-mono text-sm">
                        <div>{formatDate(log.created_at).split(' ')[0]}</div>
                        <div className="text-muted-foreground text-xs">
                          {formatDate(log.created_at).split(' ')[1]}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${severity.color} gap-1`}>
                          <SeverityIcon className="h-3 w-3" />
                          {severity.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <EntityIcon className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{entityType.label}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm truncate max-w-[180px]">
                          {log.user_email || <span className="text-muted-foreground">Sistem</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm truncate max-w-[400px]">
                          {log.description}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Sayfalama */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Toplam {total.toLocaleString('tr-TR')} kayıt
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevPage}
            disabled={page <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
            Önceki
          </Button>
          <span className="text-sm px-2">
            Sayfa {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextPage}
            disabled={page >= totalPages}
          >
            Sonraki
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Log Detay Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          {selectedLog && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Badge className={severityConfig[selectedLog.severity].color}>
                    {severityConfig[selectedLog.severity].label}
                  </Badge>
                  {entityTypeConfig[selectedLog.entity_type].label}
                </DialogTitle>
                <DialogDescription>
                  {formatDate(selectedLog.created_at)} • {getRelativeTime(selectedLog.created_at)}
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 mt-4">
                {/* Description */}
                <div>
                  <h4 className="text-sm font-medium mb-1">Description</h4>
                  <p className="text-sm text-muted-foreground">{selectedLog.description}</p>
                </div>
                
                {/* Kullanıcı */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium mb-1">Kullanıcı</h4>
                    <p className="text-sm text-muted-foreground">
                      {selectedLog.user_email || 'Sistem'}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium mb-1">Aksiyon</h4>
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {selectedLog.action}
                    </code>
                  </div>
                </div>
                
                {/* IP ve User Agent */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium mb-1">IP Adresi</h4>
                    <p className="text-sm text-muted-foreground font-mono">
                      {selectedLog.ip_address || '-'}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium mb-1">Entity ID</h4>
                    <p className="text-sm text-muted-foreground font-mono truncate">
                      {selectedLog.entity_id || '-'}
                    </p>
                  </div>
                </div>
                
                {/* User Agent */}
                {selectedLog.user_agent && (
                  <div>
                    <h4 className="text-sm font-medium mb-1">User Agent</h4>
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      {selectedLog.user_agent}
                    </p>
                  </div>
                )}
                
                {/* Metadata */}
                {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-1">Ek Veriler</h4>
                    <pre className="text-xs bg-muted p-3 rounded overflow-x-auto">
                      {JSON.stringify(selectedLog.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================================================
// SKELETON COMPONENT
// ============================================================================

export function AuditLogsSkeleton() {
  return (
    <div className="space-y-6">
      {/* Stats skeleton */}
      <div className="grid gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Filter skeleton */}
      <Card>
        <CardContent className="py-4">
          <div className="flex gap-4">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-[150px]" />
            <Skeleton className="h-10 w-[150px]" />
            <Skeleton className="h-10 w-24" />
          </div>
        </CardContent>
      </Card>
      
      {/* Table skeleton */}
      <Card>
        <CardContent className="p-0">
          <div className="p-4 space-y-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-8 w-[180px]" />
                <Skeleton className="h-8 w-[100px]" />
                <Skeleton className="h-8 w-[120px]" />
                <Skeleton className="h-8 w-[180px]" />
                <Skeleton className="h-8 flex-1" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
