import { useEffect, useState } from 'react';
import { Users, TrendingUp, Phone, MessageSquare, FileText, CalendarCheck, UserCheck, Database, Clock } from 'lucide-react';
import { Link } from 'react-router';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Employee {
  id: string;
  name: string;
  department: string;
}

interface KPI {
  id: string;
  employeeId: string;
  week: string;
  calls?: number;        targetCalls?: number;
  meetings?: number;     targetMeetings?: number;
  bcs?: number;          targetBcs?: number;
  moats?: number;        targetMoats?: number;
  submissions?: number;  targetSubmissions?: number;
  interviews?: number;   targetInterviews?: number;
  dbAdds?: number;       targetDbAdds?: number;
}

function getThisWeekKey(): string {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const mon = new Date(now);
  mon.setDate(now.getDate() - now.getDay() + 1);
  const y = mon.getFullYear();
  const m = String(mon.getMonth() + 1).padStart(2, '0');
  const wn = Math.ceil(mon.getDate() / 7);
  return `${y}-${m}-W${String(wn).padStart(2, '0')}`;
}

function MiniBar({ value, target, color }: { value: number; target: number; color: string }) {
  const pct = Math.min(Math.round((value / Math.max(target, 1)) * 100), 100);
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs tabular-nums text-gray-500 w-6 text-right">{pct}%</span>
    </div>
  );
}

const SALES_METRICS = [
  { key: 'meetings',  target: 'targetMeetings',  label: 'Meetings', defaultTarget: 10,  color: '#6366f1' },
  { key: 'calls',     target: 'targetCalls',     label: 'Calls',    defaultTarget: 500, color: '#0ea5e9' },
  { key: 'bcs',       target: 'targetBcs',       label: 'BCs',      defaultTarget: 25,  color: '#10b981' },
  { key: 'dbAdds',    target: 'targetDbAdds',    label: 'DB Adds',  defaultTarget: 20,  color: '#f43f5e' },
];

const RECRUITING_METRICS = [
  { key: 'calls',       target: 'targetCalls',       label: 'Calls',       defaultTarget: 300, color: '#0ea5e9' },
  { key: 'submissions', target: 'targetSubmissions', label: 'Submittals',  defaultTarget: 3,   color: '#8b5cf6' },
  { key: 'moats',       target: 'targetMoats',       label: 'MOATs',       defaultTarget: 25,  color: '#f59e0b' },
  { key: 'interviews',  target: 'targetInterviews',  label: 'Interviews',  defaultTarget: 2,   color: '#10b981' },
  { key: 'dbAdds',      target: 'targetDbAdds',      label: 'DB Adds',     defaultTarget: 20,  color: '#f43f5e' },
];

