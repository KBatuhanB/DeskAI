/**
 * Profile Page
 * 
 * Kullanıcı profil sayfası - gerçek veritabanı verilerinden hesaplanmış
 * performans metrikleri, aktivite geçmişi ve istatistikler gösterir.
 * 
 * NOT: Hiçbir mock data kullanılmıyor - tüm veriler gerçek ticket'lardan gelir.
 * 
 * @page /dashboard/profile
 */

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import {
  User,
  Mail,
  Phone,
  Calendar,
  Clock,
  Settings,
  Edit2,
  Shield,
  TrendingUp,
  TrendingDown,
  MessageSquare,
  CheckCircle,
  BarChart3,
  Loader2,
  AlertCircle,
  Ticket,
  Zap,
  Target,
  Activity,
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
import { useAuth } from '@/context/AuthContext';
import { getUserProfileAction, getUserProfileAnalyticsAction } from '@/actions/auth-actions';
import { UserWithStats } from '@/types/auth';
import type { UserProfileAnalytics, UserActivity } from '@/lib/db/user-queries';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return 'Never';
  
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;

  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Activity tipine göre icon ve renk döndür
function getActivityConfig(type: UserActivity['type']) {
  switch (type) {
    case 'ticket_closed':
      return { 
        Icon: CheckCircle, 
        color: 'text-green-500 bg-green-100 dark:bg-green-900/30' 
      };
    case 'ticket_updated':
      return { 
        Icon: Activity, 
        color: 'text-blue-500 bg-blue-100 dark:bg-blue-900/30' 
      };
    case 'ticket_assigned':
      return { 
        Icon: User, 
        color: 'text-purple-500 bg-purple-100 dark:bg-purple-900/30' 
      };
    case 'ticket_created':
    default:
      return { 
        Icon: MessageSquare, 
        color: 'text-orange-500 bg-orange-100 dark:bg-orange-900/30' 
      };
  }
}

// ============================================================================
// COMPONENTS
// ============================================================================

interface MetricCardProps {
  label: string;
  value: number | string;
  unit?: string;
  icon: React.ElementType;
  iconColor?: string;
}

function MetricCard({ label, value, unit, icon: Icon, iconColor }: MetricCardProps) {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{label}</p>
          <div className={cn(
            "p-2 rounded-lg",
            iconColor?.includes('green') ? "bg-green-100 dark:bg-green-900/30" :
            iconColor?.includes('blue') ? "bg-blue-100 dark:bg-blue-900/30" :
            iconColor?.includes('purple') ? "bg-purple-100 dark:bg-purple-900/30" :
            iconColor?.includes('orange') ? "bg-orange-100 dark:bg-orange-900/30" :
            "bg-muted"
          )}>
            <Icon className={cn("w-4 h-4", iconColor || "text-muted-foreground")} />
          </div>
        </div>
        <div className="flex items-baseline gap-2 mt-3">
          <p className="text-3xl font-bold">
            {value}
            {unit && <span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function ActivityListItem({ activity }: { activity: UserActivity }) {
  const { Icon, color } = getActivityConfig(activity.type);

  return (
    <div className="flex items-start gap-3 py-3 hover:bg-muted/30 -mx-2 px-2 rounded-lg transition-colors">
      <div className={cn('p-2 rounded-lg', color)}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm">{activity.description}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {formatRelativeTime(activity.timestamp)}
        </p>
      </div>
      {activity.ticket_id && (
        <Link href={`/dashboard/tickets/${activity.ticket_id}` as Route}>
          <Badge variant="outline" className="shrink-0 text-xs">
            View
          </Badge>
        </Link>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl">
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          </div>
          <p className="text-sm text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl">
      <Card className="max-w-md mx-auto bg-destructive/5 border-destructive/20">
        <CardContent className="pt-6 text-center">
          <div className="p-3 bg-destructive/10 rounded-full w-fit mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-destructive" />
          </div>
          <h2 className="text-lg font-semibold mb-2">Error</h2>
          <p className="text-muted-foreground">{message}</p>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function ProfilePage() {
  const { user: authUser, isLoading: authLoading } = useAuth();
  const [userWithStats, setUserWithStats] = useState<UserWithStats | null>(null);
  const [analytics, setAnalytics] = useState<UserProfileAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user profile with stats and analytics
  useEffect(() => {
    async function fetchProfile() {
      if (authLoading) return;

      if (!authUser?.id) {
        setError('Session not found');
        setLoading(false);
        return;
      }

      try {
        // Paralel olarak hem profil hem analytics verilerini çek
        const [profile, analyticsData] = await Promise.all([
          getUserProfileAction(authUser.id),
          getUserProfileAnalyticsAction(authUser.id),
        ]);
        
        if (profile) {
          setUserWithStats(profile);
        } else {
          setError('Failed to load profile');
        }
        
        if (analyticsData) {
          setAnalytics(analyticsData);
        }
      } catch (err) {
        console.error('Failed to fetch profile:', err);
        setError('An error occurred while loading profile');
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [authUser?.id, authLoading]);

  // Loading state
  if (authLoading || loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  if (!userWithStats) {
    return <ErrorState message="User not found" />;
  }

  return (
    <div className="container mx-auto py-6 px-4 max-w-6xl space-y-8">
      {/* Profile Header */}
      <Card className="bg-gradient-to-br from-card to-card/50 border-border/50 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-purple-500/5" />
        <CardContent className="pt-6 relative">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            {/* Avatar */}
            {userWithStats.avatar_url ? (
              <img 
                src={userWithStats.avatar_url} 
                alt={userWithStats.name} 
                className="w-24 h-24 rounded-2xl object-cover border-2 border-border/50 shadow-lg shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-3xl font-bold text-white shadow-lg shrink-0">
                {userWithStats.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
              </div>
            )}

            {/* Info */}
            <div className="flex-1 space-y-4">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">{userWithStats.name}</h1>
                  <Badge 
                    variant={userWithStats.role === 'admin' ? 'default' : 'secondary'}
                    className={userWithStats.role === 'admin' ? 'bg-gradient-to-r from-primary to-purple-600 text-white border-0' : ''}
                  >
                    {userWithStats.role === 'admin' && <Shield className="w-3 h-3 mr-1" />}
                    {userWithStats.role === 'admin' ? 'Admin' : 'Agent'}
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-1">{userWithStats.department}</p>
              </div>

              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <div className="p-1.5 bg-muted rounded-lg">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  {userWithStats.email}
                </div>
                {userWithStats.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <div className="p-1.5 bg-muted rounded-lg">
                      <Phone className="w-3.5 h-3.5" />
                    </div>
                    {userWithStats.phone}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <div className="p-1.5 bg-muted rounded-lg">
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                  Joined: {formatDate(userWithStats.created_at)}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded-lg">
                    <Clock className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                  </div>
                  Last active: {formatRelativeTime(userWithStats.last_active)}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Link href={'/dashboard/settings' as Route}>
                <Button variant="outline" size="icon" className="bg-background/50 backdrop-blur-sm">
                  <Settings className="w-4 h-4" />
                </Button>
              </Link>
              <Link href={'/dashboard/settings' as Route}>
                <Button className="bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90">
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Performance Metrics - Gerçek verilerden hesaplanır */}
      <div>
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          Performance Metrics
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard 
            label="Tickets Closed" 
            value={analytics?.total_tickets_closed ?? 0}
            icon={CheckCircle}
            iconColor="text-green-500"
          />
          <MetricCard 
            label="Open Tickets" 
            value={analytics?.total_tickets_open ?? 0}
            icon={Ticket}
            iconColor="text-orange-500"
          />
          <MetricCard 
            label="Resolution Rate" 
            value={analytics?.resolution_rate ?? 0}
            unit="%"
            icon={Target}
            iconColor="text-blue-500"
          />
          <MetricCard 
            label="Avg. Tickets/Day" 
            value={analytics?.avg_tickets_per_day ?? 0}
            icon={TrendingUp}
            iconColor="text-purple-500"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Activity Feed - Gerçek aktiviteler */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activities</CardTitle>
              <CardDescription>Your latest ticket activities from the database</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics?.recent_activities && analytics.recent_activities.length > 0 ? (
                <div className="divide-y">
                  {analytics.recent_activities.map(activity => (
                    <ActivityListItem key={activity.id} activity={activity} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No activity yet</p>
                  <p className="text-sm">Your activities will appear here when you start working on tickets.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          {/* Ticket Summary */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-muted-foreground" />
                <CardTitle>Ticket Summary</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Total Handled</span>
                <Badge variant="secondary">{analytics?.total_tickets_handled ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">This Week</span>
                <Badge variant="secondary">{analytics?.tickets_this_week ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">This Month</span>
                <Badge variant="secondary">{analytics?.tickets_this_month ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">In Progress</span>
                <Badge variant="outline" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                  {analytics?.total_tickets_in_progress ?? 0}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* AI Usage Stats */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-purple-500" />
                <CardTitle>AI Usage</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">AI Suggestions Used</span>
                <Badge variant="secondary">{analytics?.ai_suggestions_used ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Successfully Resolved</span>
                <Badge variant="secondary">{analytics?.ai_suggestions_accepted ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">AI Success Rate</span>
                <Badge variant="secondary" className="bg-purple-100 text-purple-700 dark:bg-purple-900/30">
                  {analytics?.ai_suggestions_used && analytics.ai_suggestions_used > 0
                    ? Math.round((analytics.ai_suggestions_accepted / analytics.ai_suggestions_used) * 100)
                    : 0}%
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Security Status */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-muted-foreground" />
                <CardTitle>Security Status</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Account Status</span>
                <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  Active
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Role</span>
                <Badge variant={userWithStats.role === 'admin' ? 'default' : 'secondary'}>
                  {userWithStats.role === 'admin' ? 'Admin' : 'Agent'}
                </Badge>
              </div>
              <Separator />
              <Link href={'/dashboard/settings?tab=security' as Route}>
                <Button variant="outline" size="sm" className="w-full">
                  Security Settings
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
