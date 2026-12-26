import { useId } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { COLORS } from '../lib/colors'

const AXIS = { fill: 'var(--color-ink-3)', fontSize: 12 }
const GRID = 'var(--color-line)'
const TRACK = 'var(--color-fog)'
const plain = (value) => value.toLocaleString('en-US', { maximumFractionDigits: 1 })
const quiet = { axisLine: false, tickLine: false, tick: AXIS }

function ChartTip({ active, label, payload, format, labels, total, title, note }) {
  if (!active || !payload?.length) return null
  const rows = payload.filter((item) => item.value != null)
  const row = rows[0]?.payload
  return (
    <div className="rounded-xl border border-line bg-card px-3.5 py-2.5 shadow-lift">
      {(title || label != null) && <p className="mb-1.5 text-[12.5px] font-semibold text-ink-2">{title ? title(row) : label}</p>}
      <div className="grid gap-1">
        {rows.map((item) => (
          <div key={String(item.dataKey ?? item.name)} className="flex items-center justify-between gap-5 text-[13px]">
            <span className="flex items-center gap-2 text-ink-2">
              <span className="size-2.5 rounded-[3px]" style={{ background: item.payload?.color ?? item.color }} />
              {labels?.[String(item.dataKey)] ?? item.name}
            </span>
            <span className="num font-semibold">{format(item.value)}</span>
          </div>
        ))}
        {total && rows.length > 1 && (
          <div className="mt-1 flex items-center justify-between gap-5 border-t border-line pt-1.5 text-[13px]">
            <span className="text-ink-2">Total</span>
            <span className="num font-semibold">{format(rows.reduce((sum, item) => sum + item.value, 0))}</span>
          </div>
        )}
        {note && row && <p className="text-[12.5px] text-ink-3">{note(row)}</p>}
      </div>
    </div>
  )
}

/** Coloured squares with names, and values where there are any. */
export function Legend({ items, className = 'grid gap-2.5' }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.label} className="flex items-center justify-between gap-4 text-[13.5px]">
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="size-3.5 shrink-0 rounded-[5px]" style={{ background: item.color }} />
            <span className="truncate" title={item.label}>{item.label}</span>
          </span>
          {item.value != null && <span className="num font-semibold text-ink-2">{item.value}</span>}
        </li>
      ))}
    </ul>
  )
}

