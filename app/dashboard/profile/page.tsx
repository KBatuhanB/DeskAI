/**
 * Profile Page
 * 
 * User profile page showing detailed user information,
 * activity history, and performance metrics.
 * 
 * @page /dashboard/profile
 */

'use client';

import React from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import {
  User,
  Mail,
  Phone,
  Building2,
  Calendar,
  Clock,
  Settings,
  Edit2,
  Shield,
  Award,
  TrendingUp,
  MessageSquare,
  CheckCircle,
  BarChart3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  role: string;
  avatar?: string;
  joinDate: string;
  lastActive: string;
  timezone: string;
}

interface PerformanceMetric {
  label: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'neutral';
  trendValue: number;
}

interface ActivityItem {
  id: string;
  type: 'ticket_resolved' | 'ticket_assigned' | 'comment' | 'status_change';
  description: string;
  timestamp: string;
  ticketId?: string;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockUser: UserProfile = {
  id: 'user-001',
  name: 'Admin User',
  email: 'admin@novalojistik.com',
  phone: '+90 555 123 4567',
  department: 'Müşteri Hizmetleri',
  role: 'Yönetici',
  joinDate: '2023-06-15',
  lastActive: new Date().toISOString(),
  timezone: 'Europe/Istanbul',
};

const mockMetrics: PerformanceMetric[] = [
  { label: 'Çözülen Ticketlar', value: 156, unit: '', trend: 'up', trendValue: 12 },
  { label: 'Ortalama Çözüm Süresi', value: 2.4, unit: 'saat', trend: 'down', trendValue: 8 },
  { label: 'Müşteri Memnuniyeti', value: 94, unit: '%', trend: 'up', trendValue: 3 },
  { label: 'İlk Yanıt Süresi', value: 15, unit: 'dk', trend: 'down', trendValue: 5 },
];

const mockActivity: ActivityItem[] = [
  {
    id: 'act-1',
    type: 'ticket_resolved',
    description: 'TKT-042 numaralı ticketı çözdü',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    ticketId: 'TKT-042',
  },
  {
    id: 'act-2',
    type: 'comment',
    description: 'TKT-039 ticketına yorum ekledi',
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    ticketId: 'TKT-039',
  },
  {
    id: 'act-3',
    type: 'status_change',
    description: 'TKT-035 durumunu "İşlemde" olarak güncelledi',
    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    ticketId: 'TKT-035',
  },
  {
    id: 'act-4',
    type: 'ticket_assigned',
    description: 'TKT-041 numaralı ticket atandı',
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    ticketId: 'TKT-041',
  },
];

const mockAchievements = [
  { id: 'ach-1', title: 'Hız Şampiyonu', description: '100 ticketı 1 saat içinde çözdü', icon: '⚡' },
  { id: 'ach-2', title: 'Müşteri Dostu', description: '%95 üstü memnuniyet puanı', icon: '❤️' },
  { id: 'ach-3', title: 'Takım Oyuncusu', description: '50 ticketta yardımcı oldu', icon: '🤝' },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return 'Şimdi';
  if (diffMinutes < 60) return `${diffMinutes} dk önce`;
  if (diffHours < 24) return `${diffHours} saat önce`;
  if (diffDays < 7) return `${diffDays} gün önce`;

  return date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getActivityIcon(type: ActivityItem['type']) {
  switch (type) {
    case 'ticket_resolved':
      return CheckCircle;
    case 'ticket_assigned':
      return User;
    case 'comment':
      return MessageSquare;
    case 'status_change':
      return BarChart3;
    default:
      return MessageSquare;
  }
}

function getActivityColor(type: ActivityItem['type']) {
  switch (type) {
    case 'ticket_resolved':
      return 'text-green-500 bg-green-100 dark:bg-green-900/30';
    case 'ticket_assigned':
      return 'text-blue-500 bg-blue-100 dark:bg-blue-900/30';
    case 'comment':
      return 'text-purple-500 bg-purple-100 dark:bg-purple-900/30';
    case 'status_change':
      return 'text-orange-500 bg-orange-100 dark:bg-orange-900/30';
    default:
      return 'text-gray-500 bg-gray-100 dark:bg-gray-800';
  }
}

// ============================================================================
// COMPONENTS
// ============================================================================

function MetricCard({ metric }: { metric: PerformanceMetric }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{metric.label}</p>
          <div
            className={cn(
              'flex items-center gap-1 text-xs font-medium',
              metric.trend === 'up' ? 'text-green-600' : metric.trend === 'down' ? 'text-red-600' : 'text-gray-500'
            )}
          >
            <TrendingUp
              className={cn(
                'w-3 h-3',
                metric.trend === 'down' && 'rotate-180'
              )}
            />
            {metric.trendValue}%
          </div>
        </div>
        <p className="text-2xl font-bold mt-1">
          {metric.value}
          {metric.unit && <span className="text-sm font-normal text-muted-foreground ml-1">{metric.unit}</span>}
        </p>
      </CardContent>
    </Card>
  );
}

function ActivityListItem({ activity }: { activity: ActivityItem }) {
  const Icon = getActivityIcon(activity.type);
  const colorClass = getActivityColor(activity.type);

  return (
    <div className="flex items-start gap-3 py-3">
      <div className={cn('p-2 rounded-lg', colorClass)}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm">{activity.description}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {formatRelativeTime(activity.timestamp)}
        </p>
      </div>
      {activity.ticketId && (
        <Link href={`/dashboard/tickets/${activity.ticketId}`}>
          <Badge variant="outline" className="shrink-0">
            {activity.ticketId}
          </Badge>
        </Link>
      )}
    </div>
  );
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function ProfilePage() {
  const user = mockUser;

  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl">
      {/* Profile Header */}
      <div className="flex flex-col md:flex-row gap-6 mb-8">
        {/* Avatar & Basic Info */}
        <Card className="flex-1">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              {/* Avatar */}
              <div className="w-24 h-24 rounded-full bg-primary flex items-center justify-center text-3xl font-bold text-primary-foreground shrink-0">
                {user.name.split(' ').map(n => n[0]).join('')}
              </div>

              {/* Info */}
              <div className="flex-1 space-y-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-bold">{user.name}</h1>
                    <Badge variant="secondary">{user.role}</Badge>
                  </div>
                  <p className="text-muted-foreground">{user.department}</p>
                </div>

                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Mail className="w-4 h-4" />
                    {user.email}
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Phone className="w-4 h-4" />
                    {user.phone}
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    Katılım: {formatDate(user.joinDate)}
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    Son aktif: {formatRelativeTime(user.lastActive)}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Link href={'/dashboard/settings' as Route}>
                  <Button variant="outline" size="icon">
                    <Settings className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href={'/dashboard/settings' as Route}>
                  <Button>
                    <Edit2 className="w-4 h-4 mr-2" />
                    Düzenle
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold mb-4">Performans Metrikleri</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {mockMetrics.map(metric => (
            <MetricCard key={metric.label} metric={metric} />
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Activity Feed */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Son Aktiviteler</CardTitle>
              <CardDescription>Son 7 gündeki aktiviteleriniz</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y">
                {mockActivity.map(activity => (
                  <ActivityListItem key={activity.id} activity={activity} />
                ))}
              </div>
              <Button variant="ghost" className="w-full mt-4">
                Tüm Aktiviteleri Gör
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Achievements */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <CardTitle>Başarılar</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {mockAchievements.map(achievement => (
                <div
                  key={achievement.id}
                  className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <span className="text-2xl">{achievement.icon}</span>
                  <div>
                    <p className="font-medium text-sm">{achievement.title}</p>
                    <p className="text-xs text-muted-foreground">{achievement.description}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Security Status */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-muted-foreground" />
                <CardTitle>Güvenlik Durumu</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Şifre Gücü</span>
                <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  Güçlü
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">2FA</span>
                <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                  Kapalı
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Son Şifre Değişikliği</span>
                <span className="text-sm text-muted-foreground">30 gün önce</span>
              </div>
              <Separator />
              <Link href={'/dashboard/settings?tab=security' as Route}>
                <Button variant="outline" size="sm" className="w-full">
                  Güvenlik Ayarları
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
