import { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

import { ChevronDown } from 'lucide-react';

interface KpiRecord {
  id: string;
  employeeId: string;
  week: string;
  calls?: number; targetCalls?: number;
  meetings?: number; targetMeetings?: number;
  bcs?: number; targetBcs?: number;
  moats?: number; targetMoats?: number;
  submissions?: number; targetSubmissions?: number;
  interviews?: number; targetInterviews?: number;
  dbAdds?: number; targetDbAdds?: number;
}

interface Employee {
  id: string;
  department?: string;
}

interface Props {
  employee: Employee;
  kpis: KpiRecord[];
  onUpdate: (field: string, value: number, weekKey: string) => void;
}

type Period = 'this_week' | 'last_week' | 'this_month' | 'last_month' | 'this_quarter' | 'custom';

const PERIOD_LABELS: Record<Period, string> = {
  this_week: 'This Week',
  last_week: 'Last Week',
  this_month: 'This Month',
  last_month: 'Last Month',
  this_quarter: 'This Quarter',
  custom: 'Custom Range',
};

function getWeekKey(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay() + 1); // Monday
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const weekNum = Math.ceil(d.getDate() / 7);
  return `${y}-${m}-W${String(weekNum).padStart(2, '0')}`;
}

function getPeriodRange(period: Period, customStart?: string, customEnd?: string): { start: Date; end: Date } {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  if (period === 'this_week') {
    const mon = new Date(now); mon.setDate(now.getDate() - now.getDay() + 1);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    return { start: mon, end: sun };
  }
  if (period === 'last_week') {
    const mon = new Date(now); mon.setDate(now.getDate() - now.getDay() - 6);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    return { start: mon, end: sun };
  }
  if (period === 'this_month') {
    return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: new Date(now.getFullYear(), now.getMonth() + 1, 0) };
  }
  if (period === 'last_month') {
    return { start: new Date(now.getFullYear(), now.getMonth() - 1, 1), end: new Date(now.getFullYear(), now.getMonth(), 0) };
  }
  if (period === 'this_quarter') {
    const q = Math.floor(now.getMonth() / 3);
    return { start: new Date(now.getFullYear(), q * 3, 1), end: new Date(now.getFullYear(), q * 3 + 3, 0) };
  }
  if (period === 'custom' && customStart && customEnd) {
    return { start: new Date(customStart), end: new Date(customEnd) };
  }
  // fallback: this week
  const mon = new Date(now); mon.setDate(now.getDate() - now.getDay() + 1);
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  return { start: mon, end: sun };
}

function weeksInRange(start: Date, end: Date): string[] {
  const keys: string[] = [];
  const cur = new Date(start);
  cur.setDate(cur.getDate() - cur.getDay() + 1); // align to Monday
  while (cur <= end) {
    keys.push(getWeekKey(cur));
    cur.setDate(cur.getDate() + 7);
  }
  return [...new Set(keys)];
}

function shortWeekLabel(key: string): string {
  // key: "2026-06-W02" — extract month/week
  const parts = key.split('-');
  if (parts.length < 3) return key;
  const month = new Date(`${parts[0]}-${parts[1]}-01`).toLocaleString('en-US', { month: 'short' });
  const wn = parts[2];
  return `${month} ${wn}`;
}

const SALES_METRICS = [
  { key: 'meetings', targetKey: 'targetMeetings', label: 'Meetings',              defaultTarget: 10,  color: '#6366f1' },
  { key: 'calls',    targetKey: 'targetCalls',    label: 'Calls',                 defaultTarget: 500, color: '#0ea5e9' },
  { key: 'bcs',      targetKey: 'targetBcs',      label: 'Business Conversations', defaultTarget: 25,  color: '#10b981' },
  { key: 'dbAdds',   targetKey: 'targetDbAdds',   label: 'Database Adds',          defaultTarget: 20,  color: '#f43f5e' },
];

const RECRUITING_METRICS = [
  { key: 'calls',       targetKey: 'targetCalls',       label: 'Calls',         defaultTarget: 300, color: '#0ea5e9' },
  { key: 'submissions', targetKey: 'targetSubmissions', label: 'Submittals',    defaultTarget: 3,   color: '#8b5cf6' },
  { key: 'moats',       targetKey: 'targetMoats',       label: 'MOATs',         defaultTarget: 25,  color: '#f59e0b' },
  { key: 'interviews',  targetKey: 'targetInterviews',  label: 'Interviews',    defaultTarget: 2,   color: '#10b981' },
  { key: 'dbAdds',      targetKey: 'targetDbAdds',      label: 'Database Adds', defaultTarget: 20,  color: '#f43f5e' },
];

