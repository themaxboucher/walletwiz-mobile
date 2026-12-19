import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { daysInMonth, shortDate } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { useThemeColors } from '@/lib/use-theme-colors';

const HEIGHT = 120;
// Room for the end dot and its ring at the edges.
const INSET = 6;
const LINE_WIDTH = 3;
// With round caps each dash draws 6px long with a 4px gap.
const PACE_DASH = [3, 7];

/**
 * Running total for the month so far, against an even pace to the budget.
 * Drag sideways to read a day.
 */
export function SpendingChart({
  month,
  totals,
  budgetCents,
  selectedDay,
  onSelectDay,
}: {
  month: string;
  /** Total spent by the end of day 1, 2, … up to today. */
  totals: number[];
  budgetCents: number | null;
  selectedDay: number | null;
  onSelectDay: (day: number | null) => void;
}) {
  const { colors } = useThemeColors();
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (selectedDay !== null) haptics.tick();
  }, [selectedDay]);

  const days = daysInMonth(month);
  const plotWidth = width - INSET * 2;
  const highest = Math.max(budgetCents ?? 0, totals.at(-1) ?? 0, 1);
  const x = (day: number) => INSET + (day / days) * plotWidth;
  const y = (cents: number) => HEIGHT - INSET - (cents / highest) * (HEIGHT - INSET * 2);

  const scrub = usePanGesture({
    runOnJS: true,
    // Only sideways drags, so the page still scrolls from the chart.
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      const day = Math.round(((event.x - INSET) / plotWidth) * days);
      onSelectDay(Math.min(Math.max(day, 1), totals.length));
    },
    onFinalize: () => onSelectDay(null),
  });

  // Every month starts from zero on "day 0".
  const line = [0, ...totals]
    .map((cents, day) => `${day === 0 ? 'M' : 'L'}${x(day)},${y(cents)}`)
    .join(' ');
  const markedDay = selectedDay ?? totals.length;

  return (
    <View className="gap-2">
      <GestureDetector gesture={scrub}>
        <View
          collapsable={false}
          style={{ height: HEIGHT }}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        >
          {width > 0 ? (
            <Svg width={width} height={HEIGHT}>
              <Line
                x1={x(0)}
                x2={x(days)}
                y1={y(0)}
                y2={y(0)}
                stroke={colors.border}
                strokeWidth={1}
              />
              {budgetCents ? (
                <Line
                  x1={x(0)}
                  y1={y(0)}
                  x2={x(days)}
                  y2={y(budgetCents)}
                  stroke={colors.mutedForeground}
                  strokeOpacity={0.45}
                  strokeWidth={LINE_WIDTH}
                  strokeLinecap="round"
                  strokeDasharray={PACE_DASH}
                />
              ) : null}
              <Path
                d={`${line} L${x(totals.length)},${y(0)} Z`}
                fill={colors.primary}
                fillOpacity={0.1}
              />
              <Path
                d={line}
                fill="none"
                stroke={colors.primary}
                strokeWidth={LINE_WIDTH}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {selectedDay ? (
                <Line
                  x1={x(selectedDay)}
                  x2={x(selectedDay)}
                  y1={0}
                  y2={y(0)}
                  stroke={colors.mutedForeground}
                  strokeWidth={1}
                />
              ) : null}
              <Circle
                cx={x(markedDay)}
                cy={y(totals[markedDay - 1] ?? 0)}
                r={5}
                fill={colors.primary}
                stroke={colors.card}
                strokeWidth={2}
              />
            </Svg>
          ) : null}
        </View>
      </GestureDetector>
      <View className="flex-row justify-between">
        <Text className="text-xs text-muted-foreground">{shortDate(`${month}-01`)}</Text>
        <Text className="text-xs text-muted-foreground">{shortDate(`${month}-${days}`)}</Text>
      </View>
      {budgetCents ? (
        <View className="flex-row gap-4">
          <LegendItem color={colors.primary} label="Spent" />
          <LegendItem
            color={colors.mutedForeground}
            opacity={0.45}
            dashed
            label="Even pace to budget"
          />
        </View>
      ) : null}
    </View>
  );
}

function LegendItem({
  color,
  opacity = 1,
  dashed = false,
  label,
}: {
  color: string;
  opacity?: number;
  dashed?: boolean;
  label: string;
}) {
  return (
    <View className="flex-row items-center gap-1.5">
      <Svg width={16} height={LINE_WIDTH}>
        <Line
          x1={LINE_WIDTH / 2}
          x2={16 - LINE_WIDTH / 2}
          y1={LINE_WIDTH / 2}
          y2={LINE_WIDTH / 2}
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={LINE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={dashed ? PACE_DASH : undefined}
        />
      </Svg>
      <Text className="text-xs text-muted-foreground">{label}</Text>
    </View>
  );
}
