"use client";

import React, { useActionState, useState } from "react";
import {
  signInAction,
  signUpCustomerAction,
  type AuthActionResult,
} from "@/app/actions/auth";

const INITIAL_STATE: AuthActionResult = {};

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signInState, signInFormAction, signInPending] = useActionState(
    signInAction,
    INITIAL_STATE
  );
  const [signUpState, signUpFormAction, signUpPending] = useActionState(
    signUpCustomerAction,
    INITIAL_STATE
  );

  const activeState = mode === "signin" ? signInState : signUpState;
  const isPending = mode === "signin" ? signInPending : signUpPending;

  return (
    <div className="login-shell">
      <div className="editorial-grain-overlay" aria-hidden="true" />

      <div className="bezel-shell login-bezel-shell">
        <div className="bezel-core login-bezel-core">
          <div className="login-brand-row">
            <div className="brand-logo-mark" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 7H6l1.3 12.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L18 7Z" />
                <path d="M4.5 7h15" />
                <path d="M7.2 12h9.6" />
                <path d="M8 16.5h8" />
                <circle cx="12" cy="4" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div>
              <span className="brand-wordmark">Berry Blush</span>
              <p className="login-subtitle">Supply Chain Planning &amp; Order Portal</p>
            </div>
          </div>

          <div className="segmented-mode-control" role="tablist" aria-label="Authentication Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={`segmented-btn ${mode === "signin" ? "is-active" : ""}`}
              onClick={() => setMode("signin")}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={`segmented-btn ${mode === "signup" ? "is-active" : ""}`}
              onClick={() => setMode("signup")}
            >
              Customer Registration
            </button>
          </div>

          {activeState.error && (
            <div className="auth-alert auth-alert-error" role="alert">
              {activeState.error}
            </div>
          )}

          {activeState.message && (
            <div className="auth-alert auth-alert-ok" role="status">
              {activeState.message}
            </div>
          )}

          {mode === "signin" ? (
            <form action={signInFormAction} className="auth-form">
              <div className="auth-field">
                <label htmlFor="signin-email">Email Address</label>
                <input
                  id="signin-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@berryblush.local"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="signin-password">Password</label>
                <input
                  id="signin-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                />
              </div>

              <button
                type="submit"
                className="modal-primary-btn auth-submit-btn"
                disabled={isPending}
              >
                {isPending ? "Signing in..." : "Sign In to Workspace"}
              </button>
            </form>
          ) : (
            <form action={signUpFormAction} className="auth-form">
              <div className="auth-field">
                <label htmlFor="signup-name">Full Name</label>
                <input
                  id="signup-name"
                  name="fullName"
                  type="text"
                  required
                  placeholder="Your full name"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="signup-email">Email Address</label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </div>

              <div className="auth-field">
                <label htmlFor="signup-password">Password (min 8 characters)</label>
                <input
                  id="signup-password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Create a secure password"
                />
              </div>

              <button
                type="submit"
                className="modal-primary-btn auth-submit-btn"
                disabled={isPending}
              >
                {isPending ? "Creating account..." : "Create Customer Account"}
              </button>
            </form>
          )}

          <p className="login-footnote">
            Staff &amp; Supplier accounts are provisioned by System Administrators.
          </p>
        </div>
      </div>
    </div>
  );
}
