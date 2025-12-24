/**
 * Trend Chart Component
 * 
 * Line chart for displaying ticket trends over time.
 * Uses Recharts with responsive design and proper accessibility.
 * 
 * @component
 */

'use client';

import * as React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TimeSeriesDataPoint, CHART_COLORS } from '@/types/dashboard';
import { format, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';

// ============================================================================
// TYPES
// ============================================================================

export interface TrendChartProps {
  /** Chart title */
  title: string;
  /** Chart description */
  description?: string;
  /** Time series data points */
  data: TimeSeriesDataPoint[];
  /** Chart color */
  color?: string;
  /** Show area fill under line */
  showArea?: boolean;
  /** Height in pixels */
  height?: number;
  /** Loading state */
  isLoading?: boolean;
  /** Date format for X axis */
  dateFormat?: string;
}

// ============================================================================
// CUSTOM TOOLTIP
// ============================================================================

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: TimeSeriesDataPoint }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const data = payload[0];
  const formattedDate = label 
    ? format(parseISO(label), 'd MMMM yyyy', { locale: tr })
    : '';

  return (
    <div className="bg-background border border-border rounded-lg shadow-lg p-3 min-w-[120px]">
      <p className="text-sm text-muted-foreground mb-1">{formattedDate}</p>
      <p className="text-lg font-semibold">
        {data.value.toLocaleString('tr-TR')} ticket
      </p>
    </div>
  );
}

// ============================================================================
// COMPONENT
// ============================================================================

export function TrendChart({
  title,
  description,
  data,
  color = CHART_COLORS.primary,
  showArea = true,
  height = 300,
  isLoading = false,
  dateFormat = 'dd MMM',
}: TrendChartProps) {
  // Format date for X axis
  const formatXAxis = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), dateFormat, { locale: tr });
    } catch {
      return dateStr;
    }
  };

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

  const ChartComponent = showArea ? AreaChart : LineChart;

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
          <ChartComponent
            data={data}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="hsl(var(--border))"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tickFormatter={formatXAxis}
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
            <Tooltip content={<CustomTooltip />} />
            {showArea ? (
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                fill="url(#colorGradient)"
                dot={false}
                activeDot={{ r: 6, fill: color }}
              />
            ) : (
              <Line
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6, fill: color }}
              />
            )}
          </ChartComponent>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default TrendChart;
