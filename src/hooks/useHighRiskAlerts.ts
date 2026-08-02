import { useState, useEffect } from 'react';
import { socketService, getAuthRepository } from '@/lib/services';
import { useSession } from '@/components/providers/SessionProvider';

export function useHighRiskAlerts(activeTab: string, refetch: () => void) {
  const [recentAlert, setRecentAlert] = useState<{ farmerName: string; riskScore: number } | null>(null);
  const { isAuthenticated } = useSession();

  useEffect(() => {
    if (!isAuthenticated) return;

    const token = getAuthRepository().getToken();
    if (!token) return;

    socketService.connect(token);

    const handleAlert = (data: { farmerId?: string; riskScore?: number; tenantId?: string; farmerName?: string }) => {
      setRecentAlert({
        farmerName: data.farmerName || 'Unknown Farmer',
        riskScore: data.riskScore || 0,
      });
      if (activeTab === 'high_risk') {
        refetch();
      }
      setTimeout(() => setRecentAlert(null), 5000);
    };

    socketService.on('HIGH_RISK_FARMER_DETECTED', handleAlert);
    socketService.on('highRiskFarmerDetected', handleAlert);

    return () => {
      socketService.off('HIGH_RISK_FARMER_DETECTED', handleAlert);
      socketService.off('highRiskFarmerDetected', handleAlert);
    };
  }, [isAuthenticated, activeTab, refetch]);

  return { recentAlert };
}
