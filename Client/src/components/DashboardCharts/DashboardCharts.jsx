import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import styles from './DashboardCharts.module.css';

export default function DashboardCharts({ data = [] }) {
  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>Budget vs. Spent by Trip</h2>
          <span className={styles.subtitle}>
            Comparison of allocated budget and actual spending
          </span>
        </div>

        <div className={styles.legendRow}>
          <span className={styles.legendItem}>
            <span
              className={styles.dot}
              style={{ backgroundColor: '#2d5a40' }}
            />
            Budget
          </span>
          <span className={styles.legendItem}>
            <span
              className={styles.dot}
              style={{ backgroundColor: '#df7356' }}
            />
            Spent
          </span>
        </div>
      </div>

      {data.length > 0 ? (
        <div className={styles.chartWrap}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              barGap={6}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#efeae2"
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#7c827d', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#7c827d', fontSize: 12 }}
                tickFormatter={(val) => `$${val}`}
              />
              <Tooltip
                cursor={{ fill: '#f7f4ef' }}
                formatter={(value, name) => [
                  `$${Number(value).toLocaleString()}`,
                  name === 'budget' ? 'Budget' : 'Spent',
                ]}
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid #ece8e1',
                  fontSize: '0.83rem',
                }}
              />
              <Bar
                dataKey="budget"
                name="budget"
                fill="#2d5a40"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="spent"
                name="spent"
                fill="#df7356"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className={styles.empty}>No trip budget data available yet.</div>
      )}
    </div>
  );
}