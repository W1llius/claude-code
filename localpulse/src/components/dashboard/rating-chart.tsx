"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function RatingChart({ data, labels }: { data: { month: string; average: number | null; count: number }[]; labels: { average: string; count: string } }) {
  return (
    <div className="h-64 w-full" role="img" aria-label={`${labels.average} / ${labels.count}`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid stroke="#E2E8E4" vertical={false} />
          <XAxis dataKey="month" tickFormatter={(m: string) => m.slice(5)} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="r" domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="c" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 6, border: "1px solid #E2E8E4", fontSize: 12 }} />
          <Bar yAxisId="c" dataKey="count" name={labels.count} fill="#A4F5BC" radius={[3, 3, 0, 0]} />
          <Line yAxisId="r" dataKey="average" name={labels.average} stroke="#111C17" strokeWidth={2} dot={{ r: 3 }} connectNulls />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
