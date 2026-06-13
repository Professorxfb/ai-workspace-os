import { redirect } from 'next/navigation';
import { getUser, getProfile } from '@/lib/auth';
import { Shell } from '@/components/workspace/shell';

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/login');
  const profile = await getProfile();
  return <Shell user={user} profile={profile}>{children}</Shell>;
}
