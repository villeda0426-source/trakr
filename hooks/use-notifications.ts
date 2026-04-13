import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useNotificationsStore } from '@/stores/notifications-store';
import { useAuthStore } from '@/stores/auth-store';
import type { AppNotification } from '@/lib/supabase';

// ─── Module-level singleton ───────────────────────────────────────────────────
// useNotifications() is called from both the root layout and the notifications
// screen simultaneously. A single shared channel prevents the
// "cannot add postgres_changes callbacks after subscribe()" error.
// We track the subscribed user so the channel is rebuilt only on user change.

let channel: ReturnType<typeof supabase.channel> | null = null;
let subscribedUserId: string | null = null;

async function fetchNotifications(userId: string) {
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (data) useNotificationsStore.getState().setNotifications(data as AppNotification[]);
}

function openChannel(userId: string) {
  subscribedUserId = userId;
  channel = supabase
    .channel('notifications-realtime')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        useNotificationsStore.getState().addNotification(payload.new as AppNotification);
      }
    )
    .subscribe();
}

function closeChannel() {
  if (channel) {
    supabase.removeChannel(channel);
    channel = null;
    subscribedUserId = null;
  }
}
// ─────────────────────────────────────────────────────────────────────────────

export function useNotifications() {
  const store = useNotificationsStore();
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user) {
      closeChannel();
      return;
    }

    // Already subscribed for this user — just refresh data, no new channel needed
    if (subscribedUserId === user.id && channel !== null) {
      fetchNotifications(user.id);
      return;
    }

    // User changed or first mount: (re)open channel
    closeChannel();
    fetchNotifications(user.id);
    openChannel(user.id);

    // No cleanup returned: the channel intentionally outlives individual
    // component mounts. It is torn down when the user changes or logs out
    // (the next effect run with a different user.id handles that).
  }, [user?.id]);

  async function markRead(id: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    store.markRead(id);
  }

  async function markAllRead() {
    if (!user) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    store.markAllRead();
  }

  return {
    notifications: store.notifications,
    unreadCount: store.unreadCount,
    markRead,
    markAllRead,
    refresh: () => user && fetchNotifications(user.id),
  };
}
