import React, { useEffect, useState } from 'react';
import i18n from '../i18n';
import { notificationsApi } from '../api/client';

// Placeholder: polls /notifications every 30 seconds for unread count
const NotificationBell: React.FC = () => {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const data = await notificationsApi.list(true);
        setUnread(data.unread_count ?? 0);
      } catch (e) {
        // silently fail — user may not be logged in yet
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative cursor-pointer" title={i18n.t('Notifications')}>
      <span className="text-white text-xl">🔔</span>
      {unread > 0 && (
        <span className="absolute -top-1 -right-2 bg-red-600 text-white rounded-full text-xs w-4 h-4 flex items-center justify-center">
          {unread}
        </span>
      )}
    </div>
  );
};

export default NotificationBell;
