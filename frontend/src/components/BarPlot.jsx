import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const TICK = { fill: 'var(--muted)', fontSize: 12 }

const PlotTooltip = ({ active, payload, label, describe }) =>
  active && payload?.length ? (
    <div className="px-3 py-2 rounded-lg bg-card border border-line shadow-lg text-sm">
      <p className="text-muted">{describe(label)}</p>
      <p className="font-semibold">{payload[0].value} {payload[0].name}</p>
    </div>
  ) : null

const BarPlot = ({ title, summary, data, x, unit, formatX = String, describe = formatX, showValues }) => (
  <figure className="card p-5 min-w-0">
    <figcaption>
      <h2 className="font-semibold">{title}</h2>
      <p className="text-sm text-muted">{summary}</p>
    </figcaption>
    <div role="img" aria-label={`${title}. ${summary}`} className="h-60 mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey={x} tickFormatter={formatX} tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--control)' }} />
          <YAxis allowDecimals={false} width={28} tick={TICK} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'var(--soft)' }} content={<PlotTooltip describe={describe} />} />
          <Bar dataKey="count" name={unit} fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false}>
            {showValues && <LabelList dataKey="count" position="top" fill="var(--ink)" fontSize={12} />}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </figure>
)

export default BarPlot
