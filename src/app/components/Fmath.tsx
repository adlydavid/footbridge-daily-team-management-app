import { useState, useEffect, useMemo } from 'react';
import { TrendingUp, DollarSign, Zap, ChevronDown, ChevronUp, Sparkles, X, Check, Plus, Trash2, ArrowRight } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-cdccf443`;
const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${publicAnonKey}` };

interface KPI {
  id: string;
  employeeId: string;
  week: string;
  submissions?: number;
  meetings?: number;
  interviews?: number;
  calls?: number;
  moats?: number;
  bcs?: number;
  dbAdds?: number;
}

interface Employee {
  id: string;
  name: string;
  department: string;
  role?: string;
}

interface SpreadEntry {
  id: string;
  name: string;
  role: 'RM' | 'PM' | 'Other';
  spread: number;
  headcount: number;
  billRate?: number;
  payRate?: number;
}

function avg(nums: number[]): number {
  if (!nums.length) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function getWeekKey(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const wn = Math.ceil(d.getDate() / 7);
  return `${y}-${m}-W${String(wn).padStart(2, '0')}`;
}

function getLastNWeekKeys(n: number): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i * 7);
    keys.push(getWeekKey(d));
  }
  return [...new Set(keys)];
}

// ── Stat card ──────────────────────────────────────────
function StatCard({ label, value, sub, color, delta }: { label: string; value: string | number; sub?: string; color: string; delta?: number }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">{label}</div>
      <div className="text-3xl font-bold" style={{ color }}>{typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : value}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
      {delta !== undefined && (
        <div className={`text-xs font-semibold mt-1.5 ${delta >= 0 ? 'text-green-600' : 'text-red-500'}`}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)} vs prev period
        </div>
      )}
    </div>
  );
}

