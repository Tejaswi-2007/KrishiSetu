
import React, { useCallback, useEffect, useState } from 'react';
import {
  notificationsApi,
  type Notification,
} from '../../api/client';
import i18n from '../../i18n';

// Safely extract API error messages
const getErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  const err = error as {
    detail?: unknown;
    message?: string;
  };

  if (typeof err?.detail === 'string') {
    return err.detail;
  }

  if (Array.isArray(err?.detail)) {
    return err.detail
      .map((item: any) =>
        typeof item?.msg === 'string' ? item.msg : String(item)
      )
      .join(', ');
  }

  return err?.message || fallback;
};

const FarmerNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<number | null>(null);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    setLoading(true);

    try {
      const data = await notificationsApi.list(false);

      setNotifications(data?.items ?? []);
      setError(null);
    } catch (err) {
      setError(
        getErrorMessage(err, 'Failed to load notifications.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  // Mark individual notification as read
  const markRead = async (id: number) => {
    setMarkingId(id);

    try {
      await notificationsApi.markRead(id);

      setNotifications(prev =>
        prev.map(notification =>
          notification.id === id
            ? { ...notification, is_read: true }
            : notification
        )
      );
    } catch (err) {
      alert(
        getErrorMessage(err, 'Failed to mark notification as read.')
      );
    } finally {
      setMarkingId(null);
    }
  };

  // Mark all notifications as read
  const markAllRead = async () => {
    setMarkingAll(true);

    try {
      await notificationsApi.markAllRead();

      setNotifications(prev =>
        prev.map(notification => ({
          ...notification,
          is_read: true,
        }))
      );
    } catch (err) {
      alert(
        getErrorMessage(err, 'Failed to mark all notifications as read.')
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications.filter(
    notification => !notification.is_read
  ).length;

  // Loading state
  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        {i18n.t('Loading...')}
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600 mb-4">{error}</p>

        <button
          onClick={() => void fetchNotifications()}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
        >
          {i18n.t('Retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">

      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold">
            {i18n.t('Notifications')}
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            {unreadCount} {i18n.t('unread notifications')}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => void fetchNotifications()}
            className="border px-3 py-2 rounded-lg hover:bg-gray-50"
          >
            {i18n.t('Refresh')}
          </button>

          {unreadCount > 0 && (
            <button
              onClick={() => void markAllRead()}
              disabled={markingAll}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg"
            >
              {markingAll
                ? i18n.t('Saving...')
                : i18n.t('Mark all read')}
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {notifications.length === 0 ? (
        <div className="bg-white border rounded-xl p-8 text-center">
          <h3 className="text-lg font-semibold mb-2">
            {i18n.t('No notifications.')}
          </h3>

          <p className="text-gray-500 text-sm">
            {i18n.t('You are all caught up.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">

          {notifications.map(notification => (
            <div
              key={notification.id}
              className={`border rounded-xl p-4 transition ${notification.is_read
                  ? 'bg-gray-50'
                  : 'bg-white border-blue-200 shadow-sm'
                }`}
            >
              <div className="flex justify-between items-start gap-4">

                <div className="min-w-0 flex-1">

                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">
                      {notification.title}
                    </h3>

                    {!notification.is_read && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    )}
                  </div>

                  {notification.message && (
                    <p className="text-sm text-gray-600 mb-2">
                      {notification.message}
                    </p>
                  )}

                  <p className="text-xs text-gray-400">
                    {notification.created_at
                      ? new Date(
                        notification.created_at
                      ).toLocaleString()
                      : ''}
                  </p>
                </div>

                {!notification.is_read && (
                  <button
                    onClick={() => void markRead(notification.id)}
                    disabled={markingId === notification.id}
                    className="text-blue-600 hover:text-blue-800 text-sm underline whitespace-nowrap disabled:opacity-50"
                  >
                    {markingId === notification.id
                      ? i18n.t('Saving...')
                      : i18n.t('Mark read')}
                  </button>
                )}

                {notification.is_read && (
                  <span className="text-xs text-green-600 whitespace-nowrap">
                    {i18n.t('Read')}
                  </span>
                )}

              </div>
            </div>
          ))}

        </div>
      )}
    </div>
  );
};

export default FarmerNotifications;
