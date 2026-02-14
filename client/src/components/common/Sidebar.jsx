// Sidebar.jsx - Professional Edition
import React, { useState } from "react";
import bellorLogo from "../../assets/images/logo.png";
<<<<<<< HEAD
import MenuOpenRoundedIcon from "@mui/icons-material/MenuOpenRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import LocalHospitalRoundedIcon from "@mui/icons-material/LocalHospitalRounded";
import MedicalInformationRoundedIcon from "@mui/icons-material/MedicalInformationRounded";
import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import HorizontalRuleRoundedIcon from "@mui/icons-material/HorizontalRuleRounded";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import WbSunnyRoundedIcon from "@mui/icons-material/WbSunnyRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
=======
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import FavoriteIcon from "@mui/icons-material/Favorite";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LayersIcon from "@mui/icons-material/Layers";
import WarningIcon from "@mui/icons-material/Warning";
import TimelineIcon from "@mui/icons-material/Timeline";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";

const iconMap = {
  dashboard: DashboardIcon,
  arrived: PeopleIcon,
  admitted: FavoriteIcon,
  discharged: CheckCircleIcon,
  all: LayersIcon,
  critical: WarningIcon,
  normal: TimelineIcon,
  "add-doctor": PersonAddIcon,
  "toggle-theme": ({ isLight, sx }) =>
    isLight ? <DarkModeIcon sx={sx} /> : <LightModeIcon sx={sx} />,
  logout: LogoutIcon,
  hospital: LocalHospitalIcon,
};
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87

