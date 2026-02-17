// Sidebar.jsx - Professional Edition (Consist Style)
import React from "react";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import FavoriteIcon from "@mui/icons-material/Favorite";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LayersIcon from "@mui/icons-material/Layers";
import WarningIcon from "@mui/icons-material/Warning";
import TimelineIcon from "@mui/icons-material/Timeline";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import MenuIcon from "@mui/icons-material/Menu";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import AssessmentIcon from '@mui/icons-material/Assessment';
import bellorLogo from "../../assets/images/logo.png";

const iconMap = {
  // Severity icons
  "ALL": LayersIcon,
  "CRITICAL": WarningIcon,
  "NORMAL": TimelineIcon,
  
  // Navigation icons
  "ANALYTICS": AssessmentIcon,
  "ARRIVED": PeopleIcon,
  "ADMITTED": FavoriteIcon,
  "DISCHARGED": CheckCircleIcon,
  
  // Quick action icons
  "toggle-theme": ({ isLight, sx }) =>
    isLight ? <DarkModeIcon sx={sx} /> : <LightModeIcon sx={sx} />,
  "logout": LogoutIcon,
  
  // Legacy mappings (keep for backward compatibility)
  dashboard: DashboardIcon,
  arrived: PeopleIcon,
  admitted: FavoriteIcon,
  discharged: CheckCircleIcon,
  all: LayersIcon,
  critical: WarningIcon,
  normal: TimelineIcon,
  "add-doctor": PersonAddIcon,
  hospital: LocalHospitalIcon,
  overview: DashboardIcon,
  hospitals: LocalHospitalIcon,
  ambulances: PeopleIcon,
};

export default function Sidebar({
  title = "Menu",
  subtitle = "",
  logoSrc = "",
  isLight = true,
  sections = [],
  activeItem,
  onSelect,
  collapsed = false,
  onToggleCollapse,
  compactMode = false,
  logoVariant = "default",
}) {
  const useBellorLogo = String(title || "").toLowerCase().includes("bellor");
  const getIcon = (itemId) => {
    const IconComponent = iconMap[itemId];
    if (!IconComponent) return null;

    if (itemId === "toggle-theme" && typeof IconComponent === "function") {
      return IconComponent({ isLight, sx: { fontSize: 20 } });
    }

    return <IconComponent sx={{ fontSize: 20 }} />;
  };

  return (
    <aside
      className={`fixed lg:relative flex h-full flex-col z-30 shrink-0 overflow-hidden border-r transition-all duration-300 ${
        collapsed
          ? "w-[70px] sm:w-[74px]"
          : "w-[88vw] max-w-[360px] sm:w-[72vw] sm:max-w-[340px] md:w-[58vw] md:max-w-[320px] lg:w-[clamp(250px,24vw,320px)]"
      } ${
        isLight
          ? "border-slate-200 bg-white"
          : "border-slate-700 bg-slate-900"
      }`}
    >
      {/* Hospital Row */}
      <div className={`${compactMode ? "h-16 px-2" : collapsed ? "h-[72px] px-2" : "h-[84px] px-4"} border-b ${isLight ? "border-slate-200" : "border-slate-700"}`}>
        <div className={`flex h-full ${collapsed ? "items-center justify-center" : "items-center gap-3"}`}>
          {!collapsed && (
            <div className="relative">
              {useBellorLogo ? (
                <img
                  src={bellorLogo}
                  alt="Bellor logo"
                  className="h-10 w-10 rounded-full bg-white p-0.5 object-contain ring-1 ring-slate-200"
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-white ring-1 ring-slate-200 flex items-center justify-center">
                  {logoVariant === "doctor" ? (
                    <MedicalServicesIcon sx={{ fontSize: 22, color: "#2563eb" }} />
                  ) : (
                    <LocalHospitalIcon sx={{ fontSize: 22, color: "#2563eb" }} />
                  )}
                </div>
              )}
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className={`truncate text-sm font-medium ${
                isLight ? "text-slate-900" : "text-slate-100"
              }`}>
                {title}
              </div>
              {subtitle && (
                <div className={`mt-0.5 truncate text-xs font-medium flex items-center gap-1 ${
                  isLight ? "text-slate-500" : "text-slate-400"
                }`}>
                  <FiberManualRecordIcon sx={{ fontSize: 6, color: "#10b981" }} />
                  {subtitle}
                </div>
              )}
            </div>
          )}

          {!compactMode && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={`inline-flex rounded-lg transition-colors ${
                collapsed ? "relative p-1.5" : "ml-auto shrink-0 p-2"
              } ${
                isLight ? "text-slate-500 hover:bg-slate-100" : "text-slate-400 hover:bg-slate-800"
              }`}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <MenuIcon sx={{ fontSize: 20 }} />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className={`flex-1 overflow-y-auto ${collapsed ? "p-2" : "p-3"} space-y-4`}>
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <div className={`px-3 text-xs font-semibold uppercase tracking-wider ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}>
                {section.title}
              </div>
            )}

            <div className="space-y-1">
              {(section.items || []).map((item) => {
                const isActive = activeItem === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect?.(item.id)}
                    className={`relative w-full flex items-center ${collapsed ? "justify-center gap-0 px-2" : "gap-3 px-3"} py-2.5 rounded-lg transition-all ${
                      isActive
                        ? isLight
                          ? "bg-slate-100 text-slate-900"
                          : "bg-slate-800 text-white"
                        : isLight
                        ? "text-slate-600 hover:bg-slate-50"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    {/* Active left indicator */}
                    {isActive && (
                      <div className="absolute left-0 w-1 h-6 bg-emerald-500 rounded-full" />
                    )}

                    {/* Icon */}
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 ${
                        isActive
                          ? isLight
                            ? "text-emerald-600"
                            : "text-emerald-400"
                          : isLight
                          ? "text-slate-400"
                          : "text-slate-500"
                      }`}
                    >
                      {getIcon(item.id)}
                    </span>

                    {/* Label */}
                    {!collapsed && (
                      <span className="flex-1 text-left text-sm font-medium truncate">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

    </aside>
  );
}
