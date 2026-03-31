import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Pencil, ToggleRight, Calendar, Clock,
  User, MapPin, Coffee, BookOpen, Zap, Star,
} from "lucide-react";

import {
  useGetTimetableByIdQuery,
  useDeactivateTimetableMutation,
} from "@/features/timetable/timetableApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { usePermission } from "@/hooks/usePermission";
import { format } from "date-fns";
import { toast } from "sonner";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const DAY_CONFIG = {
  monday:    { label: "Mon", color: "bg-blue-500",   light: "bg-blue-50",   text: "text-blue-700",   border: "border-blue-200" },
  tuesday:   { label: "Tue", color: "bg-violet-500", light: "bg-violet-50", text: "text-violet-700", border: "border-violet-200" },
  wednesday: { label: "Wed", color: "bg-emerald-500",light: "bg-emerald-50",text: "text-emerald-700",border: "border-emerald-200" },
  thursday:  { label: "Thu", color: "bg-amber-500",  light: "bg-amber-50",  text: "text-amber-700",  border: "border-amber-200" },
  friday:    { label: "Fri", color: "bg-rose-500",   light: "bg-rose-50",   text: "text-rose-700",   border: "border-rose-200" },
  saturday:  { label: "Sat", color: "bg-slate-500",  light: "bg-slate-50",  text: "text-slate-700",  border: "border-slate-200" },
};

const PERIOD_TYPE_CONFIG = {
  class:    { icon: BookOpen, bg: "bg-white", border: "border-gray-200", label: null },
  break:    { icon: Coffee,   bg: "bg-orange-50", border: "border-orange-200", label: "Break" },
  lunch:    { icon: Coffee,   bg: "bg-yellow-50", border: "border-yellow-200", label: "Lunch" },
  free:     { icon: Star,     bg: "bg-gray-50",   border: "border-gray-200",   label: "Free" },
  activity: { icon: Zap,      bg: "bg-pink-50",   border: "border-pink-200",   label: "Activity" },
};

const TimetableDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();
  const [showDeactivate, setShowDeactivate] = useState(false);

  const { data, isLoading } = useGetTimetableByIdQuery(id);
  const [deactivate, { isLoading: deactivating }] = useDeactivateTimetableMutation();

  const timetable = data?.data;

  const handleDeactivate = async () => {
    try {
      await deactivate(id).unwrap();
      toast.success("Timetable deactivated");
      setShowDeactivate(false);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to deactivate");
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (!timetable) return (
    <div className="text-center py-20 text-gray-500">Timetable not found.</div>
  );

  // Build all unique period numbers across all days (for row headers)
  const allPeriodNumbers = Array.from(
    new Set(
      timetable.schedule?.flatMap((d) => d.periods?.map((p) => p.periodNumber) ?? []) ?? []
    )
  ).sort((a, b) => a - b);

  // Build a lookup: day -> periodNumber -> period
  const scheduleMap = {};
  timetable.schedule?.forEach((daySchedule) => {
    scheduleMap[daySchedule.day] = {
      isHoliday: daySchedule.isHoliday,
      holidayReason: daySchedule.holidayReason,
      periods: {},
    };
    daySchedule.periods?.forEach((p) => {
      scheduleMap[daySchedule.day].periods[p.periodNumber] = p;
    });
  });

  // Which days are present in this timetable
  const activeDays = DAYS.filter((d) => scheduleMap[d]);

  // Get a reference period time for each period number (from first day that has it)
  const periodTimes = {};
  allPeriodNumbers.forEach((pNum) => {
    for (const day of activeDays) {
      const period = scheduleMap[day]?.periods?.[pNum];
      if (period?.startTime) {
        periodTimes[pNum] = { start: period.startTime, end: period.endTime };
        break;
      }
    }
  });

  return (
    <div>
      {/* Back + Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-gray-900">
              Class {timetable.class} – {timetable.section}
            </h1>
            <Badge
              className={timetable.isActive
                ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                : "bg-gray-100 text-gray-500 border-gray-200"
              }
            >
              {timetable.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            {timetable.academicYear}
            {timetable.effectiveFrom && (
              <> · Effective {format(new Date(timetable.effectiveFrom), "dd MMM yyyy")}</>
            )}
            {timetable.effectiveTo && (
              <> – {format(new Date(timetable.effectiveTo), "dd MMM yyyy")}</>
            )}
          </p>
        </div>

        {can("timetable:update") && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/timetable/${id}/edit`)}
            >
              <Pencil className="w-4 h-4 mr-2" /> Edit
            </Button>
            {timetable.isActive && (
              <Button
                variant="outline"
                size="sm"
                className="text-amber-600 border-amber-300 hover:bg-amber-50"
                onClick={() => setShowDeactivate(true)}
              >
                <ToggleRight className="w-4 h-4 mr-2" /> Deactivate
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          {
            label: "Working Days",
            value: activeDays.filter((d) => !scheduleMap[d]?.isHoliday).length,
            icon: Calendar,
            color: "text-blue-600 bg-blue-50",
          },
          {
            label: "Total Periods",
            value: allPeriodNumbers.length,
            icon: Clock,
            color: "text-violet-600 bg-violet-50",
          },
          {
            label: "Class Periods/Week",
            value: activeDays.reduce((sum, d) => {
              if (scheduleMap[d]?.isHoliday) return sum;
              return sum + Object.values(scheduleMap[d]?.periods ?? {}).filter(p => p.type === "class").length;
            }, 0),
            icon: BookOpen,
            color: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Subjects Covered",
            value: new Set(
              activeDays.flatMap((d) =>
                Object.values(scheduleMap[d]?.periods ?? {}).map((p) => p.subject).filter(Boolean)
              )
            ).size,
            icon: Star,
            color: "text-amber-600 bg-amber-50",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Timetable Grid */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-200">
                {/* Period column */}
                <th className="w-24 px-4 py-3 text-left bg-gray-50 border-r border-gray-200">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Period</span>
                </th>
                {activeDays.map((day) => {
                  const cfg = DAY_CONFIG[day];
                  const isHoliday = scheduleMap[day]?.isHoliday;
                  return (
                    <th key={day} className="px-3 py-3 text-center border-r border-gray-100 last:border-r-0">
                      <div className="flex flex-col items-center gap-1">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${cfg.color} ${isHoliday ? "opacity-40" : ""}`}>
                          {cfg.label}
                        </span>
                        <span className={`text-xs capitalize font-medium ${isHoliday ? "text-gray-400 line-through" : "text-gray-700"}`}>
                          {day}
                        </span>
                        {isHoliday && (
                          <span className="text-xs text-red-500 font-medium">
                            {scheduleMap[day]?.holidayReason || "Holiday"}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {allPeriodNumbers.map((pNum, idx) => (
                <tr
                  key={pNum}
                  className={`border-b border-gray-100 last:border-b-0 ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}
                >
                  {/* Period label */}
                  <td className="px-4 py-2 border-r border-gray-200 bg-gray-50">
                    <div className="text-center">
                      <p className="text-sm font-bold text-gray-700">P{pNum}</p>
                      {periodTimes[pNum] && (
                        <p className="text-xs text-gray-400 mt-0.5 leading-tight">
                          {periodTimes[pNum].start}
                          <br />
                          {periodTimes[pNum].end}
                        </p>
                      )}
                    </div>
                  </td>

                  {activeDays.map((day) => {
                    const dayData = scheduleMap[day];
                    if (dayData?.isHoliday) {
                      return (
                        <td key={day} className="px-2 py-2 border-r border-gray-100 last:border-r-0">
                          <div className="rounded-lg bg-red-50 border border-red-100 p-2 text-center min-h-[60px] flex items-center justify-center">
                            <span className="text-xs text-red-300">—</span>
                          </div>
                        </td>
                      );
                    }

                    const period = dayData?.periods?.[pNum];
                    if (!period) {
                      return (
                        <td key={day} className="px-2 py-2 border-r border-gray-100 last:border-r-0">
                          <div className="rounded-lg border border-dashed border-gray-200 p-2 min-h-[60px] flex items-center justify-center">
                            <span className="text-xs text-gray-300">—</span>
                          </div>
                        </td>
                      );
                    }

                    const typeCfg = PERIOD_TYPE_CONFIG[period.type] || PERIOD_TYPE_CONFIG.class;
                    const TypeIcon = typeCfg.icon;
                    const dayCfg = DAY_CONFIG[day];

                    if (period.type !== "class") {
                      return (
                        <td key={day} className="px-2 py-2 border-r border-gray-100 last:border-r-0">
                          <div className={`rounded-lg border ${typeCfg.border} ${typeCfg.bg} p-2 min-h-[60px] flex flex-col items-center justify-center gap-1`}>
                            <TypeIcon className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-xs text-gray-500 font-medium">{typeCfg.label}</span>
                          </div>
                        </td>
                      );
                    }

                    const teacherName = period.teacher?.user
                      ? `${period.teacher.user.firstName} ${period.teacher.user.lastName}`
                      : null;

                    return (
                      <td key={day} className="px-2 py-2 border-r border-gray-100 last:border-r-0">
                        <div className={`rounded-lg border ${dayCfg.border} ${dayCfg.light} p-2 min-h-[60px] flex flex-col gap-1 hover:shadow-sm transition-shadow`}>
                          {period.subject && (
                            <p className={`text-xs font-semibold leading-tight ${dayCfg.text}`}>
                              {period.subject}
                            </p>
                          )}
                          {teacherName && (
                            <p className="text-xs text-gray-500 flex items-center gap-1 leading-tight">
                              <User className="w-2.5 h-2.5 flex-shrink-0" />
                              {teacherName}
                            </p>
                          )}
                          {period.room && (
                            <p className="text-xs text-gray-400 flex items-center gap-1 leading-tight">
                              <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
                              {period.room}
                            </p>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3 items-center">
        <span className="text-xs text-gray-400 font-medium">Period types:</span>
        {Object.entries(PERIOD_TYPE_CONFIG).map(([type, cfg]) => {
          const Icon = cfg.icon;
          return (
            <div key={type} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs ${cfg.border} ${cfg.bg}`}>
              <Icon className="w-3 h-3 text-gray-500" />
              <span className="text-gray-600 capitalize">{type}</span>
            </div>
          );
        })}
      </div>

      {/* Deactivate Dialog */}
      <ConfirmDialog
        open={showDeactivate}
        onOpenChange={setShowDeactivate}
        title="Deactivate Timetable"
        description="This timetable will no longer be used as the active schedule for this class. You can reactivate it later by creating a new timetable."
        confirmText="Deactivate"
        variant="default"
        onConfirm={handleDeactivate}
        isLoading={deactivating}
      />
    </div>
  );
};

export default TimetableDetailPage;