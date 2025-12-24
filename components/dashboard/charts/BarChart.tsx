/**
 * Bar Chart Component
 * 
 * Bar chart for comparing categorical data like
 * status breakdown and priority distribution.
 * 
 * @component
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
    <div className="bg-background border border-border rounded-lg shadow-lg p-3 min-w-[100px]">
      <p className="text-sm font-medium mb-1">{label}</p>
      <p className="text-lg font-semibold">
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
      fontSize={12}
      fontWeight="bold"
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
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
          {description && <Skeleton className="h-4 w-48 mt-1" />}
        </CardHeader>
        <CardContent>
          <Skeleton className="w-full" style={{ height }} />
        </CardContent>
      </Card>
    );
  }

  // Empty state
  if (!data || data.length === 0) {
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
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }} />
            <Bar
              dataKey="value"
              radius={[4, 4, 0, 0]}
              label={showLabels ? <CustomBarLabel x={0} y={0} width={0} height={0} value={0} /> : false}
            >
              {processedData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.color}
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
