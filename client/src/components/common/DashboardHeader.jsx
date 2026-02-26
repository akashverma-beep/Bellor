// DashboardHeader.jsx - Professional Edition (Consist Style)
import React, { useEffect, useRef, useState } from "react";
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
  brandSubtitle = "Smart Emergency Response",
  showBrand = true,
  showBrandIcon = true,
  showMenuButton = true,
  showDesktopMenuButton = false,
  brandTitleTruncate = true,
  showBrandSubtitle = true,
  highlightBrandTitle = false,
  accountMenuItems = null,
  compactMode = false,
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const accountWrapRef = useRef(null);

  const containerCls = isLight
    ? "border-blue-200 bg-blue-50 text-slate-900"
    : "border-slate-700 bg-slate-900 text-slate-100";

  const buttonBaseCls = `p-2 rounded-lg transition-colors ${
    isLight
      ? "text-slate-500 hover:bg-blue-100"
      : "text-slate-400 hover:bg-slate-800"
  }`;
  const useBellorLogo = String(brandTitle || "").toLowerCase().includes("bellor");
  const brandTitleCls = highlightBrandTitle
    ? isLight
      ? "bg-gradient-to-r from-[#124c97] via-[#1f73cf] to-[#12a2e6] bg-clip-text text-transparent drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]"
      : "bg-gradient-to-r from-sky-300 via-blue-300 to-cyan-200 bg-clip-text text-transparent"
    : (isLight ? "text-slate-900" : "text-slate-100");
  const brandSubtitleCls = highlightBrandTitle
    ? isLight
      ? "text-black"
      : "text-slate-200"
    : (isLight ? "text-black" : "text-slate-300");

  useEffect(() => {
    if (!showAccountMenu) return;
    const onDocPointerDown = (e) => {
      if (!accountWrapRef.current) return;
      if (!accountWrapRef.current.contains(e.target)) {
        setShowAccountMenu(false);
        setShowNotifications(false);
      }
    };
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => document.removeEventListener("pointerdown", onDocPointerDown);
  }, [showAccountMenu]);

  return (
    <header className={`flex ${compactMode ? "h-16 px-2" : "h-[72px] sm:h-[84px] px-2 sm:px-3 lg:px-4"} items-center justify-between border-b ${containerCls}`}>
      <div className="flex items-center gap-2 lg:gap-3 min-w-0">
        {showMenuButton && (
          <button
            onClick={onMenuClick}
            className={`${showDesktopMenuButton ? "" : "lg:hidden"} p-2 rounded-lg transition-colors ${
              isLight ? "text-slate-500 hover:bg-blue-100" : "text-slate-400 hover:bg-slate-800"
            }`}
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          >
            <MenuIcon sx={{ fontSize: 20 }} />
          </button>
        )}

        {showBrand && (
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {showBrandIcon && (
            <div className="relative">
              {useBellorLogo ? (
                <img
                  src={bellorLogo}
                  alt="Bellor logo"
                  className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-white p-0.5 object-contain ring-1 ring-blue-300"
                />
              ) : (
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-blue-100 ring-1 ring-blue-300 flex items-center justify-center">
                  <LocalHospitalIcon sx={{ fontSize: 20, color: "#2563eb" }} />
                </div>
              )}
            </div>
          )}
          <div className="min-w-0 leading-tight">
            <div className={`${brandTitleTruncate ? "truncate" : "whitespace-normal break-words"} text-sm sm:text-base font-semibold ${brandTitleCls}`}>
              {brandTitle}
            </div>
            {showBrandSubtitle && !!brandSubtitle && (
              <div className={`truncate text-[10px] sm:text-xs font-medium flex items-center gap-1 ${brandSubtitleCls}`}>
                {brandSubtitle}
              </div>
            )}
          </div>
        </div>
        )}

      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-0.5 sm:gap-1 lg:gap-2">
        {/* Theme Toggle */}
        <button
          type="button"
          onClick={() => onToggleTheme?.()}
          className={`${buttonBaseCls} ${compactMode ? "flex" : "hidden md:flex"}`}
          aria-label={isLight ? "Enable dark mode" : "Enable light mode"}
        >
          {isLight ? (
            <DarkModeIcon sx={{ fontSize: 18, lg: 20 }} />
          ) : (
            <LightModeIcon sx={{ fontSize: 18, lg: 20 }} />
          )}
        </button>

        {/* Profile */}
        <div className="relative" ref={accountWrapRef}>
          <button
            type="button"
            onClick={() => {
              if (!accountMenuItems || accountMenuItems.length === 0) return;
              setShowAccountMenu((prev) => {
                const next = !prev;
                if (!next) setShowNotifications(false);
                return next;
              });
            }}
            className={`${buttonBaseCls} flex items-center gap-1 lg:gap-2`}
            aria-haspopup="menu"
            aria-expanded={showAccountMenu ? "true" : "false"}
          >
            <div className="w-6 h-6 lg:w-8 lg:h-8 rounded-lg bg-blue-200 flex items-center justify-center text-blue-700 font-medium text-xs lg:text-sm">
              <PersonIcon sx={{ fontSize: 14, lg: 16 }} />
            </div>
            <KeyboardArrowDownIcon sx={{ fontSize: 14, lg: 16 }} className="hidden sm:block" />
          </button>

          {!!accountMenuItems?.length && showAccountMenu && (
            <div
              role="menu"
              className={`absolute right-0 mt-2 w-64 rounded-xl border shadow-lg overflow-hidden z-50 ${
                isLight ? "bg-white border-blue-200" : "bg-slate-800 border-slate-700"
              }`}
            >
              <div className={`px-3 py-2 text-[11px] font-semibold uppercase tracking-wider ${
                isLight ? "text-slate-500 bg-blue-50 border-b border-blue-200" : "text-slate-300 bg-slate-900 border-b border-slate-700"
              }`}>
                Account
              </div>
              <div className="py-1">
                {accountMenuItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAccountMenu(false);
                      setShowNotifications(false);
                      item.onClick?.();
                    }}
                    className={`w-full px-3 py-2 text-sm flex items-center gap-2 transition-colors ${
                      isLight ? "text-slate-700 hover:bg-blue-50" : "text-slate-200 hover:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-5 h-5 ${
                        item.id === "logout"
                          ? (isLight ? "text-rose-600" : "text-rose-400")
                          : item.id === "profile"
                            ? (isLight ? "text-blue-600" : "text-blue-400")
                            : (isLight ? "text-slate-500" : "text-slate-300")
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="flex-1 text-left">{item.label}</span>
                  </button>
                ))}
              </div>

              {/* Moved actions under account */}
              <div className={`border-t ${isLight ? "border-blue-200" : "border-slate-700"}`}>
                {/* Chat */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowAccountMenu(false);
                    setShowNotifications(false);
                    onChatClick?.();
                  }}
                  className={`w-full px-3 py-2 text-sm flex items-center gap-2 transition-colors ${
                    isLight ? "text-slate-700 hover:bg-blue-50" : "text-slate-200 hover:bg-slate-700"
                  }`}
                >
                  <span className={`inline-flex items-center justify-center w-5 h-5 ${isLight ? "text-slate-500" : "text-slate-300"}`}>
                    <ChatIcon sx={{ fontSize: 18 }} />
                  </span>
                  <span className="flex-1 text-left">Chat</span>
                </button>

                {/* Notifications */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setShowNotifications((prev) => !prev)}
                  className={`w-full px-3 py-2 text-sm flex items-center gap-2 transition-colors ${
                    isLight ? "text-slate-700 hover:bg-blue-50" : "text-slate-200 hover:bg-slate-700"
                  }`}
                >
                  <span className={`relative inline-flex items-center justify-center w-5 h-5 ${isLight ? "text-slate-500" : "text-slate-300"}`}>
                    <NotificationsNoneIcon sx={{ fontSize: 18 }} />
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full" />
                  </span>
                  <span className="flex-1 text-left">Notifications</span>
                  <KeyboardArrowDownIcon sx={{ fontSize: 16 }} className={`${showNotifications ? "rotate-180" : ""} transition-transform`} />
                </button>

                {showNotifications && (
                  <div className={`px-3 pb-2 ${isLight ? "bg-blue-50/40" : "bg-slate-900/30"}`}>
                    <div className={`max-h-56 overflow-y-auto rounded-lg border mt-2 overflow-hidden ${
                      isLight ? "border-blue-200" : "border-slate-700"
                    }`}>
                      <div className={`p-2 border-b ${isLight ? "bg-white border-blue-200" : "bg-slate-800 border-slate-700"}`}>
                        <h3 className={`font-medium text-xs ${isLight ? "text-slate-700" : "text-slate-200"}`}>Notifications</h3>
                      </div>
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`p-2 border-b last:border-0 ${
                            isLight ? "bg-white border-blue-200 hover:bg-blue-50" : "bg-slate-800 border-slate-700 hover:bg-slate-700"
                          }`}
                        >
                          <p className="text-xs font-medium">New critical patient arriving</p>
                          <p className={`text-xs mt-0.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>2 min ago</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Language */}
                <div className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center justify-center w-5 h-5 ${isLight ? "text-slate-500" : "text-slate-300"}`}>
                      <TranslateIcon sx={{ fontSize: 18 }} />
                    </span>
                    <div className={`flex-1 flex items-center rounded-lg overflow-hidden border ${
                      isLight ? "border-blue-200 bg-white" : "border-slate-700 bg-slate-900"
                    }`}>
                      <button
                        type="button"
                        onClick={() => onLanguageChange?.("EN")}
                        className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                          language === "EN"
                            ? isLight
                              ? "bg-blue-100 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-blue-50"
                              : "bg-slate-900 text-slate-400 hover:bg-slate-800"
                        }`}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => onLanguageChange?.("HI")}
                        className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                          language === "HI"
                            ? isLight
                              ? "bg-blue-100 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-blue-50"
                              : "bg-slate-900 text-slate-400 hover:bg-slate-800"
                        }`}
                      >
                        HI
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
