/**
 * Bar Chart Component
 * 
 * Bar chart for comparing categorical data like
 * status breakdown and priority distribution.
 * 
 * @component
 * Features:
 * - Modern glass morphism card styling
 * - Gradient bars with glow effects
 * - Custom styled tooltip
 * - Hover animations
 */

'use client';

import * as React from 'react';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CategoryDataPoint, CHART_COLORS } from '@/types/dashboard';
import { BarChart3, Sparkles } from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

export interface BarChartProps {
  /** Chart title */
  title: string;
  /** Chart description */
  description?: string;
  /** Category data points */
  data: CategoryDataPoint[];
  /** Bar color (single color for all bars) */
  color?: string;
  /** Use individual colors per bar */
  useIndividualColors?: boolean;
  /** Height in pixels */
  height?: number;
  /** Loading state */
  isLoading?: boolean;
  /** Horizontal bar orientation */
  horizontal?: boolean;
  /** Show value labels on bars */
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
];

// ============================================================================
// CUSTOM TOOLTIP
// ============================================================================

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ 
    name: string;
    value: number;
    payload: CategoryDataPoint;
  }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const data = payload[0];

  return (
    <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-xl shadow-xl p-3 min-w-[120px]">
      <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
      <p className="text-xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
        {data.value.toLocaleString('tr-TR')}
      </p>
    </div>
  );
}

// ============================================================================
// CUSTOM LABEL
// ============================================================================

interface CustomLabelProps {
  x: number;
  y: number;
  width: number;
  height: number;
  value: number;
}

function CustomBarLabel({ x, y, width, height, value }: CustomLabelProps) {
  if (value === 0) return null;

  return (
    <text
      x={x + width / 2}
      y={y + height / 2}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight="bold"
      style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}
    >
      {value.toLocaleString('tr-TR')}
    </text>
  );
}

// ============================================================================
// COMPONENT
// ============================================================================

export function BarChart({
  title,
  description,
  data,
  color = CHART_COLORS.primary,
  useIndividualColors = false,
  height = 300,
  isLoading = false,
  horizontal = false,
  showLabels = false,
}: BarChartProps) {
  // Process data with colors
  const processedData = React.useMemo(() => {
    return data.map((item, index) => ({
      ...item,
      color: item.color || (useIndividualColors 
        ? DEFAULT_COLORS[index % DEFAULT_COLORS.length]
        : color),
    }));
  }, [data, color, useIndividualColors]);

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
          <Skeleton className="w-full rounded-xl" style={{ height }} />
        </CardContent>
      </Card>
    );
  }

  // Empty state
  if (!data || data.length === 0) {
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
            <BarChart3 className="w-4 h-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
            {description && (
              <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={height}>
          <RechartsBarChart
            data={processedData}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="hsl(var(--border))"
              horizontal={!horizontal}
              vertical={horizontal}
            />
            {horizontal ? (
              <>
                <XAxis 
                  type="number"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  width={80}
                />
              </>
            ) : (
              <>
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => value.toLocaleString('tr-TR')}
                />
              </>
            )}
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--primary))', opacity: 0.1 }} />
            <Bar
              dataKey="value"
              radius={[6, 6, 0, 0]}
              label={showLabels ? <CustomBarLabel x={0} y={0} width={0} height={0} value={0} /> : false}
              animationBegin={0}
              animationDuration={600}
            >
              {processedData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.color}
                  className="transition-opacity hover:opacity-80"
                />
              ))}
            </Bar>
          </RechartsBarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default BarChart;
