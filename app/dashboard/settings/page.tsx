/**
 * Settings Page
 * 
 * User settings page with tabs for different setting categories:
 * - Profile settings
 * - Notification preferences
 * - Appearance customization
 * - Security settings
 * 
 * @page /dashboard/settings
 */

'use client';

import React, { useState } from 'react';
import {
  User,
  Bell,
  Palette,
  Shield,
  Save,
  RotateCcw,
  Download,
  Upload,
  Check,
  X,
  Loader2,
  Moon,
  Sun,
  Monitor,
  Mail,
  Smartphone,
  Volume2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useSettings } from '@/hooks/useSettings';
import { ThemeMode, FontSize } from '@/types/settings';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

type TabValue = 'profile' | 'notifications' | 'appearance' | 'security';

interface TabConfig {
  value: TabValue;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const TABS: TabConfig[] = [
  { value: 'profile', label: 'Profile', icon: User },
  { value: 'notifications', label: 'Notifications', icon: Bell },
  { value: 'appearance', label: 'Appearance', icon: Palette },
  { value: 'security', label: 'Security', icon: Shield },
];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

const LANGUAGE_OPTIONS = [
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
];

const TIMEZONE_OPTIONS = [
  { value: 'Europe/Istanbul', label: 'Istanbul (GMT+3)' },
  { value: 'Europe/London', label: 'London (GMT+0/+1)' },
  { value: 'America/New_York', label: 'New York (GMT-5/-4)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (GMT+9)' },
];

// ============================================================================
// PROFILE TAB COMPONENT
// ============================================================================

function ProfileTab() {
  const [formData, setFormData] = useState({
    name: 'Admin User',
    email: 'admin@novalojistik.com',
    phone: '+90 555 123 4567',
    department: 'Customer Service',
    language: 'en',
    timezone: 'Europe/Istanbul',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));

    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Kişisel Bilgiler</CardTitle>
          <CardDescription>
            Profilinizi güncelleyin ve tercihlerinizi yönetin.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-2xl font-bold text-primary-foreground">
              {formData.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <Button type="button" variant="outline" size="sm">
                <Upload className="w-4 h-4 mr-2" />
                Fotoğraf Yükle
              </Button>
              <p className="text-xs text-muted-foreground mt-1">
                JPG, PNG veya GIF. Maksimum 2MB.
              </p>
            </div>
          </div>

          <Separator />

          {/* Form Fields */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Ad Soyad</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Adınızı girin"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-posta</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="E-posta adresiniz"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Telefon</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Telefon numaranız"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="department">Departman</Label>
              <Input
                id="department"
                value={formData.department}
                onChange={e => setFormData({ ...formData, department: e.target.value })}
                placeholder="Departmanınız"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bölgesel Ayarlar</CardTitle>
          <CardDescription>
            Dil ve saat dilimi tercihlerinizi ayarlayın.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="language">Dil</Label>
              <Select
                value={formData.language}
                onValueChange={value => setFormData({ ...formData, language: value })}
              >
                <SelectTrigger id="language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGE_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="timezone">Saat Dilimi</Label>
              <Select
                value={formData.timezone}
                onValueChange={value => setFormData({ ...formData, timezone: value })}
              >
                <SelectTrigger id="timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : saveSuccess ? (
            <Check className="w-4 h-4 mr-2" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          {isSaving ? 'Kaydediliyor...' : saveSuccess ? 'Kaydedildi!' : 'Değişiklikleri Kaydet'}
        </Button>
      </div>
    </form>
  );
}

// ============================================================================
// NOTIFICATIONS TAB COMPONENT
// ============================================================================

function NotificationsTab() {
  const { notifications: settings, updateNotificationSettings, isSaving, error } = useSettings();
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleToggle = async (
    category: 'email' | 'push' | 'desktop' | 'quietHours',
    field: string,
    value: boolean
  ) => {
    setSaveSuccess(false);
    try {
      await updateNotificationSettings({
        [category]: {
          ...settings[category],
          [field]: value,
        },
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch {
      // Error is handled by the hook
    }
  };

  return (
    <div className="space-y-6">
      {/* Email Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-muted-foreground" />
            <div>
              <CardTitle>E-posta Bildirimleri</CardTitle>
              <CardDescription>E-posta yoluyla bildirim alın.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">E-posta Bildirimleri</p>
              <p className="text-sm text-muted-foreground">Tüm e-posta bildirimlerini aç/kapat</p>
            </div>
            <Switch
              checked={settings.email.enabled}
              onCheckedChange={value => handleToggle('email', 'enabled', value)}
            />
          </div>
          {settings.email.enabled && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm">Acil ticketlar</p>
                  <Switch
                    checked={settings.email.urgentTickets}
                    onCheckedChange={value => handleToggle('email', 'urgentTickets', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Atanan ticketlar</p>
                  <Switch
                    checked={settings.email.assignedTickets}
                    onCheckedChange={value => handleToggle('email', 'assignedTickets', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Bahsedilmeler</p>
                  <Switch
                    checked={settings.email.mentions}
                    onCheckedChange={value => handleToggle('email', 'mentions', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Haftalık özet</p>
                  <Switch
                    checked={settings.email.weeklyDigest}
                    onCheckedChange={value => handleToggle('email', 'weeklyDigest', value)}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Push Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-muted-foreground" />
            <div>
              <CardTitle>Push Bildirimleri</CardTitle>
              <CardDescription>Mobil cihazınıza bildirim alın.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Push Bildirimleri</p>
              <p className="text-sm text-muted-foreground">Tüm push bildirimlerini aç/kapat</p>
            </div>
            <Switch
              checked={settings.push.enabled}
              onCheckedChange={value => handleToggle('push', 'enabled', value)}
            />
          </div>
          {settings.push.enabled && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm">Acil ticketlar</p>
                  <Switch
                    checked={settings.push.urgentTickets}
                    onCheckedChange={value => handleToggle('push', 'urgentTickets', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Atanan ticketlar</p>
                  <Switch
                    checked={settings.push.assignedTickets}
                    onCheckedChange={value => handleToggle('push', 'assignedTickets', value)}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Desktop Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-muted-foreground" />
            <div>
              <CardTitle>Masaüstü Bildirimleri</CardTitle>
              <CardDescription>Tarayıcı bildirimleri ve sesler.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Masaüstü Bildirimleri</p>
              <p className="text-sm text-muted-foreground">Tarayıcı bildirimlerini aç/kapat</p>
            </div>
            <Switch
              checked={settings.desktop.enabled}
              onCheckedChange={value => handleToggle('desktop', 'enabled', value)}
            />
          </div>
          {settings.desktop.enabled && (
            <>
              <Separator />
              <div className="flex items-center justify-between">
                <p className="text-sm">Bildirim sesi</p>
                <Switch
                  checked={settings.desktop.sound}
                  onCheckedChange={value => handleToggle('desktop', 'sound', value)}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-muted-foreground" />
            <div>
              <CardTitle>Sessiz Saatler</CardTitle>
              <CardDescription>Belirli saatlerde bildirimleri susturun.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Sessiz Saatler</p>
              <p className="text-sm text-muted-foreground">Bildirimleri belirli saatlerde sessize al</p>
            </div>
            <Switch
              checked={settings.quietHours.enabled}
              onCheckedChange={value => handleToggle('quietHours', 'enabled', value)}
            />
          </div>
          {settings.quietHours.enabled && (
            <>
              <Separator />
              <div className="flex items-center gap-4">
                <div className="flex-1 space-y-2">
                  <Label>Başlangıç</Label>
                  <Input
                    type="time"
                    value={settings.quietHours.startTime}
                    onChange={e => handleToggle('quietHours', 'startTime', e.target.value as unknown as boolean)}
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Bitiş</Label>
                  <Input
                    type="time"
                    value={settings.quietHours.endTime}
                    onChange={e => handleToggle('quietHours', 'endTime', e.target.value as unknown as boolean)}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Status Messages */}
      {(error || saveSuccess) && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-lg',
          error ? 'bg-destructive/10 text-destructive' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
        )}>
          {error ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
          <span className="text-sm">{error || 'Ayarlar kaydedildi'}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// APPEARANCE TAB COMPONENT
// ============================================================================

function AppearanceTab() {
  const { appearance, updateAppearanceSettings, updateTheme, isSaving } = useSettings();
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleThemeChange = (theme: ThemeMode) => {
    updateTheme(theme);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleSettingChange = async (key: string, value: unknown) => {
    try {
      await updateAppearanceSettings({ [key]: value });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch {
      // Error handled by hook
    }
  };

  return (
    <div className="space-y-6">
      {/* Theme */}
      <Card>
        <CardHeader>
          <CardTitle>Tema</CardTitle>
          <CardDescription>Arayüz temasını seçin.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {THEME_OPTIONS.map(option => {
              const Icon = option.icon;
              const isSelected = appearance.theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleThemeChange(option.value)}
                  className={cn(
                    'flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all',
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <Icon className={cn('w-6 h-6', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                  <span className={cn('text-sm font-medium', isSelected ? 'text-primary' : '')}>
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Font Size */}
      <Card>
        <CardHeader>
          <CardTitle>Yazı Boyutu</CardTitle>
          <CardDescription>Arayüz yazı boyutunu ayarlayın.</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={appearance.fontSize}
            onValueChange={value => handleSettingChange('fontSize', value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_SIZE_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Additional Options */}
      <Card>
        <CardHeader>
          <CardTitle>Diğer Ayarlar</CardTitle>
          <CardDescription>Ek görünüm tercihleri.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Kompakt Mod</p>
              <p className="text-sm text-muted-foreground">Daha sıkışık bir arayüz kullan</p>
            </div>
            <Switch
              checked={appearance.compactMode}
              onCheckedChange={value => handleSettingChange('compactMode', value)}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Animasyonları Azalt</p>
              <p className="text-sm text-muted-foreground">Arayüz animasyonlarını minimize et</p>
            </div>
            <Switch
              checked={appearance.reducedMotion}
              onCheckedChange={value => handleSettingChange('reducedMotion', value)}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Yüksek Kontrast</p>
              <p className="text-sm text-muted-foreground">Okunabilirliği artır</p>
            </div>
            <Switch
              checked={appearance.highContrast}
              onCheckedChange={value => handleSettingChange('highContrast', value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Status */}
      {saveSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
          <Check className="w-4 h-4" />
          <span className="text-sm">Görünüm ayarları kaydedildi</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SECURITY TAB COMPONENT
// ============================================================================

function SecurityTab() {
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });

  return (
    <div className="space-y-6">
      {/* Password */}
      <Card>
        <CardHeader>
          <CardTitle>Şifre</CardTitle>
          <CardDescription>Hesap şifrenizi değiştirin.</CardDescription>
        </CardHeader>
        <CardContent>
          {!showChangePassword ? (
            <Button onClick={() => setShowChangePassword(true)}>
              Şifre Değiştir
            </Button>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Mevcut Şifre</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={passwords.current}
                  onChange={e => setPasswords({ ...passwords, current: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">Yeni Şifre</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={passwords.new}
                  onChange={e => setPasswords({ ...passwords, new: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Yeni Şifre (Tekrar)</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={passwords.confirm}
                  onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                <Button>Şifreyi Güncelle</Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowChangePassword(false);
                    setPasswords({ current: '', new: '', confirm: '' });
                  }}
                >
                  İptal
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two-Factor Authentication */}
      <Card>
        <CardHeader>
          <CardTitle>İki Faktörlü Doğrulama (2FA)</CardTitle>
          <CardDescription>
            Hesabınıza ekstra güvenlik katmanı ekleyin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/30">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium">2FA Aktif Değil</p>
                <p className="text-sm text-muted-foreground">
                  Hesabınızı korumak için 2FA&apos;yı etkinleştirin
                </p>
              </div>
            </div>
            <Button variant="outline">Etkinleştir</Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Aktif Oturumlar</CardTitle>
          <CardDescription>Hesabınıza bağlı cihazları yönetin.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">Bu Cihaz</p>
              <p className="text-sm text-muted-foreground">
                Chrome • Windows • İstanbul, Türkiye
              </p>
              <p className="text-xs text-muted-foreground">Son aktivite: Şimdi</p>
            </div>
            <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full dark:bg-green-900/30 dark:text-green-400">
              Aktif
            </span>
          </div>
          <Button variant="destructive" className="w-full">
            Tüm Diğer Oturumları Sonlandır
          </Button>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Tehlikeli Bölge</CardTitle>
          <CardDescription>
            Bu işlemler geri alınamaz. Dikkatli olun.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive">Hesabı Sil</Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabValue>('profile');
  const { resetToDefaults, exportSettings, importSettings } = useSettings();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const data = exportSettings();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'deskai-settings.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      importSettings(content);
    };
    reader.readAsText(file);
  };

  return (
    <div className="container mx-auto py-6 px-4 max-w-5xl">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Ayarlar</h1>
        <p className="text-muted-foreground mt-1">
          Hesabınızı ve uygulama tercihlerinizi yönetin.
        </p>
      </div>

      {/* Settings Tabs */}
      <Tabs value={activeTab} onValueChange={v => setActiveTab(v as TabValue)} className="space-y-6">
        <div className="flex items-center justify-between">
          <TabsList>
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <TabsTrigger key={tab.value} value={tab.value} className="gap-2">
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* Settings Actions */}
          <div className="hidden md:flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              Dışa Aktar
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4 mr-2" />
              İçe Aktar
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
            <Button variant="outline" size="sm" onClick={resetToDefaults}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Sıfırla
            </Button>
          </div>
        </div>

        <TabsContent value="profile">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsTab />
        </TabsContent>
        <TabsContent value="appearance">
          <AppearanceTab />
        </TabsContent>
        <TabsContent value="security">
          <SecurityTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
