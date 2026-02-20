// DashboardHeader.jsx - Professional Edition (Consist Style)
import React, { useState } from "react";
import ChatIcon from '@mui/icons-material/Chat';
import TranslateIcon from '@mui/icons-material/Translate';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import PersonIcon from '@mui/icons-material/Person';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import MenuIcon from '@mui/icons-material/Menu';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import bellorLogo from "../../assets/images/logo.png";

export default function DashboardHeader({
  isLight = true,
  language = "EN",
  onLanguageChange,
  onChatClick,
  onMenuClick,
  onToggleTheme,
  isMobileMenuOpen = false,
  brandTitle = "Bellor",
  showBrand = true,
  compactMode = false,
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  if (compactMode && isMobileMenuOpen) return null;

  const containerCls = isLight
    ? "border-slate-200 bg-white text-slate-900"
    : "border-slate-700 bg-slate-900 text-slate-100";

  const buttonBaseCls = `p-2 rounded-lg transition-colors ${
    isLight
      ? "text-slate-500 hover:bg-slate-100"
      : "text-slate-400 hover:bg-slate-800"
  }`;
  const useBellorLogo = String(brandTitle || "").toLowerCase().includes("bellor");

  return (
    <header className={`flex ${compactMode ? "h-16 px-2" : "h-[72px] sm:h-[84px] px-2 sm:px-3 lg:px-4"} items-center justify-between border-b ${containerCls}`}>
      <div className="flex items-center gap-2 lg:gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className={`lg:hidden p-2 rounded-lg transition-colors ${
            isLight ? "text-slate-500 hover:bg-slate-100" : "text-slate-400 hover:bg-slate-800"
          }`}
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
        >
          <MenuIcon sx={{ fontSize: 20 }} />
        </button>

        {!compactMode && showBrand && (
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="relative">
            {useBellorLogo ? (
              <img
                src={bellorLogo}
                alt="Bellor logo"
                className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-white p-0.5 object-contain ring-1 ring-slate-200"
              />
            ) : (
              <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-white ring-1 ring-slate-200 flex items-center justify-center">
                <LocalHospitalIcon sx={{ fontSize: 20, color: "#2563eb" }} />
              </div>
            )}
          </div>
          <div className="min-w-0 hidden sm:block">
            <div className={`text-base font-semibold ${isLight ? "text-slate-900" : "text-slate-100"}`}>
              {brandTitle}
            </div>
            <div className={`text-xs font-medium flex items-center gap-1 ${
              isLight ? "text-slate-500" : "text-slate-400"
            }`}>
              Smart Emergency Response
            </div>
          </div>
        </div>
        )}

      </div>

      {/* Action Buttons */}
      {!compactMode && (
      <div className="flex items-center gap-0.5 sm:gap-1 lg:gap-2">
        {/* Chat Button */}
        <button
          type="button"
          onClick={onChatClick}
          className={`${buttonBaseCls} hidden sm:flex`}
        >
          <ChatIcon sx={{ fontSize: 18, lg: 20 }} />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            className={buttonBaseCls}
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <NotificationsNoneIcon sx={{ fontSize: 18, lg: 20 }} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div className={`absolute right-0 mt-2 w-[min(90vw,20rem)] sm:w-64 lg:w-80 rounded-lg border shadow-md overflow-hidden z-50 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-800 border-slate-700"
            }`}>
              <div className={`p-3 border-b ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                <h3 className="font-medium text-sm">Notifications</h3>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`p-3 border-b last:border-0 ${
                    isLight ? "border-slate-200 hover:bg-slate-50" : "border-slate-700 hover:bg-slate-700"
                  }`}>
                    <p className="text-xs font-medium">New critical patient arriving</p>
                    <p className={`text-xs mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>2 min ago</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={() => onToggleTheme?.()}
          className={`${buttonBaseCls} hidden md:flex`}
          aria-label={isLight ? "Enable dark mode" : "Enable light mode"}
        >
          {isLight ? (
            <DarkModeIcon sx={{ fontSize: 18, lg: 20 }} />
          ) : (
            <LightModeIcon sx={{ fontSize: 18, lg: 20 }} />
          )}
        </button>

        {/* Language Toggle */}
        <div className={`hidden md:flex items-center rounded-lg overflow-hidden border ${
          isLight ? "border-slate-200" : "border-slate-700"
        }`}>
          <button
            onClick={() => onLanguageChange?.("EN")}
            className={`px-2 lg:px-3 py-1.5 text-xs lg:text-sm font-medium transition-colors ${
              language === "EN"
                ? isLight
                  ? "bg-slate-100 text-slate-900"
                  : "bg-slate-700 text-white"
                : isLight
                  ? "bg-white text-slate-500 hover:bg-slate-50"
                  : "bg-slate-900 text-slate-400 hover:bg-slate-800"
            }`}
          >
            <TranslateIcon sx={{ fontSize: 12, lg: 14, mr: 0.5 }} />
            EN
          </button>
          <button
            onClick={() => onLanguageChange?.("HI")}
            className={`px-2 lg:px-3 py-1.5 text-xs lg:text-sm font-medium transition-colors ${
              language === "HI"
                ? isLight
                  ? "bg-slate-100 text-slate-900"
                  : "bg-slate-700 text-white"
                : isLight
                  ? "bg-white text-slate-500 hover:bg-slate-50"
                  : "bg-slate-900 text-slate-400 hover:bg-slate-800"
            }`}
          >
            HI
          </button>
        </div>

        {/* Profile */}
        <button
          type="button"
          className={`${buttonBaseCls} flex items-center gap-1 lg:gap-2`}
        >
          <div className="w-6 h-6 lg:w-8 lg:h-8 rounded-lg bg-slate-200 flex items-center justify-center text-slate-700 font-medium text-xs lg:text-sm">
            <PersonIcon sx={{ fontSize: 14, lg: 16 }} />
          </div>
          <KeyboardArrowDownIcon sx={{ fontSize: 14, lg: 16 }} className="hidden sm:block" />
        </button>
      </div>
      )}
    </header>
  );
}