/** A soft filled line: one value over time. `title` and `note` write the tooltip from a row. */
export function TrendChart({ data, xKey, yKey, label, color = COLORS.leaf, height = 220, format = plain, yWidth = 36, domain, title, note }) {
  const id = useId()
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={xKey} {...quiet} tickMargin={10} minTickGap={14} />
        <YAxis {...quiet} width={yWidth} tickFormatter={format} allowDecimals={false} domain={domain} />
        <Tooltip
          cursor={{ stroke: color, strokeOpacity: 0.25, strokeWidth: 2 }}
          content={<ChartTip format={format} labels={{ [yKey]: label }} title={title} note={note} />}
        />
        <Area
          type="monotone"
          dataKey={yKey}
          name={label}
          stroke={color}
          strokeWidth={2.5}
          fill={'url(#' + id + ')'}
          dot={{ r: 3.5, fill: 'var(--color-card)', fillOpacity: 1, stroke: color, strokeWidth: 2 }}
          activeDot={{ r: 6, fill: color, stroke: 'var(--color-card)', strokeWidth: 2.5 }}
          animationDuration={1100}
          animationEasing="ease-out"
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** Several lines against each other. Series: { key, label, color }. */
export function LinesChart({ data, xKey, series, height = 300, format = plain, yWidth = 44, domain }) {
  const labels = Object.fromEntries(series.map((item) => [item.key, item.label]))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={xKey} {...quiet} tickMargin={10} minTickGap={14} />
        <YAxis {...quiet} width={yWidth} tickFormatter={format} domain={domain} />
        <Tooltip cursor={{ stroke: 'var(--color-edge)', strokeDasharray: '4 4' }} content={<ChartTip format={format} labels={labels} />} />
        {series.map((item, index) => (
          <Line
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.label}
            stroke={item.color}
            strokeWidth={2.5}
            connectNulls
            dot={{ r: 3.5, fill: item.color, strokeWidth: 0 }}
            activeDot={{ r: 6, stroke: 'var(--color-card)', strokeWidth: 2.5 }}
            animationDuration={1000}
            animationBegin={index * 160}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

/** One part of a column. Only the lowest and the highest part that is there get round corners. */
function Part({ series, name, payload, ...shape }) {
  const there = series.filter((item) => payload[item.key] > 0)
  const top = there.at(-1)?.key === name ? 7 : 0
  const bottom = there[0]?.key === name ? 7 : 0
  return <Rectangle {...shape} radius={[top, top, bottom, bottom]} />
}

/** Stacked columns with rounded ends. */
export function StackedBars({ data, xKey, series, height = 300, format = plain, yWidth = 44, barSize = 34 }) {
  const labels = Object.fromEntries(series.map((item) => [item.key, item.label]))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: 0 }} barSize={barSize}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={xKey} {...quiet} tickMargin={10} minTickGap={14} />
        <YAxis {...quiet} width={yWidth} tickFormatter={format} allowDecimals={false} />
        <Tooltip cursor={{ fill: TRACK, radius: 8 }} content={<ChartTip format={format} labels={labels} total />} />
        {series.map((item, index) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            name={item.label}
            stackId="stack"
            fill={item.color}
            stroke="var(--color-card)"
            strokeWidth={1.5}
            shape={(props) => <Part {...props} series={series} name={item.key} />}
            animationDuration={900}
            animationBegin={index * 140}
            animationEasing="ease-out"
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Bars from left to right, the first row on top. A row can bring its own `color`. */
export function RankBars({ data, labelKey, valueKey, name, color = COLORS.leaf, format = plain, max, labelWidth = 150 }) {
  return (
    <ResponsiveContainer width="100%" height={data.length * 44 + 10}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }} barSize={18}>
        <XAxis type="number" hide domain={[0, max ?? 'dataMax']} />
        <YAxis type="category" dataKey={labelKey} width={labelWidth} axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: 'var(--color-ink-2)' }} />
        <Tooltip cursor={{ fill: TRACK, radius: 8 }} content={<ChartTip format={format} />} />
        <Bar dataKey={valueKey} name={name} fill={color} radius={9} background={{ fill: TRACK, radius: 9 }} animationDuration={900} animationEasing="ease-out" />
      </BarChart>
    </ResponsiveContainer>
  )
}

/** A ring of shares with something in the middle. Data: { label, value, color }. */
export function Donut({ data, size = 190, thickness = 26, center, format = plain }) {
  const shown = data.filter((item) => item.value > 0).map((item) => ({ ...item, fill: item.color }))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip content={<ChartTip format={format} />} wrapperStyle={{ zIndex: 5 }} />
          <Pie
            data={shown}
            dataKey="value"
            nameKey="label"
            innerRadius={size / 2 - thickness}
            outerRadius={size / 2 - 2}
            startAngle={90}
            endAngle={-270}
            paddingAngle={shown.length > 1 ? 2.5 : 0}
            cornerRadius={6}
            stroke="none"
            animationDuration={1100}
            animationEasing="ease-out"
          />
        </PieChart>
      </ResponsiveContainer>
      {center && <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">{center}</div>}
    </div>
  )
}

/** A plain progress ring for a share between 0 and 1. */
export function Ring({ value, size = 120, stroke = 10, color = COLORS.leaf, children }) {
  const radius = (size - stroke) / 2
  const length = 2 * Math.PI * radius
  const share = Math.max(0, Math.min(1, value || 0))
  const circle = { cx: size / 2, cy: size / 2, r: radius, fill: 'none', strokeWidth: stroke }
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle {...circle} stroke={TRACK} />
        {share > 0 && (
          <circle
            {...circle}
            stroke={color}
            strokeLinecap="round"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - share)}
            style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        )}
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
    </div>
  )
}
