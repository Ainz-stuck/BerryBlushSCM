"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import * as RechartsPrimitive from "recharts";

const emptySubscribe = () => () => {};

export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    color?: string;
  }
>;

const ChartContext = createContext<{ config: ChartConfig } | null>(null);

function useChartConfig() {
  const ctx = useContext(ChartContext);
  return ctx?.config ?? {};
}

interface ChartContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  config: ChartConfig;
  height?: number;
  children: React.ReactElement;
}

export function ChartContainer({
  config,
  height = 240,
  className = "",
  style,
  children,
  ...props
}: ChartContainerProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const cssVars: Record<string, string> = {};
  for (const [key, item] of Object.entries(config)) {
    if (item.color) {
      cssVars[`--color-${key}`] = item.color;
    }
  }

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        className={`bb-chart-container ${className}`.trim()}
        style={{ height: `${height}px`, ...cssVars, ...style } as React.CSSProperties}
        {...props}
      >
        {mounted ? (
          <RechartsPrimitive.ResponsiveContainer width="100%" height="100%">
            {children}
          </RechartsPrimitive.ResponsiveContainer>
        ) : (
          <div style={{ width: "100%", height: "100%" }} aria-hidden="true" />
        )}
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;
export const ChartLegend = RechartsPrimitive.Legend;

interface TooltipPayloadItem {
  name?: string | number;
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

interface ChartTooltipContentProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  labelFormatter?: (
    label: string | number | undefined,
    payload: TooltipPayloadItem[]
  ) => React.ReactNode;
  valueFormatter?: (
    value: number | string | undefined,
    dataKey: string,
    rowPayload?: Record<string, unknown>
  ) => React.ReactNode;
  footerRenderer?: (rowPayload: Record<string, unknown>) => React.ReactNode;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
  footerRenderer,
}: ChartTooltipContentProps) {
  const config = useChartConfig();

  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const resolvedLabel = labelFormatter ? labelFormatter(label, payload) : label;
  const firstRowPayload = payload[0]?.payload;
  const footerContent =
    footerRenderer && firstRowPayload ? footerRenderer(firstRowPayload) : null;

  return (
    <div className="bb-chart-tooltip">
      {resolvedLabel !== undefined && resolvedLabel !== "" && (
        <div className="bb-chart-tooltip-label">{resolvedLabel}</div>
      )}
      <div className="bb-chart-tooltip-rows">
        {payload.map((entry, idx) => {
          const key = String(entry.dataKey ?? entry.name ?? idx);
          const itemConfig = config[key];
          const dotColor =
            entry.color ?? itemConfig?.color ?? "var(--color-berry)";
          const displayLabel = itemConfig?.label ?? entry.name ?? key;
          const displayValue = valueFormatter
            ? valueFormatter(entry.value, key, entry.payload)
            : typeof entry.value === "number"
            ? entry.value.toLocaleString()
            : entry.value;

          return (
            <div key={key} className="bb-chart-tooltip-row">
              <span className="bb-chart-tooltip-key">
                <span
                  className="bb-chart-dot"
                  style={{ backgroundColor: dotColor }}
                  aria-hidden="true"
                />
                <span>{displayLabel}</span>
              </span>
              <span className="bb-chart-tooltip-val">{displayValue}</span>
            </div>
          );
        })}
      </div>
      {footerContent && <div className="bb-chart-tooltip-meta">{footerContent}</div>}
    </div>
  );
}

interface LegendPayloadItem {
  value?: string;
  dataKey?: string | number;
  color?: string;
}

export function ChartLegendContent({
  payload,
}: {
  payload?: LegendPayloadItem[];
}) {
  const config = useChartConfig();
  if (!payload || payload.length === 0) return null;

  return (
    <div className="bb-chart-legend">
      {payload.map((entry, idx) => {
        const key = String(entry.dataKey ?? entry.value ?? idx);
        const itemConfig = config[key];
        return (
          <span key={key} className="bb-chart-legend-item">
            <span
              className="bb-chart-dot"
              style={{
                backgroundColor: itemConfig?.color ?? entry.color ?? "var(--color-berry)",
              }}
              aria-hidden="true"
            />
            <span>{itemConfig?.label ?? entry.value ?? key}</span>
          </span>
        );
      })}
    </div>
  );
}
