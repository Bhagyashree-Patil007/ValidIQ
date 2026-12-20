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

const VOTE_COLORS = ['#4f46e5', '#f97316'];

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
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
      </div>
      {children}
    </Card>
  );
}

function NoChartData({ children }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 px-5 text-center text-sm text-slate-500">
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
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            dataKey="bucket"
            tickFormatter={(value) => formatBucket(value, granularity)}
            tick={{ fill: '#64748b', fontSize: 11 }}
            minTickGap={24}
          />
          <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} />
          <Tooltip
            labelFormatter={(value) => formatBucket(value, granularity)}
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#e2e8f0',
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
          color="#4f46e5"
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
          color="#0f766e"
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
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis
                  dataKey="category"
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={68}
                  tick={{ fill: '#64748b', fontSize: 10 }}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="interestedVotes"
                  name="Interested votes"
                  fill="#4f46e5"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="notInterestedVotes"
                  name="Not interested"
                  fill="#f97316"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="totalFeedback"
                  name="Feedback"
                  fill="#0f766e"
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
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartPanel>
    </section>
  );
}