export default function KPISection({ employee, kpis, onUpdate }: Props) {
  const [period, setPeriod] = useState<Period>('this_week');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);
  const [editingTargets, setEditingTargets] = useState(false);
  const [localTargets, setLocalTargets] = useState<Record<string, number>>({});

  const isSales = employee.department === 'Sales / Program Management';
  const isRecruiting = employee.department === 'Recruiting / Delivery';
  const metrics = isSales ? SALES_METRICS : isRecruiting ? RECRUITING_METRICS : [];

  const { start, end } = useMemo(
    () => getPeriodRange(period, customStart, customEnd),
    [period, customStart, customEnd]
  );

  const weekKeys = useMemo(() => weeksInRange(start, end), [start, end]);
  const isSingleWeek = weekKeys.length <= 1;

  // Aggregate all KPI records in range
  const periodKpis = useMemo(() => {
    return kpis.filter(k => k.employeeId === employee.id && weekKeys.includes(k.week));
  }, [kpis, employee.id, weekKeys]);

  // Sum actual values across all weeks in range
  const totals = useMemo(() => {
    const t: Record<string, number> = {};
    for (const m of metrics) {
      t[m.key] = periodKpis.reduce((s, k) => s + ((k as any)[m.key] || 0), 0);
    }
    return t;
  }, [periodKpis, metrics]);

  // For targets, use the most recent KPI record in range (or defaults)
  const latestKpi = periodKpis[periodKpis.length - 1];
  const getTarget = (m: typeof metrics[0]) =>
    localTargets[m.targetKey] ?? (latestKpi as any)?.[m.targetKey] ?? m.defaultTarget;

  // Chart data: one bar per week per metric (stacked by week only if multi-week)
  const chartData = useMemo(() => {
    if (isSingleWeek) {
      return metrics.map(m => ({
        name: m.label,
        actual: totals[m.key],
        target: getTarget(m),
        color: m.color,
        pct: Math.round((totals[m.key] / getTarget(m)) * 100),
      }));
    }
    // Multi-week: weekly trend per metric (show as week-by-week bars)
    return weekKeys.map(wk => {
      const rec = kpis.find(k => k.employeeId === employee.id && k.week === wk);
      const entry: Record<string, any> = { name: shortWeekLabel(wk) };
      for (const m of metrics) entry[m.key] = rec ? (rec as any)[m.key] || 0 : 0;
      return entry;
    });
  }, [isSingleWeek, weekKeys, metrics, totals, kpis, employee.id]);

  const currentWeekKey = getWeekKey(new Date());

  return (
    <div className="max-w-3xl">
      {/* Header + Period Selector */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">KPIs</h2>
        <div className="flex items-center gap-2">
          {/* Period quick-select pills */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
            {(['this_week', 'last_week', 'this_month', 'last_month', 'this_quarter'] as Period[]).map(p => (
              <button
                key={p}
                onClick={() => { setPeriod(p); setShowPeriodMenu(false); }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${period === p ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          {/* Custom range */}
          <div className="relative">
            <button
              onClick={() => setShowPeriodMenu(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${period === 'custom' ? 'bg-black text-white border-black' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
            >
              Custom
              <ChevronDown className="w-3 h-3" />
            </button>
            {showPeriodMenu && (
              <div className="absolute right-0 top-9 bg-white rounded-2xl shadow-xl border border-gray-200 p-4 z-20 w-64">
                <p className="text-xs font-semibold text-gray-500 mb-3">Custom Date Range</p>
                <div className="space-y-2 mb-3">
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Start</label>
                    <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="w-full px-3 py-2 text-sm bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">End</label>
                    <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="w-full px-3 py-2 text-sm bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black" />
                  </div>
                </div>
                <button
                  onClick={() => { if (customStart && customEnd) { setPeriod('custom'); setShowPeriodMenu(false); } }}
                  disabled={!customStart || !customEnd}
                  className="w-full py-2 bg-black text-white text-sm font-medium rounded-xl disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Period label */}
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-gray-500">
          {start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          {!isSingleWeek && <span className="ml-2 text-gray-400">· {weekKeys.length} weeks</span>}
        </p>
        <button
          onClick={() => setEditingTargets(v => !v)}
          className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-all ${editingTargets ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          {editingTargets ? 'Done' : 'Edit Targets'}
        </button>
      </div>

      {metrics.length === 0 && (
        <p className="text-gray-500 text-center py-10 text-sm">Operations KPIs are custom per project.</p>
      )}

      {/* Metric Cards */}
      {metrics.length > 0 && (
        <div className="space-y-2 mb-6">
          {metrics.map(m => {
            const actual = totals[m.key];
            const target = getTarget(m);
            const pct = Math.min(Math.round((actual / target) * 100), 100);
            const over = actual > target;

            return (
              <div key={m.key} className="bg-white rounded-xl px-4 py-3 shadow-sm border border-gray-200">
                <div className="flex items-center gap-3">
                  {/* Color dot + label */}
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: m.color }} />
                  <div className="w-36 flex-shrink-0">
                    <span className="text-xs font-semibold text-gray-700">{m.label}</span>
                  </div>
                  {/* Progress bar */}
                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: m.color }} />
                  </div>
                  {/* Actual / target */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs font-bold text-gray-800 w-16 text-right tabular-nums">
                      {actual.toLocaleString()} <span className="font-normal text-gray-400">/ {target.toLocaleString()}</span>
                    </span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-lg min-w-[42px] text-center ${over ? 'bg-green-100 text-green-700' : pct >= 75 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
                      {pct}%
                    </span>
                    {isSingleWeek && (
                      <input
                        type="number"
                        min="0"
                        value={actual}
                        onChange={e => onUpdate(m.key, parseInt(e.target.value) || 0, currentWeekKey)}
                        className="w-16 px-2 py-1 text-xs text-center bg-gray-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    )}
                    {editingTargets && (
                      <input
                        type="number"
                        min="1"
                        value={localTargets[m.targetKey] ?? target}
                        onChange={e => setLocalTargets(prev => ({ ...prev, [m.targetKey]: parseInt(e.target.value) || 1 }))}
                        onBlur={e => onUpdate(m.targetKey, parseInt(e.target.value) || 1, currentWeekKey)}
                        className="w-16 px-2 py-1 text-xs text-center bg-yellow-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="target"
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Chart */}
      {metrics.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
            {isSingleWeek ? 'Actual vs. Target' : 'Weekly Trend'}
          </p>

          {isSingleWeek ? (
            /* Custom actual-vs-target bar chart — no recharts, no key issues */
            <div className="space-y-3">
              {metrics.map(m => {
                const actual = totals[m.key];
                const target = getTarget(m);
                const pct = Math.min((actual / Math.max(target, 1)) * 100, 100);
                const overTarget = actual > target;
                return (
                  <div key={m.key} className="flex items-center gap-3">
                    <div className="w-28 flex-shrink-0 text-xs font-semibold text-gray-600 truncate">{m.label}</div>
                    <div className="flex-1 relative h-6 bg-gray-100 rounded-lg overflow-hidden">
                      {/* Target marker */}
                      <div className="absolute top-0 bottom-0 w-0.5 bg-gray-400 z-10" style={{ left: '100%', transform: 'translateX(-1px)' }} />
                      {/* Actual bar */}
                      <div
                        className="h-full rounded-lg transition-all duration-500 flex items-center justify-end pr-2"
                        style={{ width: `${pct}%`, backgroundColor: m.color, minWidth: actual > 0 ? '2rem' : '0' }}
                      >
                        {actual > 0 && <span className="text-white text-xs font-bold tabular-nums">{actual}</span>}
                      </div>
                    </div>
                    <div className="w-16 flex-shrink-0 text-right">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${overTarget ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        /{target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Multi-week trend using recharts with static Bar children */
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barCategoryGap="30%">
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} width={35} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
                {metrics[0] && <Bar dataKey={metrics[0].key} name={metrics[0].label} fill={metrics[0].color} radius={[4,4,0,0]} />}
                {metrics[1] && <Bar dataKey={metrics[1].key} name={metrics[1].label} fill={metrics[1].color} radius={[4,4,0,0]} />}
                {metrics[2] && <Bar dataKey={metrics[2].key} name={metrics[2].label} fill={metrics[2].color} radius={[4,4,0,0]} />}
                {metrics[3] && <Bar dataKey={metrics[3].key} name={metrics[3].label} fill={metrics[3].color} radius={[4,4,0,0]} />}
                {metrics[4] && <Bar dataKey={metrics[4].key} name={metrics[4].label} fill={metrics[4].color} radius={[4,4,0,0]} />}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
