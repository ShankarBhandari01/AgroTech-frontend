import DashboardCriticalBanner from '../../components/admin-dashboard/dashboard-critical-banner';
import { useDashboardData } from '@/hooks/useDashboardData';

const AdminDashboard: React.FC = () => {
  const dashboard = useDashboardData('south-uk');
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="p-3 md:p-6 space-y-4 md:space-y-6">
        {/* Critical banner */}
        <DashboardCriticalBanner
          data={dashboard.stats.data}
          loading={dashboard.stats.isLoading}
          error={dashboard.stats.error}
        />
      </div>
    </div>
  )
}
export default AdminDashboard;