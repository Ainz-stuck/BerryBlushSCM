"use client";

import React from "react";
import type { AuthenticatedUser } from "@/types";
import { signOutAction } from "@/app/actions/auth";

interface HeaderProps {
  currentUser: AuthenticatedUser;
  onToggleMobileSidebar: () => void;
  isMobileSidebarOpen?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onToggleMobileSidebar,
  isMobileSidebarOpen = false,
}) => {
  return (
    <header className="fluid-island-wrap" role="banner">
      <div className="fluid-island-bar">
        <div className="header-left">
          <button
            type="button"
            className={`mobile-menu-btn hamburger-morph ${isMobileSidebarOpen ? "is-open" : ""}`}
            onClick={onToggleMobileSidebar}
            aria-expanded={isMobileSidebarOpen}
            aria-label={isMobileSidebarOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            <span className="morph-bar bar-top" aria-hidden="true" />
            <span className="morph-bar bar-mid" aria-hidden="true" />
            <span className="morph-bar bar-bot" aria-hidden="true" />
          </button>

          <div className="brand-badge">
            <div className="brand-logo-mark" title="Berry Blush Delight Cups">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 7H6l1.3 12.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L18 7Z" />
                <path d="M4.5 7h15" />
                <path d="M7.2 12h9.6" />
                <path d="M8 16.5h8" />
                <circle cx="12" cy="4" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div className="brand-titles">
              <span className="brand-wordmark">Berry Blush</span>
              <span className="brand-divider" aria-hidden="true" />
              <span className="brand-app-label">Supply Planning</span>
            </div>
          </div>
        </div>

        <div className="header-right">
          <div
            className="channel-notice-pill"
            title="Authenticated session backed by Supabase PostgreSQL & Row-Level Security."
          >
            <span className="notice-dot" aria-hidden="true" />
            <span>{currentUser.role}</span>
          </div>

          <div className="role-switcher-pill" title={`${currentUser.fullName} (${currentUser.email})`}>
            <span className="role-avatar" aria-hidden="true">
              {currentUser.fullName.charAt(0).toUpperCase()}
            </span>
            <span className="auth-user-name">{currentUser.fullName}</span>
            <form action={signOutAction}>
              <button type="submit" className="signout-pill-btn">
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </div>
    </header>
  );
};