export default function Sidebar({
  title = "Menu",
  subtitle = "",
  logoSrc = "",
  brandTitle = "Bellor",
  isLight = true,
  sections = [],
  activeItem,
  onSelect,
}) {
  const [collapsed, setCollapsed] = useState(false);
<<<<<<< HEAD
  const iconById = {
    dashboard: DashboardRoundedIcon,
    assigned: MedicalInformationRoundedIcon,
    arrived: LocalHospitalRoundedIcon,
    admitted: MedicalInformationRoundedIcon,
    discharged: AssignmentTurnedInRoundedIcon,
    all: GroupsRoundedIcon,
    critical: WarningAmberRoundedIcon,
    normal: HorizontalRuleRoundedIcon,
    "add-doctor": PersonAddAlt1RoundedIcon,
    "add-patient": PersonAddAlt1RoundedIcon,
    "toggle-theme": isLight ? DarkModeRoundedIcon : WbSunnyRoundedIcon,
    logout: LogoutRoundedIcon,
=======
  const [hoveredItem, setHoveredItem] = useState(null);

  const getIcon = (itemId) => {
    const IconComponent = iconMap[itemId];
    if (!IconComponent) return null;

    if (itemId === "toggle-theme" && typeof IconComponent === "function") {
      return IconComponent({ isLight, sx: { fontSize: 20 } });
    }

    return <IconComponent sx={{ fontSize: 20 }} />;
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87
  };

  return (
    <aside
      className={`fixed lg:relative h-full z-30 shrink-0 overflow-hidden border-r transition-all duration-500 ease-in-out ${
        collapsed ? "w-[88px]" : "w-[280px] lg:w-[320px]"
      } ${
        isLight 
          ? "border-slate-200/80 bg-white/95 backdrop-blur-xl" 
          : "border-slate-700/80 bg-slate-900/95 backdrop-blur-xl"
      }`}
    >
      {/* Animated Gradient Background */}
      <div className="absolute inset-0 opacity-5 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 animate-gradient" />

      {/* Header */}
      <div className={`relative border-b p-4 ${
        isLight ? "border-slate-200/50" : "border-slate-700/50"
      }`}>
        <div className="flex items-center justify-between gap-2">
          {!collapsed ? (
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm" />
                <img
                  src={bellorLogo}
                  alt="Bellor logo"
                  className="relative h-10 w-10 rounded-xl object-cover ring-2 ring-blue-500/30"
                />
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="text-base font-black bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  {brandTitle}
                </div>
                <div className={`text-[10px] font-medium flex items-center gap-1 ${
                  isLight ? "text-slate-500" : "text-slate-400"
                }`}>
                  <FiberManualRecordIcon sx={{ fontSize: 6, color: "#10b981" }} />
                  Emergency Response
                </div>
              </div>
            </div>
          ) : (
            <div className="relative mx-auto group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm" />
              <img
                src={bellorLogo}
                alt="Bellor logo"
                className="relative h-10 w-10 rounded-xl object-cover ring-2 ring-blue-500/30"
              />
              <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-green-500 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse" />
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className={`p-1.5 rounded-lg transition-all duration-300 ${
              isLight 
                ? "hover:bg-slate-100 text-slate-600 hover:scale-110" 
                : "hover:bg-slate-800 text-slate-300 hover:scale-110"
            }`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRightIcon sx={{ fontSize: 16 }} />
            ) : (
              <ChevronLeftIcon sx={{ fontSize: 16 }} />
            )}
          </button>
        </div>

        {!collapsed && (
          <>
            <div className={`my-4 h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent ${
              isLight ? "via-slate-300/50" : "via-slate-700/50"
            }`} />

            <div className="flex items-center gap-3">
              {logoSrc && (
                <div className="relative">
                  <img 
                    src={logoSrc} 
                    alt="Hospital logo" 
                    className="h-10 w-10 rounded-xl object-cover ring-2 ring-blue-500/30"
                  />
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-bold bg-gradient-to-r from-slate-700 to-slate-900 dark:from-slate-300 dark:to-white bg-clip-text text-transparent">
                  {title}
                </div>
                {subtitle && (
                  <div className={`mt-0.5 truncate text-[10px] font-medium flex items-center gap-1 ${
                    isLight ? "text-slate-500" : "text-slate-400"
                  }`}>
                    <FiberManualRecordIcon sx={{ fontSize: 6, color: "#10b981" }} />
                    {subtitle}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <div
                className={`px-3 text-[10px] font-bold uppercase tracking-wider ${
                  isLight ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {section.title}
              </div>
            )}

            <div className="space-y-1">
              {(section.items || []).map((item) => {
                const isActive = activeItem === item.id;
                const isHovered = hoveredItem === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect?.(item.id)}
                    onMouseEnter={() => setHoveredItem(item.id)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 group ${
                      isActive
                        ? "bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 text-blue-600 dark:text-blue-400 shadow-lg"
                        : isLight
                        ? "text-slate-600 hover:bg-slate-100/80 hover:scale-[1.02]"
                        : "text-slate-300 hover:bg-slate-800/80 hover:scale-[1.02]"
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    {/* Active Indicator with Animation */}
                    {isActive && (
                      <div className="absolute left-0 w-1 h-6 bg-gradient-to-b from-blue-500 via-purple-500 to-pink-500 rounded-full animate-pulse" />
                    )}

                    {/* Hover Effect Background */}
                    {isHovered && !isActive && (
                      <div className={`absolute inset-0 rounded-xl opacity-10 ${
                        isLight ? "bg-slate-900" : "bg-white"
                      }`} />
                    )}

                    {/* Icon with Animation */}
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-lg transition-all duration-300 ${
                        isActive
                          ? "text-blue-600 dark:text-blue-400 scale-110"
                          : isLight
                          ? "text-slate-400 group-hover:text-slate-600 group-hover:scale-110"
                          : "text-slate-500 group-hover:text-slate-300 group-hover:scale-110"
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

                    {/* Animated Badge for Critical */}
                    {item.id === "critical" && (
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full animate-pulse ${
                          isLight 
                            ? "bg-gradient-to-r from-red-500 to-orange-500 text-white" 
                            : "bg-gradient-to-r from-red-600 to-orange-600 text-white"
                        }`}
                      >
                        3
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer with Gradient */}
      {!collapsed && (
        <div className={`relative border-t p-4 ${
          isLight ? "border-slate-200/50" : "border-slate-700/50"
        }`}>
          <div className="absolute inset-0 bg-gradient-to-t from-blue-500/5 to-transparent" />
          <div className="relative flex items-center gap-3">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md" />
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg transform group-hover:scale-110 transition-transform duration-300">
                A
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate bg-gradient-to-r from-slate-700 to-slate-900 dark:from-slate-300 dark:to-white bg-clip-text text-transparent">
                Admin User
              </div>
              <div className={`text-[10px] font-medium truncate flex items-center gap-1 ${
                isLight ? "text-slate-500" : "text-slate-400"
              }`}>
                <FiberManualRecordIcon sx={{ fontSize: 6, color: "#3b82f6" }} />
                admin@bellor.com
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 15s ease infinite;
        }
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          border-radius: 20px;
        }
      `}</style>
    </aside>
  );
}