/**
 * Trend Chart Component
 * 
 * Line chart for displaying ticket trends over time.
 * Uses Recharts with responsive design and proper accessibility.
 * 
 * @component
 * Features:
 * - Modern glass morphism card styling
 * - Gradient area fill with glow effects
 * - Custom animated tooltip
 * - Responsive design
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
import { TrendingUp, Activity } from 'lucide-react';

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
    <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-xl shadow-xl p-3 min-w-[140px]">
      <p className="text-xs text-muted-foreground mb-1 font-medium">{formattedDate}</p>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
        <p className="text-lg font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
          {data.value.toLocaleString('tr-TR')}
        </p>
        <span className="text-xs text-muted-foreground">tickets</span>
      </div>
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

  // Calculate trend
  const trend = React.useMemo(() => {
    if (data.length < 2) return 0;
    const first = data[0].value;
    const last = data[data.length - 1].value;
    if (first === 0) return 0;
    return Math.round(((last - first) / first) * 100);
  }, [data]);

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
            <Activity className="w-10 h-10 mb-2 text-muted-foreground/30" />
            <span className="text-sm">No data available</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const ChartComponent = showArea ? AreaChart : LineChart;

  return (
    <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-purple-500/10">
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">{title}</CardTitle>
              {description && (
                <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
              )}
            </div>
          </div>
          {/* Trend badge */}
          {trend !== 0 && (
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              trend > 0 
                ? 'bg-green-500/10 text-green-600 dark:text-green-400' 
                : 'bg-red-500/10 text-red-600 dark:text-red-400'
            }`}>
              <TrendingUp className={`w-3 h-3 ${trend < 0 ? 'rotate-180' : ''}`} />
              {trend > 0 ? '+' : ''}{trend}%
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={height}>
          <ChartComponent
            data={data}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.4} />
                <stop offset="50%" stopColor={color} stopOpacity={0.1} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="hsl(var(--border))"
              strokeOpacity={0.5}
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tickFormatter={formatXAxis}
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dy={8}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => value.toLocaleString('tr-TR')}
              dx={-8}
            />
            <Tooltip content={<CustomTooltip />} />
            {showArea ? (
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2.5}
                fill="url(#colorGradient)"
                dot={false}
                activeDot={{ 
                  r: 6, 
                  fill: color,
                  stroke: 'hsl(var(--background))',
                  strokeWidth: 2,
                  className: 'drop-shadow-lg'
                }}
              />
            ) : (
              <Line
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ 
                  r: 6, 
                  fill: color,
                  stroke: 'hsl(var(--background))',
                  strokeWidth: 2 
                }}
              />
            )}
          </ChartComponent>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default TrendChart;
