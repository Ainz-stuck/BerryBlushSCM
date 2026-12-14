"use client";

import React from "react";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="login-shell">
      <div className="bezel-shell login-bezel-shell">
        <div className="bezel-core login-bezel-core">
          <h2 className="panel-title">Unable to Load Workspace</h2>
          <p className="login-subtitle" style={{ marginTop: "6px" }}>
            {error.message || "A database or network error occurred."}
          </p>
          <button
            type="button"
            className="modal-primary-btn"
            style={{ marginTop: "16px" }}
            onClick={() => reset()}
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}
