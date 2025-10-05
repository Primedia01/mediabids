import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from 'recharts';

const data = [
  { month: 'Jan', winRate: 62, avgBid: 2100 },
  { month: 'Feb', winRate: 65, avgBid: 2250 },
  { month: 'Mar', winRate: 59, avgBid: 1980 },
  { month: 'Apr', winRate: 71, avgBid: 2400 },
  { month: 'May', winRate: 68, avgBid: 2180 },
  { month: 'Jun', winRate: 78, avgBid: 2350 },
];

export default function BidPerformanceChart() {
  return (
    <div className="h-64" data-testid="chart-bid-performance">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="month" 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
          />
          <YAxis 
            yAxisId="left"
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
          />
          <YAxis 
            yAxisId="right"
            orientation="right"
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
          />
          <Legend />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="winRate"
            stroke="hsl(var(--accent))"
            strokeWidth={2}
            dot={{ fill: "hsl(var(--accent))", strokeWidth: 2, r: 4 }}
            name="Win Rate %"
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="avgBid"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
            name="Avg Bid $"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
