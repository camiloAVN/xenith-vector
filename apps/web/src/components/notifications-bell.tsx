'use client';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useNotifications,
  useUnreadCount,
  useMarkAsRead,
  useMarkAllAsRead,
} from '@/modules/notifications/hooks/use-notifications';

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
}

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h}h`;
  return `hace ${Math.floor(h / 24)}d`;
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { data: notifications = [] } = useNotifications();
  const { data: unreadData } = useUnreadCount();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();
  const unreadCount = unreadData?.count ?? 0;

  function handleClick(n: Notification) {
    markAsRead.mutate(n.id);
    if (n.link) {
      router.push(n.link);
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-xl p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-200"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-9 z-20 w-80 rounded-xl border border-white/10 bg-slate-900 shadow-xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-sm font-semibold text-white">Notificaciones</span>
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllAsRead.mutate()}
                  className="text-xs text-indigo-400 hover:text-indigo-300"
                >
                  Marcar todas como leídas
                </button>
              )}
            </div>
            <div className="max-h-80 divide-y divide-white/5 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="p-4 text-center text-sm text-slate-500">Sin notificaciones</p>
              ) : (
                (notifications as Notification[]).slice(0, 10).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => handleClick(n)}
                    className={`w-full px-4 py-3 text-left hover:bg-white/5 ${!n.isRead ? 'bg-indigo-500/5' : ''}`}
                  >
                    <div className="flex items-start gap-2">
                      <div
                        className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${
                          !n.isRead ? 'bg-indigo-400' : 'bg-transparent'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">{n.title}</p>
                        <p className="truncate text-xs text-slate-400">{n.message}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{timeAgo(n.createdAt)}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
