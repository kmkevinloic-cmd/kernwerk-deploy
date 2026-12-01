import { useQuery } from '@apollo/client';
import { TEAM_OVERVIEW } from '../lib/queries';
import { Cpu, Radio, AlertTriangle, Rocket, Package, Activity } from 'lucide-react';
import { DeploymentStatusBadge } from '../components/deployments/DeploymentStatusBadge';
import { HardwareTypeBadge } from '../components/devices/HardwareTypeBadge';
import { formatDistanceToNow } from '../lib/utils';

export function Dashboard() {
  const { data, loading, error } = useQuery(TEAM_OVERVIEW, { pollInterval: 10_000 });

  if (loading) return <PageSkeleton />;
  if (error) return <div className="p-8 text-red-400">Failed to load dashboard: {error.message}</div>;

  const team = data?.myTeam;
  const stats = team?.stats;

  return (
    <div className="space-y-8 p-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-stone-100">{team?.name}</h1>
        <p className="text-sm text-stone-400 mt-1">Fleet overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Online"
          value={stats?.onlineDevices ?? 0}
          total={stats?.totalDevices ?? 0}
          icon={<Radio className="w-4 h-4 text-emerald-400" />}
          accent="emerald"
        />
        <StatCard
          label="Offline"
          value={stats?.offlineDevices ?? 0}
          total={stats?.totalDevices ?? 0}
          icon={<Cpu className="w-4 h-4 text-stone-400" />}
          accent="stone"
        />
        <StatCard
          label="Active deploys"
          value={stats?.activeDeployments ?? 0}
          icon={<Rocket className="w-4 h-4 text-amber-400" />}
          accent="amber"
        />
        <StatCard
          label="Failed deploys"
          value={stats?.failedDeployments ?? 0}
          icon={<AlertTriangle className="w-4 h-4 text-red-400" />}
          accent="red"
        />
        <StatCard
          label="Total devices"
          value={stats?.totalDevices ?? 0}
          icon={<Activity className="w-4 h-4 text-copper-400" />}
          accent="copper"
        />
        <StatCard
          label="Artifacts"
          value={stats?.totalArtifacts ?? 0}
          icon={<Package className="w-4 h-4 text-violet-400" />}
          accent="violet"
        />
      </div>

      {/* Recent deployments */}
      <section>
        <h2 className="text-sm font-medium text-stone-400 uppercase tracking-widest mb-4">
          Recent deployments
        </h2>
        {team?.deployments?.length === 0 ? (
          <EmptyState message="No deployments yet — push your first firmware." />
        ) : (
          <div className="divide-y divide-stone-800 rounded-xl border border-stone-800 bg-stone-900/50">
            {team?.deployments?.map((d: any) => (
              <div key={d.id} className="flex items-center justify-between px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-stone-100 truncate">{d.name}</span>
                    <DeploymentStatusBadge status={d.status} />
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <HardwareTypeBadge type={d.artifact.hardwareType} />
                    <span className="text-xs text-stone-500">
                      {d.artifact.name} v{d.artifact.version}
                    </span>
                    <span className="text-xs text-stone-600">·</span>
                    <span className="text-xs text-stone-500">
                      {d.progress.succeeded}/{d.progress.total} devices
                    </span>
                  </div>
                </div>
                <div className="text-xs text-stone-500 ml-4 shrink-0">
                  {formatDistanceToNow(d.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value, total, icon, accent }: {
  label: string;
  value: number;
  total?: number;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-stone-800 bg-stone-900/50 px-5 py-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-stone-400 uppercase tracking-widest">{label}</span>
        {icon}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold text-stone-100">{value}</span>
        {total !== undefined && (
          <span className="text-sm text-stone-500">/ {total}</span>
        )}
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-stone-800 px-6 py-10 text-center">
      <p className="text-sm text-stone-500">{message}</p>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="p-8 space-y-8 animate-pulse">
      <div className="h-7 w-48 bg-stone-800 rounded" />
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 bg-stone-800 rounded-xl" />
        ))}
      </div>
      <div className="h-48 bg-stone-800 rounded-xl" />
    </div>
  );
}
