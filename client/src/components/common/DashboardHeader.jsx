// DashboardHeader.jsx - Professional Edition
import React, { useState } from "react";
import ChatIcon from '@mui/icons-material/Chat';
import TranslateIcon from '@mui/icons-material/Translate';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import SettingsIcon from '@mui/icons-material/Settings';
import PersonIcon from '@mui/icons-material/Person';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';

export default function DashboardHeader({
  isLight = true,
  language = "EN",
  onLanguageChange,
  onChatClick,
  onMenuClick,
  isMobileMenuOpen = false,
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  const containerCls = isLight
    ? "border-slate-200/80 bg-white/95 backdrop-blur-xl text-slate-900"
    : "border-slate-700/80 bg-slate-900/95 backdrop-blur-xl text-slate-100";

  const buttonBaseCls = `p-2 rounded-xl transition-all duration-300 relative overflow-hidden group ${
    isLight 
      ? 'hover:bg-slate-100 text-slate-600 hover:scale-110' 
      : 'hover:bg-slate-800 text-slate-300 hover:scale-110'
  }`;

  return (
    <header className={`mb-4 lg:mb-6 flex items-center justify-between rounded-2xl border p-3 lg:p-4 shadow-2xl ${containerCls}`}>
      {/* Mobile Menu Button */}
      <button
        onClick={onMenuClick}
        className={`lg:hidden p-2 rounded-xl transition-all duration-300 ${
          isLight ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
        }`}
      >
        {isMobileMenuOpen ? (
          <CloseIcon sx={{ fontSize: 20 }} />
        ) : (
          <MenuIcon sx={{ fontSize: 20 }} />
        )}
      </button>

      {/* Welcome Message */}
      <div className="flex items-center gap-2 lg:gap-3">
        <div className={`h-6 lg:h-8 w-1 rounded-full bg-gradient-to-b from-blue-500 via-purple-500 to-pink-500 animate-pulse`} />
        <div>
          <h2 className="text-xs lg:text-sm font-medium">
            <span className="opacity-60 hidden xs:inline">Welcome back,</span>{" "}
            <span className="font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Dr. Smith
            </span>
          </h2>
          <p className={`text-[10px] lg:text-xs flex items-center gap-1 ${
            isLight ? 'text-slate-500' : 'text-slate-400'
          }`}>
            <FiberManualRecordIcon sx={{ fontSize: 6, color: '#10b981' }} />
            Online · Emergency Dept
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1 lg:gap-2">
        {/* Chat Button */}
        <button
          type="button"
          onClick={onChatClick}
          className={`${buttonBaseCls} hidden sm:flex`}
        >
          <ChatIcon sx={{ fontSize: 18, lg: 20 }} />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse" />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            className={buttonBaseCls}
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <NotificationsNoneIcon sx={{ fontSize: 18, lg: 20 }} />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full" />
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div className={`absolute right-0 mt-2 w-64 lg:w-80 rounded-xl border shadow-2xl overflow-hidden z-50 ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-800 border-slate-700'
            }`}>
              <div className={`p-3 border-b ${isLight ? 'border-slate-200' : 'border-slate-700'}`}>
                <h3 className="font-bold text-sm">Notifications</h3>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`p-3 border-b last:border-0 hover:bg-opacity-50 ${
                    isLight ? 'hover:bg-slate-50 border-slate-200' : 'hover:bg-slate-700 border-slate-700'
                  }`}>
                    <p className="text-xs font-medium">New critical patient arriving</p>
                    <p className={`text-[10px] mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>2 min ago</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Settings */}
        <button
          type="button"
          className={`${buttonBaseCls} hidden md:flex`}
        >
          <SettingsIcon sx={{ fontSize: 18, lg: 20 }} />
        </button>

        {/* Language Toggle */}
        <div className={`hidden md:flex items-center rounded-xl overflow-hidden border ${
          isLight ? 'border-slate-200' : 'border-slate-700'
        }`}>
          <button
            onClick={() => onLanguageChange?.("EN")}
            className={`px-2 lg:px-3 py-1.5 text-xs lg:text-sm font-medium transition-all duration-300 ${
              language === "EN"
                ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white"
                : isLight
                  ? "bg-white text-slate-600 hover:bg-slate-50"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <TranslateIcon sx={{ fontSize: 12, lg: 14, mr: 0.5 }} />
            EN
          </button>
          <button
            onClick={() => onLanguageChange?.("HI")}
            className={`px-2 lg:px-3 py-1.5 text-xs lg:text-sm font-medium transition-all duration-300 ${
              language === "HI"
                ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white"
                : isLight
                  ? "bg-white text-slate-600 hover:bg-slate-50"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800"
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
          <div className="relative group/profile">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl opacity-0 group-hover/profile:opacity-100 transition-opacity duration-300 blur-sm" />
            <div className="relative w-6 h-6 lg:w-8 lg:h-8 rounded-xl bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs lg:text-sm">
              <PersonIcon sx={{ fontSize: 14, lg: 16 }} />
            </div>
          </div>
          <KeyboardArrowDownIcon sx={{ fontSize: 14, lg: 16 }} />
        </button>
      </div>

      <style jsx>{`
        @media (max-width: 480px) {
          .xs\:inline {
            display: inline;
          }
        }
      `}</style>
    </header>
  );
}