import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../../common/Card.jsx';

const VOTE_COLORS = ['#007BA7', '#FF2D95'];

function formatBucket(value, granularity) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const options =
    granularity === 'month'
      ? { month: 'short', year: 'numeric' }
      : { month: 'short', day: 'numeric', year: '2-digit' };

  return new Intl.DateTimeFormat('en-US', {
    ...options,
    timeZone: 'UTC',
  }).format(date);
}

function ChartPanel({ title, description, children }) {
  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-text">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-text-muted">{description}</p>
      </div>
      {children}
    </Card>
  );
}

function NoChartData({ children }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-xl border border-border bg-surface-raised/60 px-5 text-center text-sm text-text-muted">
      {children}
    </div>
  );
}

function TrendChart({ data, granularity, dataKey, color, emptyMessage }) {
  if (data.length === 0) {
    return <NoChartData>{emptyMessage}</NoChartData>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
          <CartesianGrid stroke="rgba(148, 163, 184, 0.18)" strokeDasharray="3 3" />
          <XAxis
            dataKey="bucket"
            tickFormatter={(value) => formatBucket(value, granularity)}
            tick={{ fill: '#9ca3af', fontSize: 11 }}
            minTickGap={24}
          />
          <YAxis allowDecimals={false} tick={{ fill: '#9ca3af', fontSize: 11 }} />
          <Tooltip
            labelFormatter={(value) => formatBucket(value, granularity)}
            contentStyle={{
              borderRadius: '12px',
              borderColor: 'rgba(255, 255, 255, 0.14)',
              backgroundColor: '#12161a',
              color: '#f3f4f6',
              fontSize: '12px',
            }}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            name={dataKey === 'count' ? 'Records' : dataKey}
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function AnalyticsCharts({ analytics }) {
  const { totals, voteTrends, feedbackTrends, categoryAnalytics, trendPeriod } =
    analytics;
  const voteDistribution = [
    { name: 'Interested', value: totals.interestedVotes },
    { name: 'Not interested', value: totals.notInterestedVotes },
  ].filter((item) => item.value > 0);

  return (
    <section aria-label="Analytics charts" className="grid gap-5 lg:grid-cols-2">
      <ChartPanel
        title="Voting trends"
        description="Vote records created over time, grouped by the selected UTC interval. Vote changes do not create new records."
      >
        <TrendChart
          data={voteTrends}
          granularity={trendPeriod.granularity}
          dataKey="count"
          color="#007BA7"
          emptyMessage="No vote records were created during this reporting period."
        />
      </ChartPanel>

      <ChartPanel
        title="Feedback trends"
        description="Feedback records grouped by their creation date."
      >
        <TrendChart
          data={feedbackTrends}
          granularity={trendPeriod.granularity}
          dataKey="count"
          color="#FF2D95"
          emptyMessage="No feedback records were created during this reporting period."
        />
      </ChartPanel>

      <ChartPanel
        title="Category performance"
        description="Current vote records and feedback records across your products in each category."
      >
        {categoryAnalytics.length === 0 ? (
          <NoChartData>No category data is available for these filters.</NoChartData>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryAnalytics}
                margin={{ top: 8, right: 8, bottom: 48, left: -16 }}
              >
                <CartesianGrid stroke="rgba(148, 163, 184, 0.18)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="category"
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={68}
                  tick={{ fill: '#9ca3af', fontSize: 10 }}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: 'rgba(255, 255, 255, 0.14)',
                    backgroundColor: '#12161a',
                    color: '#f3f4f6',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ color: '#d1d5db', fontSize: '12px' }} />
                <Bar
                  dataKey="interestedVotes"
                  name="Interested votes"
                  fill="#007BA7"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="notInterestedVotes"
                  name="Not interested"
                  fill="#FF2D95"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="totalFeedback"
                  name="Feedback"
                  fill="#45b5a8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>

      <ChartPanel
        title="Vote distribution"
        description="Current Interested and Not Interested vote records for the selected activity period."
      >
        {voteDistribution.length === 0 ? (
          <NoChartData>No vote records are available for this period.</NoChartData>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={voteDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={96}
                  paddingAngle={3}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {voteDistribution.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={VOTE_COLORS[index % VOTE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: 'rgba(255, 255, 255, 0.14)',
                    backgroundColor: '#12161a',
                    color: '#f3f4f6',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ color: '#d1d5db', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>
    </section>
  );
}
