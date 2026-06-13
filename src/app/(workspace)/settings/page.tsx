'use client';

import { useEffect, useState } from 'react';
import { Settings, User, Palette, Bell, Shield, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { createBrowserSupabase } from '@/lib/supabase/server';
import Link from 'next/link';

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [usage, setUsage] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const supabase = createBrowserSupabase();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        setProfile(data);
      }
      const res = await fetch('/api/analytics/usage');
      if (res.ok) setUsage(await res.json());
      setLoading(false);
    })();
  }, []);

  const save = async () => {
    if (!profile) return;
    const supabase = createBrowserSupabase();
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name,
        bio: profile.bio,
        preferred_model: profile.preferred_model,
        theme: profile.theme,
        preferences: profile.preferences,
      })
      .eq('id', profile.id);
    if (error) toast.error(error.message);
    else toast.success('Settings saved');
  };

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Settings className="h-6 w-6" /> Settings
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">
              <User className="mr-1 h-3 w-3" /> Profile
            </TabsTrigger>
            <TabsTrigger value="appearance">
              <Palette className="mr-1 h-3 w-3" /> Appearance
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="mr-1 h-3 w-3" /> Notifications
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="mr-1 h-3 w-3" /> Security
            </TabsTrigger>
            <TabsTrigger value="usage">
              <BarChart3 className="mr-1 h-3 w-3" /> Usage
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-3">
            <Card className="p-4">
              <h3 className="mb-3 font-semibold">Public profile</h3>
              <div className="space-y-3">
                <div>
                  <Label>Full name</Label>
                  <Input value={profile?.full_name || ''} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
                </div>
                <div>
                  <Label>Bio</Label>
                  <Textarea
                    value={profile?.bio || ''}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    rows={3}
                    placeholder="Tell us about yourself"
                  />
                </div>
                <div>
                  <Label>Default model</Label>
                  <Select
                    value={profile?.preferred_model || 'MiniMax-M3'}
                    onValueChange={(v) => setProfile({ ...profile, preferred_model: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MiniMax-M3">MiniMax-M3 (default)</SelectItem>
                      <SelectItem value="openai/gpt-4o">GPT-4o</SelectItem>
                      <SelectItem value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</SelectItem>
                      <SelectItem value="google/gemini-2.0-flash">Gemini 2.0 Flash</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={save}>Save changes</Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-3">
            <Card className="p-4">
              <h3 className="mb-3 font-semibold">Theme</h3>
              <div>
                <Label>Color theme</Label>
                <Select
                  value={profile?.theme || 'system'}
                  onValueChange={(v) => {
                    setProfile({ ...profile, theme: v });
                    if (v === 'dark') document.documentElement.classList.add('dark');
                    else if (v === 'light') document.documentElement.classList.remove('dark');
                    else document.documentElement.classList.toggle('dark', window.matchMedia('(prefers-color-scheme: dark)').matches);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="system">System</SelectItem>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-3">
            <Card className="p-4">
              <h3 className="mb-3 font-semibold">Notifications</h3>
              <div className="space-y-3">
                {['emailDigest', 'researchComplete', 'agentComplete', 'usageAlerts'].map((k) => (
                  <div key={k} className="flex items-center justify-between">
                    <Label className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</Label>
                    <Switch
                      checked={profile?.preferences?.notifications?.[k] ?? true}
                      onCheckedChange={(v) =>
                        setProfile({
                          ...profile,
                          preferences: {
                            ...profile?.preferences,
                            notifications: { ...profile?.preferences?.notifications, [k]: v },
                          },
                        })
                      }
                    />
                  </div>
                ))}
                <Button onClick={save}>Save</Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-3">
            <Card className="p-4">
              <h3 className="mb-3 font-semibold">Security</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Two-factor authentication</Label>
                    <p className="text-xs text-muted-foreground">Add an extra layer of security</p>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>API keys</Label>
                    <p className="text-xs text-muted-foreground">Manage your encrypted provider keys</p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/settings/api-keys">Manage</Link>
                  </Button>
                </div>
                <div className="rounded border bg-muted/50 p-3 text-sm">
                  <p className="font-semibold">🔒 Your data is protected</p>
                  <p className="text-muted-foreground">
                    All API keys are encrypted with AES-256-GCM. All chats are protected by Supabase RLS. You can export or delete your data anytime.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="usage" className="space-y-3">
            {usage && (
              <Card className="p-4">
                <h3 className="mb-3 font-semibold">Last 30 days</h3>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded border p-3">
                    <p className="text-xs text-muted-foreground">Total requests</p>
                    <p className="text-2xl font-bold">{usage.summary.totalRequests.toLocaleString()}</p>
                  </div>
                  <div className="rounded border p-3">
                    <p className="text-xs text-muted-foreground">Total tokens</p>
                    <p className="text-2xl font-bold">{usage.summary.totalTokens.toLocaleString()}</p>
                  </div>
                  <div className="rounded border p-3">
                    <p className="text-xs text-muted-foreground">Estimated cost</p>
                    <p className="text-2xl font-bold">${usage.summary.totalCost.toFixed(4)}</p>
                  </div>
                </div>
                <div className="mt-4">
                  <h4 className="mb-2 text-sm font-semibold">By model</h4>
                  <div className="space-y-1">
                    {usage.byModel.map((m: any) => (
                      <div key={m.model} className="flex items-center justify-between text-sm">
                        <span className="truncate">{m.model}</span>
                        <span className="text-muted-foreground">
                          {m.requests} req · {m.tokens.toLocaleString()} tok · ${m.cost.toFixed(4)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
