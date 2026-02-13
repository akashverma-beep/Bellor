import React from "react";
import ChatOutlinedIcon from "@mui/icons-material/ChatOutlined";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";

export default function DashboardHeader({
  isLight = true,
  language = "EN",
  onLanguageChange,
  onChatClick,
}) {
  const containerCls = isLight
    ? "border-slate-900/10 bg-white/85 text-slate-900"
    : "border-white/10 bg-slate-900/70 text-slate-100";

  const pillCls = isLight
    ? "border-slate-900/10 bg-slate-900/5 hover:bg-slate-900/10"
    : "border-white/10 bg-white/10 hover:bg-white/15";

  return (
    <header className={`mb-5 flex items-center justify-end rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ${containerCls}`}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onChatClick}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition ${pillCls}`}
        >
          <ChatOutlinedIcon sx={{ fontSize: 18 }} />
          Chat With Us
        </button>

        <div className={`inline-flex overflow-hidden rounded-xl border ${isLight ? "border-slate-900/10" : "border-white/10"}`}>
          <span className={`inline-flex items-center px-3 ${isLight ? "bg-slate-900/5 text-slate-700" : "bg-white/10 text-slate-200"}`}>
            <TranslateRoundedIcon sx={{ fontSize: 18 }} />
          </span>
          <button
            type="button"
            onClick={() => onLanguageChange?.("EN")}
            className={`px-4 py-2 text-sm font-bold transition ${language === "EN"
              ? "bg-blue-500/20 text-blue-500"
              : isLight
                ? "bg-white text-slate-700 hover:bg-slate-100"
                : "bg-slate-900 text-slate-200 hover:bg-slate-800"
              }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange?.("HI")}
            className={`px-4 py-2 text-sm font-bold transition ${language === "HI"
              ? "bg-blue-500/20 text-blue-500"
              : isLight
                ? "bg-white text-slate-700 hover:bg-slate-100"
                : "bg-slate-900 text-slate-200 hover:bg-slate-800"
              }`}
          >
            HI
          </button>
        </div>
      </div>
    </header>
  );
}
