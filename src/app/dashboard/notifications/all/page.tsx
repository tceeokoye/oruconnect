'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Bell, Search, Trash2, Loader2 } from 'lucide-react';
import axios from 'axios';
import { showRequestError } from '@/lib/request-error-modal';

interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export default function AllNotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchNotifications();
  }, [filter, page]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const isRead = filter === 'unread' ? false : filter === 'read' ? true : null;
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });

      if (isRead !== null) {
        params.append('isRead', isRead.toString());
      }

      const response = await axios.get(`/api/notifications?${params}`);
      setNotifications(response.data.data);
      setTotalPages(response.data.pagination.pages);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await axios.put(`/api/notifications/${notificationId}`);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      await axios.delete(`/api/notifications/${notificationId}`);
      fetchNotifications();
    } catch (error) {
      showRequestError(error, 'Failed to delete notification');
    }
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      order: 'bg-blue-100 text-blue-800',
      message: 'bg-green-100 text-green-800',
      payment: 'bg-purple-100 text-purple-800',
      dispute: 'bg-red-100 text-red-800',
      system: 'bg-yellow-100 text-yellow-800',
      job_update: 'bg-indigo-100 text-indigo-800',
      rating: 'bg-pink-100 text-pink-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  };

  const visibleNotifications = notifications.filter((notification) => {
    const query = searchTerm.trim().toLowerCase();
    return !query || `${notification.title} ${notification.message} ${notification.type}`.toLowerCase().includes(query);
  });

  return (
    <div className="mx-auto w-full max-w-4xl overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-5 sm:mb-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.history.length > 1 ? router.back() : router.push('/dashboard/client')}
              aria-label="Go back"
              className="rounded-full p-2 text-foreground transition-colors hover:bg-muted"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Notifications</h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchOpen((open) => !open);
              if (searchOpen) setSearchTerm('');
            }}
            aria-label={searchOpen ? "Close notification search" : "Search notifications"}
            aria-expanded={searchOpen}
            className="rounded-full p-2 text-foreground transition-colors hover:bg-muted"
          >
            <Search className="h-5 w-5" />
          </button>
        </div>
        {searchOpen && (
          <input
            autoFocus
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search notifications"
            aria-label="Search notifications"
            className="mt-3 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40"
          />
        )}
      </motion.div>

      {/* Filter Tabs */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-4 flex min-w-0 gap-2 overflow-x-auto pb-2 sm:mb-6 sm:gap-3"
      >
        {[
          { value: 'all', label: 'All' },
          { value: 'unread', label: 'Unread' },
          { value: 'read', label: 'Read' },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => {
              setFilter(tab.value);
              setPage(1);
            }}
            className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              filter === tab.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/70'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </motion.div>

      {/* Notifications List */}
      <div className="min-w-0 space-y-2 sm:space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12">
            <Bell className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p className="text-gray-500 text-lg">No notifications yet</p>
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No notifications match your search</p>
          </div>
        ) : (
          <>
            {visibleNotifications.map((notification, index) => (
              <motion.div
                key={notification._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`min-w-0 rounded-xl border-l-4 p-3 transition-colors sm:p-4 ${
                  notification.isRead ? 'bg-muted/40 border-border' : 'bg-primary/5 border-primary'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background text-primary">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className={`rounded px-2 py-1 text-[10px] font-medium ${getTypeColor(notification.type)}`}>
                        {notification.type.replace('_', ' ').toUpperCase()}
                      </span>
                      {!notification.isRead && (
                        <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
                      )}
                    </div>
                    <h3 className="break-words text-sm font-semibold text-foreground sm:text-base">{notification.title}</h3>
                    <p className="mt-1 break-words text-sm text-muted-foreground">{notification.message}</p>
                    <div className="mt-3 flex min-w-0 items-center justify-between gap-2">
                      <p className="min-w-0 text-xs text-muted-foreground">{formatDate(notification.createdAt)}</p>
                      <div className="flex shrink-0 items-center gap-1">
                        {!notification.isRead && (
                          <button
                            onClick={() => markAsRead(notification._id)}
                            className="whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                          >
                            Mark read
                          </button>
                        )}
                        <button
                          onClick={() => deleteNotification(notification._id)}
                          className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          title="Delete notification"
                          aria-label="Delete notification"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 flex justify-center gap-2">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
          >
            Previous
          </button>
          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`px-3 py-2 rounded-lg transition-colors ${
                  page === p
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
          >
            Next
          </button>
        </motion.div>
      )}
    </div>
  );
}
