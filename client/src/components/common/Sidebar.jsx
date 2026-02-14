import React, { useState } from "react";
import bellorLogo from "../../assets/images/logo.png";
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
  };

  return (
    <aside
      className={`hidden h-full shrink-0 overflow-hidden border-r transition-all duration-300 lg:block ${collapsed ? "w-[88px]" : "w-[320px]"
        } ${isLight ? "border-slate-900/10 bg-white/85" : "border-white/10 bg-slate-900/70"}`}
    >
      <div className={`border-b p-3 ${isLight ? "border-slate-900/10" : "border-white/10"}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          {!collapsed ? (
            <div className="flex min-w-0 items-center gap-2">
              <img src={bellorLogo} alt="Bellor logo" className="h-9 w-9 rounded-xl object-cover" />
              <div className="truncate text-base font-black">{brandTitle}</div>
            </div>
          ) : (
            <img src={bellorLogo} alt="Bellor logo" className="h-9 w-9 rounded-xl object-cover" />
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className={`inline-flex items-center justify-center rounded-lg border p-1.5 text-xs font-bold ${isLight ? "border-slate-900/10 bg-slate-900/5" : "border-white/10 bg-white/10"}`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <MenuRoundedIcon fontSize="small" /> : <MenuOpenRoundedIcon fontSize="small" />}
          </button>
        </div>

        <div className={`mb-3 h-px ${isLight ? "bg-slate-900/10" : "bg-white/10"}`} />

        <div className="mb-3 flex items-start justify-between gap-2">
          {!collapsed ? (
            <div className="flex min-w-0 items-center gap-2">
              {logoSrc ? <img src={logoSrc} alt="Hospital logo" className="h-9 w-9 rounded-xl object-cover" /> : null}
              <div className="min-w-0">
                <div className="truncate text-sm font-black">{title}</div>
                {subtitle ? <div className={`mt-0.5 truncate text-[11px] font-semibold ${isLight ? "text-slate-500" : "text-slate-400"}`}>{subtitle}</div> : null}
              </div>
            </div>
          ) : (
            <div className="text-sm font-black">{String(title).slice(0, 2).toUpperCase()}</div>
          )}
        </div>

      </div>

      <div className="h-[calc(100%-94px)] space-y-2 overflow-y-auto p-3">
        {sections.map((section) => (
          <div key={section.title}>
            {!collapsed ? (
              <div className={`mb-1 px-2 text-[11px] font-black uppercase tracking-wide ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                {section.title}
              </div>
            ) : null}

            <div className="space-y-1">
              {(section.items || []).map((item) => {
                const isActive = activeItem === item.id;
                const ItemIcon = iconById[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect?.(item.id)}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold transition ${isActive
                        ? "bg-blue-500/20 text-blue-500"
                        : isLight
                          ? "text-slate-700 hover:bg-slate-900/5"
                          : "text-slate-200 hover:bg-white/10"
                      }`}
                    title={collapsed ? item.label : undefined}
                    aria-label={item.label}
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-500/10 text-xs font-black">
                      {ItemIcon ? <ItemIcon sx={{ fontSize: 16 }} /> : (item.short || item.label?.slice(0, 1))}
                    </span>
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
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
