import { Stats } from "@/hooks/useApi";
import { formatUptime, formatMemory } from "@/utils/formatters";
import { List, Play, Clock, CheckCircle, XCircle, Heart } from "lucide-react";

interface StatsGridProps {
  stats: Stats;
}

export function StatsGrid({ stats }: StatsGridProps) {
  const statCards = [
    {
      icon: List,
      value: stats.jobs.total,
      label: "Total Jobs",
      color: "text-blue-500",
    },
    {
      icon: Play,
      value: stats.jobs.active,
      label: "Active Jobs",
      color: "text-green-500",
    },
    {
      icon: Clock,
      value: stats.jobs.pending,
      label: "Pending Jobs",
      color: "text-yellow-500",
    },
    {
      icon: CheckCircle,
      value: stats.jobs.completed,
      label: "Completed",
      color: "text-green-600",
    },
    {
      icon: XCircle,
      value: stats.jobs.failed,
      label: "Failed",
      color: "text-red-500",
    },
    {
      icon: Heart,
      value: formatUptime(stats.uptime),
      label: "Uptime",
      color: "text-purple-500",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {statCards.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <div key={index} className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <Icon className={`h-8 w-8 ${stat.color}`} />
              <div className="text-right">
                <div className="text-2xl font-bold text-gray-800">
                  {stat.value}
                </div>
                <div className="text-sm text-gray-600 uppercase tracking-wide">
                  {stat.label}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
