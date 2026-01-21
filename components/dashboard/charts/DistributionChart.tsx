/**
 * Distribution Chart Component
 * 
 * Pie/Donut chart for displaying categorical distributions
 * like sentiment breakdown and status distribution.
 * 
 * @component
 * Features:
 * - Modern glass morphism card styling
 * - Animated donut with center stats
 * - Custom styled tooltip and legend
 * - Hover animations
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
import { PieChartIcon, Sparkles } from 'lucide-react';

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
    <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-xl shadow-xl p-3 min-w-[130px]">
      <div className="flex items-center gap-2 mb-1.5">
        <div 
          className="w-3 h-3 rounded-full shadow-sm"
          style={{ backgroundColor: data.payload.color }}
        />
        <span className="text-sm font-semibold">{data.name}</span>
      </div>
      <p className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
        {data.value.toLocaleString('tr-TR')}
      </p>
      <p className="text-xs text-muted-foreground mt-0.5">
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
      fontSize={11}
      fontWeight="bold"
      style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

function CustomLegend({ payload }: { payload?: Array<{ value: string; color: string }> }) {
  if (!payload?.length) return null;

  return (
    <ul className="flex flex-wrap justify-center gap-3 mt-4">
      {payload.map((entry, index) => (
        <li key={`legend-${index}`} className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-muted/50 transition-colors cursor-default">
          <div 
            className="w-2.5 h-2.5 rounded-full shadow-sm"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-xs font-medium text-muted-foreground">{entry.value}</span>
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
      <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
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
      <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <CardHeader>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </CardHeader>
        <CardContent>
          <div 
            className="flex flex-col items-center justify-center text-muted-foreground rounded-xl bg-muted/30"
            style={{ height }}
          >
            <Sparkles className="w-10 h-10 mb-2 text-muted-foreground/30" />
            <span className="text-sm">No data available</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-purple-500/10">
            <PieChartIcon className="w-4 h-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
            {description && (
              <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={processedData}
              cx="50%"
              cy="50%"
              innerRadius={donut ? 65 : 0}
              outerRadius={95}
              paddingAngle={donut ? 3 : 0}
              dataKey="value"
              nameKey="name"
              label={showLabels ? CustomLabel : false}
              labelLine={false}
              animationBegin={0}
              animationDuration={800}
            >
              {processedData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.color}
                  stroke="hsl(var(--background))"
                  strokeWidth={2}
                  className="transition-all duration-200 hover:opacity-80"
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
              <p className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                {totalValue.toLocaleString('tr-TR')}
              </p>
              <p className="text-xs text-muted-foreground font-medium">Total</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default DistributionChart;
