import React from "react";
import { AlertTriangle } from "lucide-react";

function BlockedNoticeModal({ reason = "Your account has been suspended due to a violation of our terms." }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="bg-[var(--dash-panel,var(--card))] border border-white/10 rounded-[24px] p-6 max-w-md w-full text-center shadow-2xl text-zinc-100 relative">
        {/* Alert Icon */}
        <div className="flex justify-center mb-4">
          <div className="bg-yellow-500/10 p-4 rounded-full">
            <AlertTriangle className="text-yellow-400 w-8 h-8" />
          </div>
        </div>

        {/* Title */}
        <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-zinc-100 mb-2">Your account is restricted</h2>

        {/* Reason */}
        <p className="text-[13px] text-neutral-400 mb-6 whitespace-pre-line">
          {reason}
        </p>

        {/* Contact Support */}
        <button
          onClick={() => window.location.href = "/support"}
          className="w-full h-11 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-[14px] font-semibold transition"
        >
          Contact Support
        </button>
      </div>
    </div>
  );
}

export default BlockedNoticeModal;
