import React, { useState } from 'react';

/**
 * Responsive SVG Bar Chart for Daily/Weekly Revenue & Bookings
 */
export const WeeklyBarChart = ({
  data = [
    { label: 'Mon', value: 3400, secondary: 3 },
    { label: 'Tue', value: 4200, secondary: 4 },
    { label: 'Wed', value: 2800, secondary: 2 },
    { label: 'Thu', value: 5600, secondary: 5 },
    { label: 'Fri', value: 7200, secondary: 6 },
    { label: 'Sat', value: 9800, secondary: 8 },
    { label: 'Sun', value: 8900, secondary: 7 }
  ],
  title = 'Revenue & Bookings Trend',
  subtitle = 'Daily match receipts and slot volume over the past 7 days',
  height = 240,
  barColor = '#2563EB',
  highlightColor = '#10B981'
}) => {
  const [hovered, setHovered] = useState(null);

  const maxValue = Math.max(...data.map(d => d.value), 1);
  const chartHeight = 160;
  const chartWidth = 520;
  const barWidth = 38;
  const barSpacing = (chartWidth - 60) / data.length;

  return (
    <div className="table-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-dark)', margin: 0 }}>
            {title}
          </h3>
          {subtitle && (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
              {subtitle}
            </p>
          )}
        </div>
        {hovered !== null && (
          <div style={{ background: '#0F172A', color: '#FFFFFF', padding: '6px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', textAlign: 'right' }}>
            <span>{data[hovered].label}: </span>
            <span style={{ color: '#34D399' }}>₹{data[hovered].value.toLocaleString()}</span>
            {data[hovered].secondary !== undefined && (
              <span style={{ color: '#94A3B8', marginLeft: '6px' }}>({data[hovered].secondary} slots)</span>
            )}
          </div>
        )}
      </div>

      <div style={{ flex: 1, position: 'relative', width: '100%' }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 40}`}
          style={{ width: '100%', height: height, overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="barGradientPrimary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={barColor} stopOpacity="1" />
              <stop offset="100%" stopColor={barColor} stopOpacity="0.65" />
            </linearGradient>
            <linearGradient id="barGradientHighlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={highlightColor} stopOpacity="1" />
              <stop offset="100%" stopColor={highlightColor} stopOpacity="0.7" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
            const y = chartHeight - pct * chartHeight + 10;
            const val = Math.round(pct * maxValue);
            return (
              <g key={idx}>
                <line
                  x1="45"
                  y1={y}
                  x2={chartWidth}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={pct === 0 ? 'none' : '3 3'}
                  strokeWidth="1"
                />
                <text
                  x="40"
                  y={y + 4}
                  fill="#94A3B8"
                  fontSize="10"
                  fontWeight="600"
                  textAnchor="end"
                >
                  ₹{val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {data.map((item, idx) => {
            const x = 55 + idx * barSpacing + (barSpacing - barWidth) / 2;
            const barH = (item.value / maxValue) * chartHeight;
            const y = chartHeight - barH + 10;
            const isHovered = hovered === idx;
            const isPeak = item.value === maxValue;

            return (
              <g
                key={idx}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: 'pointer' }}
              >
                {/* Background column highlight on hover */}
                {isHovered && (
                  <rect
                    x={55 + idx * barSpacing}
                    y="10"
                    width={barSpacing}
                    height={chartHeight}
                    fill="#F1F5F9"
                    rx="6"
                    opacity="0.6"
                  />
                )}

                {/* Actual Bar */}
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barH, 4)}
                  rx="6"
                  fill={isPeak ? 'url(#barGradientHighlight)' : 'url(#barGradientPrimary)'}
                  style={{
                    transition: 'all 0.2s ease',
                    filter: isHovered ? 'drop-shadow(0 4px 10px rgba(37,99,235,0.35))' : 'none'
                  }}
                />

                {/* Top value badge */}
                {(isHovered || isPeak) && (
                  <text
                    x={x + barWidth / 2}
                    y={y - 6}
                    fill={isPeak ? '#059669' : '#1E40AF'}
                    fontSize="10.5"
                    fontWeight="800"
                    textAnchor="middle"
                  >
                    ₹{item.value >= 1000 ? `${(item.value / 1000).toFixed(1)}k` : item.value}
                  </text>
                )}

                {/* Bottom X-axis label */}
                <text
                  x={x + barWidth / 2}
                  y={chartHeight + 28}
                  fill={isHovered ? 'var(--text-dark)' : '#64748B'}
                  fontSize="11.5"
                  fontWeight={isHovered ? '800' : '600'}
                  textAnchor="middle"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

/**
 * Responsive Area Spline Growth Curve Chart
 */
export const AreaGrowthChart = ({
  data = [
    { label: 'May', value: 120000 },
    { label: 'Jun', value: 185000 },
    { label: 'Jul', value: 240000 },
    { label: 'Aug', value: 310000 },
    { label: 'Sep', value: 380000 },
    { label: 'Oct', value: 482600 }
  ],
  title = 'Monthly Gross Revenue Trajectory',
  subtitle = 'Cumulative platform GMV growth across verified turf arenas',
  height = 240,
  strokeColor = '#10B981',
  fillGradientId = 'areaGreenGlow'
}) => {
  const [hovered, setHovered] = useState(null);

  const maxValue = Math.max(...data.map(d => d.value), 1);
  const chartHeight = 160;
  const chartWidth = 520;
  const padLeft = 55;
  const usableWidth = chartWidth - padLeft - 20;
  const stepX = usableWidth / (data.length - 1);

  // Compute points
  const points = data.map((d, i) => {
    const x = padLeft + i * stepX;
    const y = chartHeight - (d.value / maxValue) * (chartHeight - 20) + 10;
    return { x, y, ...d };
  });

  // Construct SVG Bezier Curve path
  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cpX1 = p0.x + (p1.x - p0.x) / 2;
    const cpY1 = p0.y;
    const cpX2 = p0.x + (p1.x - p0.x) / 2;
    const cpY2 = p1.y;
    pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
  }

  const areaD = `${pathD} L ${points[points.length - 1].x} ${chartHeight + 10} L ${points[0].x} ${chartHeight + 10} Z`;

  return (
    <div className="table-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-dark)', margin: 0 }}>
            {title}
          </h3>
          {subtitle && (
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
              {subtitle}
            </p>
          )}
        </div>
        {hovered !== null && (
          <div style={{ background: '#0F172A', color: '#FFFFFF', padding: '6px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700' }}>
            <span>{data[hovered].label}: </span>
            <span style={{ color: '#34D399' }}>₹{data[hovered].value.toLocaleString()}</span>
          </div>
        )}
      </div>

      <div style={{ flex: 1, position: 'relative', width: '100%' }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 40}`}
          style={{ width: '100%', height: height, overflow: 'visible' }}
        >
          <defs>
            <linearGradient id={fillGradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.4" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.33, 0.66, 1].map((pct, idx) => {
            const y = chartHeight - pct * (chartHeight - 20) + 10;
            const val = Math.round(pct * maxValue);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - 10}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={pct === 0 ? 'none' : '3 3'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  fill="#94A3B8"
                  fontSize="10"
                  fontWeight="600"
                  textAnchor="end"
                >
                  ₹{(val / 1000).toFixed(0)}k
                </text>
              </g>
            );
          })}

          {/* Shaded Area */}
          <path d={areaD} fill={`url(#${fillGradientId})`} />

          {/* Spline Line */}
          <path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Data Points */}
          {points.map((pt, idx) => {
            const isHovered = hovered === idx;
            return (
              <g
                key={idx}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: 'pointer' }}
              >
                {/* Invisible hover target */}
                <circle cx={pt.x} cy={pt.y} r="16" fill="transparent" />

                {/* Outer ring */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? '7' : '5'}
                  fill="#FFFFFF"
                  stroke={strokeColor}
                  strokeWidth={isHovered ? '3.5' : '2.5'}
                  style={{ transition: 'all 0.15s ease' }}
                />

                {/* X axis labels */}
                <text
                  x={pt.x}
                  y={chartHeight + 28}
                  fill={isHovered ? 'var(--text-dark)' : '#64748B'}
                  fontSize="11.5"
                  fontWeight={isHovered ? '800' : '600'}
                  textAnchor="middle"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

/**
 * Donut / Radial Distribution Chart
 */
export const DonutDistributionChart = ({
  data = [
    { label: 'Box Cricket', value: 58, color: '#2563EB' },
    { label: 'Football', value: 24, color: '#10B981' },
    { label: 'Badminton', value: 12, color: '#F59E0B' },
    { label: 'Pickleball', value: 6, color: '#8B5CF6' }
  ],
  title = 'Sport Discipline Distribution',
  subtitle = 'Revenue and booking share across sports formats',
  centerLabel = 'Total Share',
  centerValue = '100%'
}) => {
  const [activeIdx, setActiveIdx] = useState(null);

  const total = data.reduce((acc, d) => acc + d.value, 0);
  const size = 180;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="table-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-dark)', margin: 0 }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: '20px', flex: 1 }}>
        {/* Donut SVG */}
        <div style={{ position: 'relative', width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth={strokeWidth}
            />
            {data.map((item, idx) => {
              const pct = item.value / total;
              const strokeDasharray = `${pct * circumference} ${circumference}`;
              const strokeDashoffset = -cumulativeOffset;
              cumulativeOffset += pct * circumference;
              const isHovered = activeIdx === idx;

              return (
                <circle
                  key={idx}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  style={{
                    transition: 'all 0.25s ease',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseLeave={() => setActiveIdx(null)}
                />
              );
            })}
          </svg>

          {/* Donut Center text */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              {activeIdx !== null ? data[activeIdx].label : centerLabel}
            </span>
            <span style={{ fontSize: '1.4rem', fontWeight: '900', color: 'var(--text-dark)' }}>
              {activeIdx !== null ? `${data[activeIdx].value}%` : centerValue}
            </span>
          </div>
        </div>

        {/* Legend Chips */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '150px' }}>
          {data.map((item, idx) => {
            const isHovered = activeIdx === idx;
            return (
              <div
                key={idx}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  background: isHovered ? '#F8FAFC' : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '4px', background: item.color }}></span>
                  <span style={{ fontSize: '0.85rem', fontWeight: isHovered ? '800' : '600', color: 'var(--text-dark)' }}>
                    {item.label}
                  </span>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: '800', color: item.color }}>
                  {item.value}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Peak Time Slot Occupancy Heatmap Bar
 */
export const PeakOccupancyBar = ({
  data = [
    { label: 'Morning (6 AM - 11 AM)', percent: 78, color: '#3B82F6', bookings: '14 slots booked' },
    { label: 'Afternoon (12 PM - 4 PM)', percent: 45, color: '#F59E0B', bookings: '8 slots booked' },
    { label: 'Prime Evening (5 PM - 9 PM)', percent: 94, color: '#10B981', bookings: '19 slots booked (Peak)' },
    { label: 'Late Night (9 PM - 12 AM)', percent: 86, color: '#8B5CF6', bookings: '16 slots booked' }
  ],
  title = 'Slot Utilization by Time of Day',
  subtitle = 'Occupancy percentage across operating shift hours'
}) => {
  return (
    <div className="table-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '18px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-dark)', margin: 0 }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '3px 0 0 0' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, justifyContent: 'center' }}>
        {data.map((item, idx) => (
          <div key={idx}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontSize: '0.84rem' }}>
              <span style={{ fontWeight: '700', color: 'var(--text-dark)' }}>{item.label}</span>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{item.bookings}</span>
                <strong style={{ color: item.color, fontSize: '0.9rem' }}>{item.percent}%</strong>
              </div>
            </div>
            <div style={{ width: '100%', height: '10px', background: '#F1F5F9', borderRadius: '999px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${item.percent}%`,
                  height: '100%',
                  background: item.color,
                  borderRadius: '999px',
                  transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
