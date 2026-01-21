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
import Link from 'next/link';
import {
  User,
  Bell,
  Palette,
  Shield,
  Save,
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
  Users,
  ChevronRight,
  Eye,
  EyeOff,
  Globe,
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
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { updatePasswordAction } from '@/actions/auth-actions';
import { updatePasswordSchema } from '@/lib/utils/sanitize';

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
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || 'Admin User',
    email: user?.email || 'admin@novalojistik.com',
    phone: '+90 555 123 4567',
    department: 'Customer Service',
    language: 'en',
    timezone: 'Europe/Istanbul',
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar_url || null);
  const [avatarFile, setAvatarFile] = useState<string | null>(null); // New avatar file to upload
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      alert('File size must be less than 2MB');
      return;
    }

    // Validate file type
    if (!file.type.match(/image\/(jpeg|jpg|png|gif)/)) {
      alert('Only JPG, PNG, and GIF files are allowed');
      return;
    }

    // Convert to base64 for preview
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = reader.result as string;
      
      // Set preview and store file for later upload
      setAvatarUrl(base64Data);
      setAvatarFile(base64Data);
    };
    
    reader.onerror = () => {
      alert('Failed to read file');
    };
    
    reader.readAsDataURL(file)
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // Upload avatar if changed
      if (avatarFile && user?.id) {
        const { updateUserAvatarAction } = await import('@/actions/auth-actions');
        const avatarResult = await updateUserAvatarAction(avatarFile);
        
        if (!avatarResult.success) {
          alert(avatarResult.error || 'Failed to upload photo');
        }
      }

      // Update user profile
      if (user?.id) {
        const { updateUserAction } = await import('@/actions/auth-actions');
        const result = await updateUserAction(user.id, {
          name: formData.name,
        });
        
        if (!result.success) {
          alert(result.error || 'Failed to update profile');
          setIsSaving(false);
          return;
        }
      }

      setIsSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      
      // Reload page to update all user data
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      console.error('Save failed:', error);
      alert('Failed to save changes');
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/20">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Update your profile and manage your preferences.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img 
                src={avatarUrl} 
                alt="Profile" 
                className="w-20 h-20 rounded-full object-cover ring-4 ring-primary/20 shadow-lg"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center text-2xl font-bold text-primary-foreground shadow-lg ring-4 ring-primary/20">
                {formData.name.split(' ').map(n => n[0]).join('')}
              </div>
            )}
            <div>
              <Button 
                type="button" 
                variant="outline" 
                size="sm"
                className="backdrop-blur-sm hover:bg-primary/10 transition-all"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Photo
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif"
                className="hidden"
                onChange={handleAvatarUpload}
              />
              <p className="text-xs text-muted-foreground mt-1">
                JPG, PNG or GIF. Maximum 2MB.
              </p>
            </div>
          </div>

          <Separator gradient />

          {/* Form Fields */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter your name"
                className="bg-background/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="Your email address"
                className="bg-background/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Your phone number"
                className="bg-background/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={formData.department}
                onChange={e => setFormData({ ...formData, department: e.target.value })}
                placeholder="Your department"
                className="bg-background/50"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
              <Globe className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <CardTitle>Regional Settings</CardTitle>
              <CardDescription>
                Set your language and timezone preferences.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="language">Language</Label>
              <Select
                value={formData.language}
                onValueChange={value => setFormData({ ...formData, language: value })}
              >
                <SelectTrigger id="language" className="bg-background/50">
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
              <Label htmlFor="timezone">Timezone</Label>
              <Select
                value={formData.timezone}
                onValueChange={value => setFormData({ ...formData, timezone: value })}
              >
                <SelectTrigger id="timezone" className="bg-background/50">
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
        <Button type="submit" disabled={isSaving} className="bg-gradient-to-r from-primary to-purple-500 hover:opacity-90 transition-opacity">
          {isSaving ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : saveSuccess ? (
            <Check className="w-4 h-4 mr-2" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          {isSaving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Changes'}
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
              <Mail className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <CardTitle>Email Notifications</CardTitle>
              <CardDescription>Receive notifications via email.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Email Notifications</p>
              <p className="text-sm text-muted-foreground">Enable/disable all email notifications</p>
            </div>
            <Switch
              checked={settings.email.enabled}
              onCheckedChange={value => handleToggle('email', 'enabled', value)}
            />
          </div>
          {settings.email.enabled && (
            <>
              <Separator gradient />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm">Urgent tickets</p>
                  <Switch
                    checked={settings.email.urgentTickets}
                    onCheckedChange={value => handleToggle('email', 'urgentTickets', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Assigned tickets</p>
                  <Switch
                    checked={settings.email.assignedTickets}
                    onCheckedChange={value => handleToggle('email', 'assignedTickets', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Mentions</p>
                  <Switch
                    checked={settings.email.mentions}
                    onCheckedChange={value => handleToggle('email', 'mentions', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Weekly digest</p>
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/20">
              <Smartphone className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <CardTitle>Push Notifications</CardTitle>
              <CardDescription>Receive notifications on your mobile device.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Push Notifications</p>
              <p className="text-sm text-muted-foreground">Enable/disable all push notifications</p>
            </div>
            <Switch
              checked={settings.push.enabled}
              onCheckedChange={value => handleToggle('push', 'enabled', value)}
            />
          </div>
          {settings.push.enabled && (
            <>
              <Separator gradient />
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm">Urgent tickets</p>
                  <Switch
                    checked={settings.push.urgentTickets}
                    onCheckedChange={value => handleToggle('push', 'urgentTickets', value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm">Assigned tickets</p>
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20">
              <Volume2 className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <CardTitle>Desktop Notifications</CardTitle>
              <CardDescription>Browser notifications and sounds.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Desktop Notifications</p>
              <p className="text-sm text-muted-foreground">Enable/disable browser notifications</p>
            </div>
            <Switch
              checked={settings.desktop.enabled}
              onCheckedChange={value => handleToggle('desktop', 'enabled', value)}
            />
          </div>
          {settings.desktop.enabled && (
            <>
              <Separator gradient />
              <div className="flex items-center justify-between">
                <p className="text-sm">Notification sound</p>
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20">
              <Clock className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <CardTitle>Quiet Hours</CardTitle>
              <CardDescription>Mute notifications during specific hours.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Quiet Hours</p>
              <p className="text-sm text-muted-foreground">Silence notifications during specific hours</p>
            </div>
            <Switch
              checked={settings.quietHours.enabled}
              onCheckedChange={value => handleToggle('quietHours', 'enabled', value)}
            />
          </div>
          {settings.quietHours.enabled && (
            <>
              <Separator gradient />
              <div className="flex items-center gap-4">
                <div className="flex-1 space-y-2">
                  <Label>Start</Label>
                  <Input
                    type="time"
                    value={settings.quietHours.startTime}
                    onChange={e => handleToggle('quietHours', 'startTime', e.target.value as unknown as boolean)}
                    className="bg-background/50"
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <Label>End</Label>
                  <Input
                    type="time"
                    value={settings.quietHours.endTime}
                    onChange={e => handleToggle('quietHours', 'endTime', e.target.value as unknown as boolean)}
                    className="bg-background/50"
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
          'flex items-center gap-2 p-4 rounded-xl backdrop-blur-sm',
          error ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20'
        )}>
          {error ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
          <span className="text-sm font-medium">{error || 'Settings saved'}</span>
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/20">
              <Palette className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Theme</CardTitle>
              <CardDescription>Choose your interface theme.</CardDescription>
            </div>
          </div>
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
                    'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-300',
                    isSelected
                      ? 'border-primary bg-gradient-to-br from-primary/10 to-purple-500/10 shadow-lg shadow-primary/10'
                      : 'border-border hover:border-primary/50 hover:bg-muted/30'
                  )}
                >
                  <div className={cn(
                    'p-2 rounded-lg transition-all',
                    isSelected ? 'bg-primary/20' : 'bg-muted'
                  )}>
                    <Icon className={cn('w-6 h-6', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                  </div>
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
              <Monitor className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <CardTitle>Font Size</CardTitle>
              <CardDescription>Adjust interface font size.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Select
            value={appearance.fontSize}
            onValueChange={value => handleSettingChange('fontSize', value)}
          >
            <SelectTrigger className="w-48 bg-background/50">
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20">
              <Palette className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <CardTitle>Other Settings</CardTitle>
              <CardDescription>Additional appearance preferences.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Compact Mode</p>
              <p className="text-sm text-muted-foreground">Use a more compact interface</p>
            </div>
            <Switch
              checked={appearance.compactMode}
              onCheckedChange={value => handleSettingChange('compactMode', value)}
            />
          </div>
          <Separator gradient />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Reduce Animations</p>
              <p className="text-sm text-muted-foreground">Minimize interface animations</p>
            </div>
            <Switch
              checked={appearance.reducedMotion}
              onCheckedChange={value => handleSettingChange('reducedMotion', value)}
            />
          </div>
          <Separator gradient />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">High Contrast</p>
              <p className="text-sm text-muted-foreground">Improve readability</p>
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
        <div className="flex items-center gap-2 p-4 rounded-xl bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20 backdrop-blur-sm">
          <Check className="w-4 h-4" />
          <span className="text-sm font-medium">Appearance settings saved</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SECURITY TAB COMPONENT
// ============================================================================

function SecurityTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });

  const handlePasswordUpdate = async () => {
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'User not found',
        variant: 'destructive',
      });
      return;
    }

    // Validate with schema
    try {
      updatePasswordSchema.parse({
        currentPassword: passwords.current,
        newPassword: passwords.new,
        confirmPassword: passwords.confirm,
      });
    } catch (error: any) {
      toast({
        title: 'Validation Error',
        description: error.errors?.[0]?.message || 'Please check your inputs',
        variant: 'destructive',
      });
      return;
    }

    setIsUpdating(true);

    try {
      const result = await updatePasswordAction(
        user.id,
        passwords.current,
        passwords.new
      );

      if (result.success) {
        toast({
          title: 'Success',
          description: 'Your password has been updated successfully',
        });
        // Reset form and hide
        setPasswords({ current: '', new: '', confirm: '' });
        setShowChangePassword(false);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update password',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Password */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/20">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Password</CardTitle>
              <CardDescription>Change your account password.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!showChangePassword ? (
            <Button 
              onClick={() => setShowChangePassword(true)}
              className="bg-gradient-to-r from-primary to-purple-500 hover:opacity-90 transition-opacity"
            >
              Change Password
            </Button>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current-password">Current Password</Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showPasswords.current ? 'text' : 'password'}
                    value={passwords.current}
                    onChange={e => setPasswords({ ...passwords, current: e.target.value })}
                    className="pr-10 bg-background/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPasswords.new ? 'text' : 'password'}
                    value={passwords.new}
                    onChange={e => setPasswords({ ...passwords, new: e.target.value })}
                    className="pr-10 bg-background/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showPasswords.confirm ? 'text' : 'password'}
                    value={passwords.confirm}
                    onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                    className="pr-10 bg-background/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handlePasswordUpdate}
                  disabled={isUpdating || !passwords.current || !passwords.new || !passwords.confirm}
                  className="bg-gradient-to-r from-primary to-purple-500 hover:opacity-90 transition-opacity"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Password'
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowChangePassword(false);
                    setPasswords({ current: '', new: '', confirm: '' });
                    setShowPasswords({ current: false, new: false, confirm: false });
                  }}
                  disabled={isUpdating}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two-Factor Authentication */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20">
              <Shield className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <CardTitle>Two-Factor Authentication (2FA)</CardTitle>
              <CardDescription>
                Add an extra layer of security to your account.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="font-medium">2FA Not Active</p>
                <p className="text-sm text-muted-foreground">
                  Enable 2FA to protect your account
                </p>
              </div>
            </div>
            <Button variant="outline" className="hover:bg-amber-500/10 hover:border-amber-500/30">Enable</Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
              <Monitor className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <CardTitle>Active Sessions</CardTitle>
              <CardDescription>Manage devices connected to your account.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-green-500/5 border border-green-500/20">
            <div>
              <p className="font-medium">This Device</p>
              <p className="text-sm text-muted-foreground">
                Chrome • Windows • Istanbul, Turkey
              </p>
              <p className="text-xs text-muted-foreground">Last activity: Just now</p>
            </div>
            <span className="px-3 py-1 text-xs font-medium bg-green-500/20 text-green-600 dark:text-green-400 rounded-full">
              Active
            </span>
          </div>
          <Button variant="destructive" className="w-full">
            End All Other Sessions
          </Button>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="bg-gradient-to-br from-destructive/5 to-red-500/5 border-destructive/30 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-destructive/20">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                These actions are irreversible. Be careful.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" className="shadow-lg shadow-destructive/20">Delete Account</Button>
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

  return (
    <div className="container mx-auto max-w-5xl">
      {/* Page Header */}
      <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your account and application preferences.
          </p>
        </div>

      {/* Admin Quick Actions */}
      <AdminSection />

      {/* Settings Tabs */}
      <Tabs value={activeTab} onValueChange={v => setActiveTab(v as TabValue)} className="space-y-6">
        <div className="flex items-center justify-between">
          <TabsList className="bg-muted/50 backdrop-blur-sm">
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

// ============================================================================
// ADMIN SECTION COMPONENT
// ============================================================================

function AdminSection() {
  const { user, isLoading } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Don't show anything while loading or if not admin
  if (isLoading || !isAdmin) {
    return null;
  }

  return (
    <div className="mb-8">
      <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
        <Shield className="w-5 h-5 text-primary" />
        Admin Panel
      </h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* User Management Card */}
        <Link href="/dashboard/settings/users">
          <Card className="bg-gradient-to-br from-card to-primary/5 border-primary/20 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300 cursor-pointer group">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/20">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">User Management</CardTitle>
                    <CardDescription className="text-sm">
                      Manage agent and admin accounts
                    </CardDescription>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </div>
            </CardHeader>
          </Card>
        </Link>
      </div>
      <Separator gradient className="mt-8" />
    </div>
  );
}
