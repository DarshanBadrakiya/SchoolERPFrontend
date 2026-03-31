import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

const StatCard = ({ title, value, icon: Icon, color = "blue", trend, subtitle }) => {
  const colors = {
    blue:   { bg: "bg-blue-50",   icon: "text-blue-600",   text: "text-blue-600" },
    green:  { bg: "bg-green-50",  icon: "text-green-600",  text: "text-green-600" },
    red:    { bg: "bg-red-50",    icon: "text-red-600",    text: "text-red-600" },
    yellow: { bg: "bg-yellow-50", icon: "text-yellow-600", text: "text-yellow-600" },
    purple: { bg: "bg-purple-50", icon: "text-purple-600", text: "text-purple-600" },
  };

  const c = colors[color] || colors.blue;

  return (
    <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
            )}
            {trend && (
              <p className={cn("text-xs font-medium mt-1", c.text)}>
                {trend}
              </p>
            )}
          </div>
          {Icon && (
            <div className={cn("p-2.5 rounded-xl", c.bg)}>
              <Icon className={cn("w-5 h-5", c.icon)} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatCard;    