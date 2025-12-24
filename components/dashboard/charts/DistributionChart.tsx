/**
 * Distribution Chart Component
 * 
 * Pie/Donut chart for displaying categorical distributions
 * like sentiment breakdown and status distribution.
 * 
 * @component
 */

'use client';

import * as React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CategoryDataPoint, CHART_COLORS } from '@/types/dashboard';

// ============================================================================
// TYPES
// ============================================================================

export interface DistributionChartProps {
  /** Chart title */
  title: string;
  /** Chart description */
  description?: string;
  /** Category data points */
  data: CategoryDataPoint[];
  /** Show as donut chart */
  donut?: boolean;
  /** Height in pixels */
  height?: number;
  /** Loading state */
  isLoading?: boolean;
  /** Show legend */
  showLegend?: boolean;
  /** Show labels on chart */
  showLabels?: boolean;
}

// ============================================================================
// DEFAULT COLORS
// ============================================================================

const DEFAULT_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.success,
  CHART_COLORS.warning,
  CHART_COLORS.danger,
  CHART_COLORS.secondary,
  CHART_COLORS.accent,
];

// ============================================================================
// CUSTOM COMPONENTS
// ============================================================================

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ 
    name: string;
    value: number;
    payload: CategoryDataPoint;
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const data = payload[0];
  const percentage = data.payload.percentage ?? 0;

  return (
    <div className="bg-background border border-border rounded-lg shadow-lg p-3 min-w-[120px]">
      <div className="flex items-center gap-2 mb-1">
        <div 
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: data.payload.color }}
        />
        <span className="text-sm font-medium">{data.name}</span>
      </div>
      <p className="text-lg font-semibold">
        {data.value.toLocaleString('tr-TR')}
      </p>
      <p className="text-xs text-muted-foreground">
        {percentage.toFixed(1)}% of total
      </p>
    </div>
  );
}

interface CustomLabelProps {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
  name?: string;
}

function CustomLabel({
  cx = 0,
  cy = 0,
  midAngle = 0,
  innerRadius = 0,
  outerRadius = 0,
  percent = 0,
}: CustomLabelProps) {
  // Only show label if percentage is significant
  if (percent < 0.05) return null;

  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight="bold"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

function CustomLegend({ payload }: { payload?: Array<{ value: string; color: string }> }) {
  if (!payload?.length) return null;

  return (
    <ul className="flex flex-wrap justify-center gap-4 mt-4">
      {payload.map((entry, index) => (
        <li key={`legend-${index}`} className="flex items-center gap-2">
          <div 
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-sm text-muted-foreground">{entry.value}</span>
        </li>
      ))}
    </ul>
  );
}

// ============================================================================
// COMPONENT
// ============================================================================

export function DistributionChart({
  title,
  description,
  data,
  donut = true,
  height = 300,
  isLoading = false,
  showLegend = true,
  showLabels = true,
}: DistributionChartProps) {
  // Calculate totals and percentages
  const processedData = React.useMemo(() => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    
    return data.map((item, index) => ({
      ...item,
      percentage: total > 0 ? (item.value / total) * 100 : 0,
      color: item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
    }));
  }, [data]);

  // Calculate center statistics for donut
  const totalValue = processedData.reduce((sum, item) => sum + item.value, 0);

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
          {description && <Skeleton className="h-4 w-48 mt-1" />}
        </CardHeader>
        <CardContent>
          <div className="flex justify-center">
            <Skeleton className="w-48 h-48 rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Empty state
  if (!data || data.length === 0 || totalValue === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">{title}</CardTitle>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </CardHeader>
        <CardContent>
          <div 
            className="flex items-center justify-center text-muted-foreground"
            style={{ height }}
          >
            No data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">{title}</CardTitle>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </CardHeader>
      <CardContent className="relative">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={processedData}
              cx="50%"
              cy="50%"
              innerRadius={donut ? 60 : 0}
              outerRadius={90}
              paddingAngle={donut ? 2 : 0}
              dataKey="value"
              nameKey="name"
              label={showLabels ? CustomLabel : false}
              labelLine={false}
            >
              {processedData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.color}
                  stroke="transparent"
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            {showLegend && (
              <Legend 
                content={<CustomLegend />}
                verticalAlign="bottom"
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        
        {/* Center text for donut - positioned relative to chart container */}
        {donut && (
          <div 
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none"
            style={{ marginTop: showLegend ? -20 : 0 }}
          >
            <div className="text-center">
              <p className="text-2xl font-bold">{totalValue.toLocaleString('tr-TR')}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default DistributionChart;
