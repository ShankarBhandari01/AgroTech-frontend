import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthRepository } from '@/lib/services';

export function useHighRiskAlerts(activeTab: string, refetch: () => void) {
  const [recentAlert, setRecentAlert] = useState<{ farmerName: string, riskScore: number } | null>(null);

  useEffect(() => {
    const token = getAuthRepository().getToken();
    if (!token) return;

    const socket: Socket = io(process.env.NEXT_PUBLIC_SOCKET_URL_DEMO || 'http://localhost:3000', {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('highRiskFarmerDetected', (data: { farmerId: string, riskScore: number, tenantId: string, farmerName: string }) => {
      setRecentAlert({ farmerName: data.farmerName, riskScore: data.riskScore });
      if (activeTab === 'high_risk') {
        refetch();
      }
      setTimeout(() => setRecentAlert(null), 5000);
    });

    return () => {
      socket.disconnect();
    };
  }, [activeTab, refetch]);

  return { recentAlert };
}
