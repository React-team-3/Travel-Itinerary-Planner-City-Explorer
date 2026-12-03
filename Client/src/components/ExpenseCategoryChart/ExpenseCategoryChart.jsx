import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import styles from './ExpenseCategoryChart.module.css';

const CATEGORY_CONFIG = [
  { name: 'Transportation', color: '#486657' },
  { name: 'Accommodation', color: '#df7356' },
  { name: 'Food', color: '#d89d43' },
  { name: 'Activities', color: '#6d597a' },
  { name: 'Shopping', color: '#c95f49' },
  { name: 'Other', color: '#9aa09b' },
];

export default function ExpenseCategoryChart({ expenses = [] }) {
  const totalSpent = expenses.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const categoryData = CATEGORY_CONFIG.map((cat) => {
    const amount = expenses
      .filter((item) => item.category === cat.name)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    const percentage =
      totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;

    return {
      ...cat,
      value: amount,
      percentage,
    };
  });

  const activeSlices = categoryData.filter((item) => item.value > 0);

  if (totalSpent === 0) {
    return (
      <div className={styles.emptyState}>
        No expenses recorded for this trip yet.
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.chartBox}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={activeSlices}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={86}
              paddingAngle={2}
              stroke="none"
            >
              {activeSlices.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`$${Number(value).toLocaleString()}`, name]}
              contentStyle={{
                borderRadius: '10px',
                border: '1px solid #ece8e1',
                fontSize: '0.82rem',
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className={styles.centerText}>
          <span className={styles.totalValue}>
            ${totalSpent.toLocaleString()}
          </span>
          <span className={styles.totalLabel}>spent</span>
        </div>
      </div>

      <ul className={styles.legendList}>
        {categoryData.map((item) => (
          <li key={item.name} className={styles.legendItem}>
            <span className={styles.legendLeft}>
              <span
                className={styles.dot}
                style={{ backgroundColor: item.color }}
              />
              <span>{item.name}</span>
            </span>

            <span className={styles.legendRight}>
              <span className={styles.amountTag}>
                ${item.value.toLocaleString()}
              </span>
              <span className={styles.percentTag}>{item.percentage}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}