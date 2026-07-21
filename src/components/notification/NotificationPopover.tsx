'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCircle2, AlertTriangle, Info, ShieldAlert, X } from 'lucide-react';

// Mock data for now, you can hook this up to the real API later
const initialNotifications = [
  {
    id: '1',
    type: 'critical',
    title: 'Fall Armyworm Outbreak',
    message: 'New outbreak reported in North Rift Valley affecting 45 farmers.',
    time: '5m ago',
    read: false,
  },
  {
    id: '2',
    type: 'warning',
    title: 'High Rainfall Expected',
    message: 'Flood risk is elevated in Western Province for the next 48h.',
    time: '2h ago',
    read: false,
  },
  {
    id: '3',
    type: 'success',
    title: 'Intervention Completed',
    message: 'Extension worker John Doe resolved 3 alerts in Eastern Region.',
    time: '5h ago',
    read: true,
  }
];

export default function NotificationPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const popoverRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Real-time WebSocket listener for high risk alerts
  useEffect(() => {
    import('@/lib/services').then(({ socketService, getAuthRepository }) => {
      const token = getAuthRepository().getToken();
      socketService.connect(token || undefined);

      const handleHighRiskAlert = (data: any) => {
        const newNotif = {
          id: String(Date.now()),
          type: 'critical',
          title: 'High Risk Farmer Detected',
          message: `${data.farmerName || 'Farmer'} crossed vulnerability threshold (Risk Score: ${data.riskScore || data.vulnerabilityScore || 75}%)`,
          time: 'Just now',
          read: false,
        };
        setNotifications((prev) => [newNotif, ...prev]);
      };
      
      socketService.on('HIGH_RISK_FARMER_DETECTED', handleHighRiskAlert);

      return () => {
        socketService.off('HIGH_RISK_FARMER_DETECTED', handleHighRiskAlert);
      };
    });
  }, []);

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const removeNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'critical': return <ShieldAlert className="w-5 h-5 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-orange-500" />;
      case 'success': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      default: return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="relative" ref={popoverRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-lg transition-colors ${isOpen ? 'bg-stone-100 text-stone-800' : 'text-stone-500 hover:bg-stone-100'}`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-stone-200 overflow-hidden z-50 origin-top-right"
          >
            <div className="p-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
              <h3 className="font-semibold text-stone-800 flex items-center gap-2">
                Notifications
                {unreadCount > 0 && (
                  <span className="bg-stone-200 text-stone-700 py-0.5 px-2 rounded-full text-xs">{unreadCount} new</span>
                )}
              </h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs text-forest-600 hover:text-forest-700 font-medium transition-colors"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              <AnimatePresence>
                {notifications.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-8 text-center text-stone-500"
                  >
                    <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Bell className="w-5 h-5 text-stone-400" />
                    </div>
                    <p className="text-sm">You're all caught up!</p>
                  </motion.div>
                ) : (
                  notifications.map((notif) => (
                    <motion.div
                      key={notif.id}
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20, backgroundColor: '#fef2f2' }}
                      className={`relative p-4 border-b border-stone-50 hover:bg-stone-50 transition-colors group cursor-pointer ${notif.read ? 'opacity-70' : 'bg-blue-50/20'}`}
                      onClick={() => setNotifications(notifications.map(n => n.id === notif.id ? { ...n, read: true } : n))}
                    >
                      <div className="flex gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                          {getIcon(notif.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium text-stone-800 ${notif.read ? '' : 'font-semibold'}`}>
                            {notif.title}
                          </p>
                          <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">
                            {notif.message}
                          </p>
                          <p className="text-[10px] text-stone-400 mt-1 font-medium">
                            {notif.time}
                          </p>
                        </div>
                        <button
                          onClick={(e) => removeNotification(notif.id, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-stone-400 hover:text-red-500 transition-all absolute top-2 right-2 rounded-md hover:bg-white shadow-sm"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {!notif.read && (
                        <div className="absolute top-1/2 -translate-y-1/2 left-1.5 w-1.5 h-1.5 bg-blue-500 rounded-full" />
                      )}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>

            {notifications.length > 0 && (
              <div className="p-2 border-t border-stone-100 bg-stone-50/50 text-center">
                <button className="text-xs text-stone-500 hover:text-stone-800 font-medium p-2 w-full transition-colors">
                  View all notifications
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