// ── Spread AI Entry Modal ──────────────────────────────
function SpreadAIModal({ onClose, onImport }: { onClose: () => void; onImport: (entries: SpreadEntry[]) => void }) {
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<SpreadEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const parse = () => {
    if (!text.trim()) { setError('Paste your spread data first.'); return; }
    setLoading(true);
    setError('');
    // Parse locally — look for lines like "John Smith (RM) - $42/hr spread, 3 heads"
    // or "Name: John | Role: PM | Spread: $38 | HC: 2"
    // or just "John Smith $45 3"
    const lines = text.split('\n').filter(l => l.trim());
    const entries: SpreadEntry[] = [];
    lines.forEach(line => {
      const spreadMatch = line.match(/\$?([\d.]+)\s*(?:\/hr|hr|per hr|spread)?/i);
      const hcMatch = line.match(/(\d+)\s*(?:heads?|hc|headcount|contractors?|people|recs?)/i) || line.match(/(\d+)$/);
      const roleMatch = line.match(/\b(RM|PM|recruiter|account manager|program manager)\b/i);
      const nameMatch = line.match(/^([A-Za-z]+(?: [A-Za-z]+)+)/);
      if (nameMatch && spreadMatch) {
        const role = roleMatch ? (roleMatch[1].toLowerCase().includes('pm') || roleMatch[1].toLowerCase().includes('program') ? 'PM' : 'RM') : 'RM';
        entries.push({
          id: crypto.randomUUID(),
          name: nameMatch[1].trim(),
          role,
          spread: parseFloat(spreadMatch[1]),
          headcount: hcMatch ? parseInt(hcMatch[1]) : 1,
        });
      }
    });
    setLoading(false);
    if (entries.length === 0) {
      setError('Couldn\'t parse any entries. Try format: "Name Role $spread HC" per line.');
    } else {
      setParsed(entries);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="px-7 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            <h2 className="text-lg font-bold">Paste Spread Data</h2>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-7 py-5">
          {!parsed ? (
            <>
              <p className="text-xs text-gray-500 mb-3">One entry per line. Examples:<br />
                <code className="bg-gray-50 px-1 rounded">John Smith RM $42 3 heads</code><br />
                <code className="bg-gray-50 px-1 rounded">Sarah Lee PM $38/hr 2 contractors</code>
              </p>
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Paste your spread data here..."
                className="w-full h-40 px-4 py-3 bg-gray-50 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none font-mono"
              />
              {error && <p className="text-xs text-red-500 mt-2">{error}</p>}
              <button onClick={parse} disabled={loading} className="mt-4 w-full py-2.5 bg-black text-white text-sm font-semibold rounded-xl hover:bg-gray-800 disabled:opacity-50">
                {loading ? 'Parsing…' : 'Parse Data'}
              </button>
            </>
          ) : (
            <>
              <p className="text-xs text-green-600 font-semibold mb-3">✓ Parsed {parsed.length} entries — review and confirm</p>
              <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
                {parsed.map((e, i) => (
                  <div key={e.id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${e.role === 'PM' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>{e.role}</span>
                    <span className="text-sm font-semibold flex-1">{e.name}</span>
                    <input type="number" value={e.spread} onChange={ev => setParsed(parsed.map((x, j) => j === i ? { ...x, spread: parseFloat(ev.target.value) || 0 } : x))} className="w-16 text-xs text-center bg-white rounded-lg px-2 py-1 border border-gray-200" />
                    <span className="text-xs text-gray-400">×</span>
                    <input type="number" value={e.headcount} onChange={ev => setParsed(parsed.map((x, j) => j === i ? { ...x, headcount: parseInt(ev.target.value) || 1 } : x))} className="w-12 text-xs text-center bg-white rounded-lg px-2 py-1 border border-gray-200" />
                    <span className="text-xs text-gray-400">HC</span>
                    <button onClick={() => setParsed(parsed.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => { onImport(parsed); onClose(); }} className="flex-1 py-2.5 bg-black text-white text-sm font-semibold rounded-xl hover:bg-gray-800">
                  <Check className="w-4 h-4 inline mr-1.5" /> Import
                </button>
                <button onClick={() => setParsed(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-200">Re-paste</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────
export default function Fmath() {
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [spreadEntries, setSpreadEntries] = useState<SpreadEntry[]>([]);
  const [showSpreadModal, setShowSpreadModal] = useState(false);
  const [weekRange, setWeekRange] = useState(4);

  // What-if state
  const [whatIfMetric, setWhatIfMetric] = useState<'submissions' | 'interviews' | 'meetings'>('submissions');
  const [whatIfValue, setWhatIfValue] = useState<number>(0);
  const [conversionRate, setConversionRate] = useState(18); // % of submittals that become placements
  const [avgSpreadPerHead, setAvgSpreadPerHead] = useState(40); // $/hr
  const [hoursPerWeek, setHoursPerWeek] = useState(40);
  const [weeksPerYear, setWeeksPerYear] = useState(50);

  useEffect(() => {
    async function load() {
      try {
        const [emps, ks, spreadRes] = await Promise.all([
          fetch(`${API_URL}/employees`, { headers }).then(r => r.ok ? r.json() : []),
          fetch(`${API_URL}/kpis`, { headers }).then(r => r.ok ? r.json() : []),
          fetch(`${API_URL}/fmath-spread`, { headers }).then(r => r.ok ? r.json() : null),
        ]);
        setEmployees(emps);
        setKpis(ks);
        if (Array.isArray(spreadRes) && spreadRes.length > 0) {
          setSpreadEntries(spreadRes);
        } else {
          // fall back to localStorage if Supabase endpoint not yet set up
          try {
            const local = JSON.parse(localStorage.getItem('fmath_spread') || '[]');
            if (local.length > 0) setSpreadEntries(local);
          } catch {}
        }
      } catch {
        try {
          const local = JSON.parse(localStorage.getItem('fmath_spread') || '[]');
          setSpreadEntries(local);
        } catch {}
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const recentWeeks = useMemo(() => getLastNWeekKeys(weekRange), [weekRange]);
  const recentKpis = useMemo(() => kpis.filter(k => recentWeeks.includes(k.week)), [kpis, recentWeeks]);

  // Per-week sums
  const weeklyTotals = useMemo(() => {
    return recentWeeks.map(wk => {
      const wkKpis = kpis.filter(k => k.week === wk);
      return {
        week: wk,
        submissions: wkKpis.reduce((s, k) => s + (k.submissions || 0), 0),
        meetings:    wkKpis.reduce((s, k) => s + (k.meetings || 0), 0),
        interviews:  wkKpis.reduce((s, k) => s + (k.interviews || 0), 0),
        calls:       wkKpis.reduce((s, k) => s + (k.calls || 0), 0),
        moats:       wkKpis.reduce((s, k) => s + (k.moats || 0), 0),
        bcs:         wkKpis.reduce((s, k) => s + (k.bcs || 0), 0),
      };
    });
  }, [kpis, recentWeeks]);

  const avgSubmittals  = avg(weeklyTotals.map(w => w.submissions));
  const avgMeetings    = avg(weeklyTotals.map(w => w.meetings));
  const avgInterviews  = avg(weeklyTotals.map(w => w.interviews));
  const avgCalls       = avg(weeklyTotals.map(w => w.calls));
  const avgMoats       = avg(weeklyTotals.map(w => w.moats));
  const avgBcs         = avg(weeklyTotals.map(w => w.bcs));

  // Previous period delta
  const prevWeeks = useMemo(() => getLastNWeekKeys(weekRange * 2).slice(weekRange), [weekRange]);
  const prevKpis  = kpis.filter(k => prevWeeks.includes(k.week));
  const prevAvgSub = prevKpis.length ? avg(prevWeeks.map(wk => kpis.filter(k => k.week === wk).reduce((s, k) => s + (k.submissions || 0), 0))) : 0;

  // Spread financials
  const totalSpreadPerHr = spreadEntries.reduce((s, e) => s + e.spread * e.headcount, 0);
  const weeklySpread     = totalSpreadPerHr * hoursPerWeek;
  const annualSpread     = weeklySpread * weeksPerYear;
  const totalHeadcount   = spreadEntries.reduce((s, e) => s + e.headcount, 0);

  const saveSpread = async (entries: SpreadEntry[]) => {
    setSpreadEntries(entries);
    // Always mirror to localStorage as fallback
    localStorage.setItem('fmath_spread', JSON.stringify(entries));
    // Sync to Supabase — POST replaces the full spread list
    try {
      await fetch(`${API_URL}/fmath-spread`, {
        method: 'POST',
        headers,
        body: JSON.stringify(entries),
      });
    } catch (err) {
      console.warn('Supabase spread sync failed, saved to localStorage:', err);
    }
  };

  // What-if math
  const currentMetricAvg = whatIfMetric === 'submissions' ? avgSubmittals : whatIfMetric === 'interviews' ? avgInterviews : avgMeetings;
  const targetVal = whatIfValue > 0 ? whatIfValue : currentMetricAvg;
  const deltaMetric = targetVal - currentMetricAvg;

  // Funnel: submittals → placements at conversionRate%
  const currentPlacements   = currentMetricAvg * (conversionRate / 100);
  const targetPlacements    = targetVal * (conversionRate / 100);
  const deltaPlacements     = targetPlacements - currentPlacements;
  const deltaSpreadWeekly   = deltaPlacements * avgSpreadPerHead * hoursPerWeek;
  const deltaSpreadAnnual   = deltaSpreadWeekly * weeksPerYear;
  const deltaSpreadMonthly  = deltaSpreadAnnual / 12;

  // Init what-if to current avg
  useEffect(() => {
    if (whatIfValue === 0 && currentMetricAvg > 0) setWhatIfValue(parseFloat(currentMetricAvg.toFixed(1)));
  }, [currentMetricAvg]);

  const metricLabels = { submissions: 'Submittals/wk', interviews: 'Interviews/wk', meetings: 'Meetings/wk' };

  return (
    <div className="max-w-screen-xl mx-auto px-10 py-10">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Fmath</h1>
        <p className="text-sm text-gray-500 mt-1">Activity metrics, financials, and revenue modeling</p>
      </div>

      {/* Period toggle */}
      <div className="flex items-center gap-2 mb-8">
        <span className="text-xs text-gray-500 font-medium">Avg over</span>
        <div className="flex gap-1 bg-gray-100 p-0.5 rounded-xl">
          {[1, 2, 4, 8, 12].map(n => (
            <button key={n} onClick={() => setWeekRange(n)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${weekRange === n ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-700'}`}>
              {n === 1 ? 'This wk' : `${n}w`}
            </button>
          ))}
        </div>
      </div>

      {/* ── SECTION 1: Activity Metrics ── */}
      <div className="mb-10">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Activity Averages — Per Week</div>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <StatCard label="Submittals / wk" value={avgSubmittals.toFixed(2)} color="#8b5cf6" sub={`avg over last ${weekRange} weeks`} delta={avgSubmittals - prevAvgSub} />
          <StatCard label="Meetings / wk" value={avgMeetings.toFixed(2)} color="#6366f1" sub="Sales team" />
          <StatCard label="Interviews / wk" value={avgInterviews.toFixed(2)} color="#10b981" sub="Recruiting team" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Recruiting Calls / wk" value={avgCalls.toFixed(0)} color="#0ea5e9" />
          <StatCard label="MOATs / wk" value={avgMoats.toFixed(2)} color="#f59e0b" />
          <StatCard label="Business Convos / wk" value={avgBcs.toFixed(2)} color="#10b981" />
        </div>

        {/* Weekly breakdown table */}
        <div className="mt-5 bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-widest">Weekly Breakdown</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-400">Week</th>
                  {['Submittals', 'Meetings', 'Interviews', 'Calls', 'MOATs', 'BCs'].map(h => (
                    <th key={h} className="text-right px-4 py-2.5 text-xs font-semibold text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeklyTotals.map((row, i) => (
                  <tr key={row.week} className={`border-b border-gray-50 ${i === 0 ? 'bg-gray-50' : ''}`}>
                    <td className="px-5 py-2.5 text-xs font-medium text-gray-600">{i === 0 ? 'This week' : row.week}</td>
                    {[row.submissions, row.meetings, row.interviews, row.calls, row.moats, row.bcs].map((v, j) => (
                      <td key={j} className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-gray-800">{v}</td>
                    ))}
                  </tr>
                ))}
                <tr className="bg-gray-50 border-t border-gray-200">
                  <td className="px-5 py-2.5 text-xs font-bold text-gray-500">AVG</td>
                  {[avgSubmittals, avgMeetings, avgInterviews, avgCalls, avgMoats, avgBcs].map((v, j) => (
                    <td key={j} className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-black">{v.toFixed(2)}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: Financials / Spread ── */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Spread Financials</div>
          <button
            onClick={() => setShowSpreadModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-black text-white text-xs font-semibold rounded-xl hover:bg-gray-800"
          >
            <Sparkles className="w-3.5 h-3.5" /> Paste Spread Data
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-5">
          <StatCard label="Total Spread / hr" value={`$${totalSpreadPerHr.toFixed(2)}`} color="#0ea5e9" sub={`across ${totalHeadcount} contractors`} />
          <StatCard label="Spread / week" value={`$${weeklySpread.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} color="#6366f1" sub={`at ${hoursPerWeek}hrs/wk`} />
          <StatCard label="Annualized Spread" value={`$${annualSpread.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} color="#10b981" sub={`at ${weeksPerYear} billable weeks`} />
        </div>

        {/* Spread assumptions */}
        <div className="bg-gray-50 rounded-2xl p-4 flex items-center gap-6 mb-4 flex-wrap">
          <span className="text-xs font-semibold text-gray-500">Assumptions:</span>
          <label className="flex items-center gap-2 text-xs text-gray-600">
            Hours/wk
            <input type="number" value={hoursPerWeek} onChange={e => setHoursPerWeek(parseInt(e.target.value) || 40)} className="w-14 px-2 py-1 bg-white rounded-lg border border-gray-200 text-xs text-center focus:outline-none focus:ring-2 focus:ring-black" />
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-600">
            Billable wks/yr
            <input type="number" value={weeksPerYear} onChange={e => setWeeksPerYear(parseInt(e.target.value) || 50)} className="w-14 px-2 py-1 bg-white rounded-lg border border-gray-200 text-xs text-center focus:outline-none focus:ring-2 focus:ring-black" />
          </label>
        </div>

        {/* Spread table */}
        {spreadEntries.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-widest">RM / PM Spread Breakdown</div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  {['Name', 'Role', 'Spread/hr', 'Headcount', 'Total/hr', 'Weekly', 'Annual'].map(h => (
                    <th key={h} className={`py-2.5 px-4 text-xs font-semibold text-gray-400 ${h === 'Name' ? 'text-left' : 'text-right'}`}>{h}</th>
                  ))}
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {spreadEntries.map(e => {
                  const totalHr = e.spread * e.headcount;
                  const wkly = totalHr * hoursPerWeek;
                  const ann = wkly * weeksPerYear;
                  return (
                    <tr key={e.id} className="border-b border-gray-50 hover:bg-gray-50 group">
                      <td className="px-4 py-2.5 text-xs font-semibold text-gray-800">{e.name}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${e.role === 'PM' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>{e.role}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs tabular-nums">
                        <input type="number" value={e.spread} onChange={ev => saveSpread(spreadEntries.map(x => x.id === e.id ? { ...x, spread: parseFloat(ev.target.value) || 0 } : x))} className="w-16 text-right bg-gray-50 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-black text-xs" />
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs tabular-nums">
                        <input type="number" value={e.headcount} onChange={ev => saveSpread(spreadEntries.map(x => x.id === e.id ? { ...x, headcount: parseInt(ev.target.value) || 0 } : x))} className="w-12 text-right bg-gray-50 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-black text-xs" />
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-gray-700">${totalHr.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-indigo-700">${wkly.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                      <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-green-700">${ann.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                      <td className="px-2">
                        <button onClick={() => saveSpread(spreadEntries.filter(x => x.id !== e.id))} className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-all">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-gray-50 border-t-2 border-gray-200">
                  <td colSpan={4} className="px-4 py-2.5 text-xs font-bold text-gray-500">TOTAL</td>
                  <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums">${totalSpreadPerHr.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-indigo-700">${weeklySpread.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                  <td className="px-4 py-2.5 text-right text-xs font-bold tabular-nums text-green-700">${annualSpread.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                  <td />
                </tr>
              </tbody>
            </table>
            {/* Add row manually */}
            <div className="px-5 py-3 border-t border-gray-100">
              <button
                onClick={() => saveSpread([...spreadEntries, { id: crypto.randomUUID(), name: 'New Entry', role: 'RM', spread: 0, headcount: 1 }])}
                className="text-xs text-gray-400 hover:text-black flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" /> Add row manually
              </button>
            </div>
          </div>
        )}

        {spreadEntries.length === 0 && (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-12 text-center">
            <DollarSign className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm text-gray-400">No spread data yet.</p>
            <button onClick={() => setShowSpreadModal(true)} className="mt-3 text-xs font-semibold text-black hover:underline flex items-center gap-1 mx-auto">
              <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> Paste your spread data
            </button>
          </div>
        )}
      </div>

      {/* ── SECTION 3: What-If Calculator ── */}
      <div className="mb-10">
        <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">What-If Revenue Modeler</div>
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center gap-6 flex-wrap">
              {/* Metric selector */}
              <div>
                <label className="text-xs font-semibold text-gray-500 block mb-1.5">Metric to model</label>
                <div className="flex gap-1 bg-gray-100 p-0.5 rounded-xl">
                  {(['submissions', 'interviews', 'meetings'] as const).map(m => (
                    <button key={m} onClick={() => { setWhatIfMetric(m); setWhatIfValue(0); }} className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${whatIfMetric === m ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
                      {metricLabels[m]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Current → target */}
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <div className="text-xs font-semibold text-gray-400 mb-1">Current avg</div>
                  <div className="text-2xl font-bold text-gray-400 tabular-nums">{currentMetricAvg.toFixed(2)}</div>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-300" />
                <div className="text-center">
                  <div className="text-xs font-semibold text-gray-500 mb-1">Target</div>
                  <input
                    type="number"
                    step="0.1"
                    value={whatIfValue || ''}
                    onChange={e => setWhatIfValue(parseFloat(e.target.value) || 0)}
                    placeholder={currentMetricAvg.toFixed(1)}
                    className="w-24 text-center text-2xl font-bold px-3 py-1 bg-gray-50 rounded-xl border-2 border-black focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              {/* Conversion assumptions */}
              <div className="flex gap-4">
                <label className="text-xs text-gray-500 flex flex-col gap-1">
                  Conversion to placement
                  <div className="flex items-center gap-1">
                    <input type="number" value={conversionRate} onChange={e => setConversionRate(parseFloat(e.target.value) || 0)} className="w-14 text-center px-2 py-1 bg-gray-50 rounded-lg border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-black" />
                    <span className="text-xs text-gray-400">%</span>
                  </div>
                </label>
                <label className="text-xs text-gray-500 flex flex-col gap-1">
                  Avg spread/hr ($)
                  <input type="number" value={avgSpreadPerHead} onChange={e => setAvgSpreadPerHead(parseFloat(e.target.value) || 0)} className="w-16 text-center px-2 py-1 bg-gray-50 rounded-lg border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-black" />
                </label>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="p-6">
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-2xl p-4 text-center">
                <div className="text-xs text-gray-400 mb-1">Δ {metricLabels[whatIfMetric]}</div>
                <div className={`text-2xl font-bold tabular-nums ${deltaMetric >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {deltaMetric >= 0 ? '+' : ''}{deltaMetric.toFixed(2)}
                </div>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4 text-center">
                <div className="text-xs text-gray-400 mb-1">Δ Placements/wk</div>
                <div className={`text-2xl font-bold tabular-nums ${deltaPlacements >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {deltaPlacements >= 0 ? '+' : ''}{deltaPlacements.toFixed(2)}
                </div>
                <div className="text-xs text-gray-400 mt-0.5">at {conversionRate}% conv.</div>
              </div>
              <div className="bg-indigo-50 rounded-2xl p-4 text-center">
                <div className="text-xs text-indigo-500 font-semibold mb-1">Δ Spread/wk</div>
                <div className={`text-2xl font-bold tabular-nums ${deltaSpreadWeekly >= 0 ? 'text-indigo-700' : 'text-red-500'}`}>
                  {deltaSpreadWeekly >= 0 ? '+' : ''}${Math.round(deltaSpreadWeekly).toLocaleString()}
                </div>
              </div>
              <div className="bg-green-50 rounded-2xl p-4 text-center">
                <div className="text-xs text-green-600 font-semibold mb-1">Δ Annual Revenue</div>
                <div className={`text-2xl font-bold tabular-nums ${deltaSpreadAnnual >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {deltaSpreadAnnual >= 0 ? '+' : ''}${Math.round(deltaSpreadAnnual).toLocaleString()}
                </div>
                <div className="text-xs text-green-500 mt-0.5">${Math.round(deltaSpreadMonthly).toLocaleString()}/mo</div>
              </div>
            </div>

            {whatIfValue > 0 && deltaMetric !== 0 && (
              <div className="mt-4 bg-gray-900 text-white rounded-2xl px-5 py-4 text-sm">
                <span className="font-semibold">The math: </span>
                If {metricLabels[whatIfMetric]} goes from <span className="font-bold text-yellow-300">{currentMetricAvg.toFixed(2)}</span> → <span className="font-bold text-yellow-300">{targetVal.toFixed(2)}</span>,
                that's <span className="font-bold text-green-300">{deltaPlacements >= 0 ? '+' : ''}{deltaPlacements.toFixed(2)} placements/wk</span> (at {conversionRate}% conversion),
                generating <span className="font-bold text-green-300">{deltaSpreadWeekly >= 0 ? '+' : ''}${Math.round(deltaSpreadWeekly).toLocaleString()}/wk</span> in spread —
                or <span className="font-bold text-green-300">{deltaSpreadAnnual >= 0 ? '+' : ''}${Math.round(deltaSpreadAnnual).toLocaleString()} annualized</span>.
              </div>
            )}
          </div>
        </div>
      </div>

      {showSpreadModal && (
        <SpreadAIModal
          onClose={() => setShowSpreadModal(false)}
          onImport={entries => saveSpread([...spreadEntries, ...entries])}
        />
      )}
    </div>
  );
}
