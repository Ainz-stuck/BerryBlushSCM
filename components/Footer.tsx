"use client";

import React from "react";

export const Footer: React.FC = () => {
  const TECH_STACK = [
    { label: "Next.js", icon: "▲" },
    { label: "TypeScript", icon: "TS" },
    { label: "CSS Variables", icon: "🎨" },
    { label: "Node.js + Express", icon: "⚡" },
    { label: "MySQL", icon: "🐬" },
  ];

  return (
    <footer className="footer-container" aria-label="System Status & Tech Stack Footer">
      <div className="footer-inner">
        <div className="footer-left">
          <p className="footer-copy">
            &copy; 2026 Berry Blush Delight Cups &bull; Internal SCM Portal
          </p>
          <p className="footer-channel-sub">
            External customers &amp; suppliers interact via Instagram, TikTok, and phone. Internal staff portal handles inventory, recipes &amp; forecasting.
          </p>
        </div>

        <div className="footer-stack-group">
          <span className="stack-label">Architecture Stack:</span>
          {TECH_STACK.map((tech) => (
            <span key={tech.label} className="stack-badge">
              <span style={{ fontSize: "10px", opacity: 0.8 }}>{tech.icon}</span>
              {tech.label}
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
};
