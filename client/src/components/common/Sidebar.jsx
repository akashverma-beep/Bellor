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
import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import AssessmentIcon from '@mui/icons-material/Assessment';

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
  doctors: PeopleIcon,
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
  showBrandRow = true,
  showFeatureSection = false,
  featureTitle = "Feature",
}) {
  const effectiveCollapsed = compactMode ? false : collapsed;
  const isSidebarOpen = compactMode ? true : !collapsed;

  const useBellorLogo = String(title || "").toLowerCase().includes("bellor");
  const logoWrapCls = isLight
    ? "bg-gradient-to-br from-blue-50 via-sky-50 to-indigo-50 ring-1 ring-blue-300 shadow-sm"
    : "bg-gradient-to-br from-emerald-900/40 via-slate-900 to-indigo-900/30 ring-1 ring-emerald-700/70 shadow-sm";
  const logoIconColor = isLight ? "#10b981" : "#34d399";
  const sidebarShellCls = isLight
    ? "border-blue-200/90 bg-gradient-to-b from-[#e8f3ff] via-[#deedff] to-[#d4e7fb]"
    : "border-slate-700 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950";
  const rowCardCls = isLight
    ? "border border-blue-200/80 bg-white/65 shadow-[0_10px_24px_rgba(37,99,235,0.08)]"
    : "border border-slate-700/85 bg-slate-800/55 shadow-[0_10px_24px_rgba(2,6,23,0.45)]";
  const sectionCardCls = isLight
    ? "border border-blue-200/70 bg-white/55 shadow-[0_6px_18px_rgba(59,130,246,0.10)]"
    : "border border-slate-700/80 bg-slate-800/45 shadow-[0_6px_18px_rgba(2,6,23,0.45)]";
  const navItemActiveCls = isLight
    ? "bg-gradient-to-r from-[#1f73cf] to-[#27a2e9] text-white shadow-[0_10px_18px_rgba(37,99,235,0.28)] ring-1 ring-white/70"
    : "bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-[0_10px_18px_rgba(2,132,199,0.35)] ring-1 ring-sky-300/30";
  const navItemIdleCls = isLight
    ? "text-slate-700 hover:bg-blue-100/85 hover:shadow-sm"
    : "text-slate-300 hover:bg-slate-700/70 hover:shadow-sm";

  const getIconColor = (itemId, isActive) => {
    const mapLight = {
      all: "#2563eb",
      ALL: "#2563eb",
      critical: "#ef4444",
      CRITICAL: "#ef4444",
      normal: "#6366f1",
      NORMAL: "#6366f1",
      dashboard: "#2563eb",
      overview: "#2563eb",
      arrived: "#0ea5e9",
      admitted: "#8b5cf6",
      discharged: "#10b981",
      doctors: "#14b8a6",
      "add-doctor": "#f59e0b",
      "toggle-theme": "#8b5cf6",
      logout: "#f43f5e",
      ANALYTICS: "#2563eb",
      ARRIVED: "#0ea5e9",
      ADMITTED: "#8b5cf6",
      DISCHARGED: "#10b981",
      hospitals: "#10b981",
      ambulances: "#f59e0b",
    };
    const mapDark = {
      all: "#38bdf8",
      ALL: "#38bdf8",
      critical: "#fb7185",
      CRITICAL: "#fb7185",
      normal: "#a5b4fc",
      NORMAL: "#a5b4fc",
      dashboard: "#60a5fa",
      overview: "#60a5fa",
      arrived: "#38bdf8",
      admitted: "#c4b5fd",
      discharged: "#34d399",
      doctors: "#2dd4bf",
      "add-doctor": "#fbbf24",
      "toggle-theme": "#c4b5fd",
      logout: "#fb7185",
      ANALYTICS: "#60a5fa",
      ARRIVED: "#38bdf8",
      ADMITTED: "#c4b5fd",
      DISCHARGED: "#34d399",
      hospitals: "#34d399",
      ambulances: "#fbbf24",
    };

    const map = isLight ? mapLight : mapDark;
    const fallback = isLight ? "#64748b" : "#94a3b8";
    const color = map[itemId] || fallback;

    if (!isActive) return color;
    return "#ffffff";
  };

  const getIcon = (itemId, isActive) => {
    const IconComponent = iconMap[itemId];
    if (!IconComponent) return null;

    const color = getIconColor(itemId, isActive);

    if (itemId === "toggle-theme" && typeof IconComponent === "function") {
      return IconComponent({ isLight, sx: { fontSize: 20, color } });
    }

    return <IconComponent sx={{ fontSize: 20, color }} />;
  };

  return (
    <aside
      className={`relative flex h-full flex-col z-30 shrink-0 overflow-hidden border-r-0 transition-all duration-300 ${
        effectiveCollapsed
          ? "w-[72px] min-w-[72px] max-w-[72px]"
          : "w-[88vw] max-w-[360px] sm:w-[72vw] sm:max-w-[340px] md:w-[58vw] md:max-w-[320px] lg:w-[clamp(250px,24vw,320px)]"
      } ${sidebarShellCls}`}
    >
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className={`absolute -top-16 -left-14 h-44 w-44 rounded-full blur-3xl ${isLight ? "bg-sky-300/35" : "bg-cyan-500/12"}`} />
        <div className={`absolute bottom-8 -right-14 h-44 w-44 rounded-full blur-3xl ${isLight ? "bg-blue-300/25" : "bg-blue-500/10"}`} />
        <div className={`absolute inset-x-0 top-0 h-[2px] ${isLight ? "bg-gradient-to-r from-blue-300/40 via-sky-300/80 to-blue-300/40" : "bg-gradient-to-r from-slate-700 via-sky-500/40 to-slate-700"}`} />
      </div>

      {/* Hospital Row */}
      {showBrandRow && (
        <div className={`relative z-10 ${compactMode ? "h-16 px-2 py-1.5" : "h-[84px] px-2 py-2"} border-b ${isLight ? "border-blue-200/80" : "border-slate-700/90"}`}>
          <div className={`flex h-full rounded-xl px-2 ${rowCardCls} ${effectiveCollapsed ? "items-center justify-center" : "items-center gap-3"}`}>
            {!effectiveCollapsed && (
              <div className="relative">
                {useBellorLogo && logoSrc ? (
                  <img
                    src={logoSrc}
                    alt="Bellor logo"
                    className={`h-10 w-10 rounded-full p-0.5 object-contain ${logoWrapCls}`}
                  />
                ) : (
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center ${logoWrapCls}`}>
                    {logoVariant === "doctor" ? (
                      <MedicalServicesIcon sx={{ fontSize: 22, color: logoIconColor }} />
                    ) : (
                      <LocalHospitalIcon sx={{ fontSize: 22, color: logoIconColor }} />
                    )}
                  </div>
                )}
              </div>
            )}
            {!effectiveCollapsed && (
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
                    {subtitle}
                  </div>
                )}
              </div>
            )}

            {!!onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className={`inline-flex rounded-lg transition-colors ${
                  effectiveCollapsed ? "relative p-2" : "ml-auto shrink-0 p-2"
                } ${
                  isLight ? "text-slate-500 hover:bg-blue-100" : "text-slate-400 hover:bg-slate-800"
                }`}
                aria-label={
                  compactMode ? "Close menu" : (effectiveCollapsed ? "Expand sidebar" : "Collapse sidebar")
                }
              >
                <MenuIcon sx={{ fontSize: 20 }} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Feature Section */}
      {showFeatureSection && (
        <div className={`relative z-10 px-3 py-2 border-b ${isLight ? "border-blue-200/80" : "border-slate-700/90"}`}>
          <div
            className={`rounded-xl border px-2 py-2 ${
              isLight
                ? "border-blue-200/90 bg-gradient-to-r from-blue-100/95 via-sky-100/92 to-blue-50/90 shadow-[0_8px_18px_rgba(59,130,246,0.15)]"
                : "border-slate-600/90 bg-gradient-to-r from-slate-800 to-slate-700 shadow-[0_8px_18px_rgba(2,6,23,0.45)]"
            }`}
          >
            <div className={`flex items-center ${effectiveCollapsed ? "justify-center" : "justify-between"} gap-2`}>
              {!effectiveCollapsed && (
                <div className={`text-xs font-semibold uppercase tracking-wider ${
                  isLight ? "text-slate-600" : "text-slate-300"
                }`}>
                  {featureTitle}
                </div>
              )}
              {!!onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                    isLight
                      ? "bg-white/80 text-slate-600 hover:bg-white"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-900"
                  }`}
                  aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
                >
                  {isSidebarOpen ? (
                    <KeyboardArrowLeftIcon sx={{ fontSize: 18 }} />
                  ) : (
                    <KeyboardArrowRightIcon sx={{ fontSize: 18 }} />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className={`relative z-10 flex-1 overflow-y-auto ${effectiveCollapsed ? "p-2" : "p-3"} space-y-3`}>
        {sections.map((section) => (
          <div key={section.title} className={`space-y-1 rounded-xl ${effectiveCollapsed ? "p-1.5" : "p-2"} ${sectionCardCls}`}>
            {!effectiveCollapsed && (
              <div className={`px-2 text-xs font-semibold uppercase tracking-wider ${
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
                    className={`relative w-full flex items-center ${effectiveCollapsed ? "justify-center gap-0 px-2" : "gap-3 px-3"} py-2.5 rounded-lg transition-all duration-200 ${
                      isActive
                        ? navItemActiveCls
                        : navItemIdleCls
                    }`}
                    title={effectiveCollapsed ? item.label : undefined}
                  >
                    {/* Active left indicator */}
                    {isActive && (
                      <div className="absolute left-0.5 w-1 h-6 bg-white/90 rounded-full" />
                    )}

                    {/* Icon */}
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-md ${
                        isActive
                          ? "bg-white/15 text-white"
                          : isLight
                          ? "text-slate-400"
                          : "text-slate-500"
                      }`}
                    >
                      {getIcon(item.id, isActive)}
                    </span>

                    {/* Label */}
                    {!effectiveCollapsed && (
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