export default function Dashboard() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loading, setLoading] = useState(true);

  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-cdccf443`;
  const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${publicAnonKey}` };
  const thisWeek = getThisWeekKey();

  useEffect(() => {
    async function load() {
      try {
        const [empRes, kpiRes] = await Promise.all([
          fetch(`${API_URL}/employees`, { headers }),
          fetch(`${API_URL}/kpis`, { headers }),
        ]);
        if (empRes.ok) setEmployees(await empRes.json());
        if (kpiRes.ok) setKpis(await kpiRes.json());
      } catch (e) {
        // fall back to localStorage
        const saved = localStorage.getItem('footbridge_employees');
        if (saved) setEmployees(JSON.parse(saved));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const salesTeam = employees.filter(e => e.department === 'Sales / Program Management');
  const recruitingTeam = employees.filter(e => e.department === 'Recruiting / Delivery');

  const weekKpi = (empId: string) => kpis.find(k => k.employeeId === empId && k.week === thisWeek);

  // Team tallies — sum this week across each dept
  const sumField = (empIds: string[], field: keyof KPI): number =>
    empIds.reduce((s, id) => s + ((weekKpi(id)?.[field] as number) || 0), 0);

  const salesIds = salesTeam.map(e => e.id);
  const recIds = recruitingTeam.map(e => e.id);
  const allIds = [...salesIds, ...recIds];

  const tally = [
    { label: 'Submittals',           icon: FileText,     value: sumField(recIds, 'submissions'),  color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Meetings',             icon: CalendarCheck, value: sumField(salesIds, 'meetings'),  color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Interviews',           icon: UserCheck,    value: sumField(recIds, 'interviews'),   color: 'text-green-600',  bg: 'bg-green-50'  },
    { label: 'Calls — Recruiting',   icon: Phone,        value: sumField(recIds, 'calls'),        color: 'text-blue-600',   bg: 'bg-blue-50'   },
    { label: 'Calls — Sales',        icon: Phone,        value: sumField(salesIds, 'calls'),      color: 'text-sky-600',    bg: 'bg-sky-50'    },
    { label: 'Business Convos',      icon: MessageSquare, value: sumField(salesIds, 'bcs'),       color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Database Adds',        icon: Database,     value: sumField(allIds, 'dbAdds'),       color: 'text-rose-600',   bg: 'bg-rose-50'   },
    { label: 'MOATs',                icon: TrendingUp,   value: sumField(recIds, 'moats'),        color: 'text-amber-600',  bg: 'bg-amber-50'  },
  ];

  function EmployeeRow({ emp, metrics }: { emp: Employee; metrics: typeof SALES_METRICS }) {
    const kpi = weekKpi(emp.id);
    return (
      <Link to="/employees" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 rounded-xl transition-all group">
        <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-bold text-gray-600">{emp.name.charAt(0)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-gray-800 truncate">{emp.name}</div>
          <div className="flex gap-2 mt-1">
            {metrics.slice(0, 3).map(m => {
              const val = (kpi as any)?.[m.key] || 0;
              const tgt = (kpi as any)?.[m.target] || m.defaultTarget;
              return (
                <div key={m.key} className="flex items-center gap-1">
                  <span className="text-xs text-gray-400">{m.label}</span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: m.color }}>{val}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 space-y-0.5">
            {metrics.slice(0, 2).map(m => {
              const val = (kpi as any)?.[m.key] || 0;
              const tgt = (kpi as any)?.[m.target] || m.defaultTarget;
              return <MiniBar key={m.key} value={val} target={tgt} color={m.color} />;
            })}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <div className="max-w-screen-xl mx-auto px-10 py-10">

      {/* Header */}
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">This week's performance overview</p>
        </div>
        <div className="flex items-center gap-1.5 bg-gray-100 px-3 py-1.5 rounded-full">
          <Clock className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-xs font-semibold text-gray-600">Week of {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Team Tally */}
      <div className="mb-8">
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Team Tally — This Week</div>
        <div className="grid grid-cols-4 gap-3">
          {tally.map(({ label, icon: Icon, value, color, bg }) => (
            <div key={label} className="bg-white rounded-2xl px-5 py-4 border border-gray-200 shadow-sm flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900 tabular-nums">{value}</div>
                <div className="text-xs text-gray-500 leading-tight">{label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Two columns: Sales | Recruiting */}
      <div className="grid grid-cols-2 gap-6">

        {/* Sales / PM */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
              </div>
              <span className="text-sm font-bold text-gray-900">Sales / PM</span>
              <span className="text-xs text-gray-400 font-medium">{salesTeam.length} people</span>
            </div>
            <Link to="/employees" className="text-xs text-gray-400 hover:text-black transition-colors">View all →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {loading ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">Loading...</div>
            ) : salesTeam.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No Sales / PM team members yet.</div>
            ) : (
              salesTeam.map(emp => (
                <EmployeeRow key={emp.id} emp={emp} metrics={SALES_METRICS} />
              ))
            )}
          </div>
          {/* Sales team subtotals */}
          {salesTeam.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex gap-4 flex-wrap">
              {SALES_METRICS.map(m => (
                <div key={m.key} className="flex items-center gap-1">
                  <span className="text-xs text-gray-400">{m.label}</span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: m.color }}>
                    {sumField(salesIds, m.key as keyof KPI)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recruiting / Delivery */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center">
                <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
              </div>
              <span className="text-sm font-bold text-gray-900">Recruiting / Delivery</span>
              <span className="text-xs text-gray-400 font-medium">{recruitingTeam.length} people</span>
            </div>
            <Link to="/employees" className="text-xs text-gray-400 hover:text-black transition-colors">View all →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {loading ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">Loading...</div>
            ) : recruitingTeam.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No Recruiting / Delivery team members yet.</div>
            ) : (
              recruitingTeam.map(emp => (
                <EmployeeRow key={emp.id} emp={emp} metrics={RECRUITING_METRICS} />
              ))
            )}
          </div>
          {recruitingTeam.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex gap-4 flex-wrap">
              {RECRUITING_METRICS.map(m => (
                <div key={m.key} className="flex items-center gap-1">
                  <span className="text-xs text-gray-400">{m.label}</span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: m.color }}>
                    {sumField(recIds, m.key as keyof KPI)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
