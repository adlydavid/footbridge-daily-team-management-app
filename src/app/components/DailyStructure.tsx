import { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Check, LayoutTemplate } from 'lucide-react';

interface Employee {
  id: string;
  name: string;
  department?: string;
  dailyStructure?: string;
}

interface ScheduleBlock {
  id: string;
  time: string;
  title: string;
  category: string;
  notes: string;
}

interface Props {
  employee: Employee;
  apiUrl: string;
  headers: Record<string, string>;
  onSave: () => void;
}

const CATEGORIES = [
  { label: 'Calls',       color: 'bg-blue-100 text-blue-700' },
  { label: 'Meetings',    color: 'bg-purple-100 text-purple-700' },
  { label: 'Deep Work',   color: 'bg-indigo-100 text-indigo-700' },
  { label: 'Prospecting', color: 'bg-green-100 text-green-700' },
  { label: 'Admin',       color: 'bg-yellow-100 text-yellow-700' },
  { label: 'Planning',    color: 'bg-orange-100 text-orange-700' },
  { label: 'Break',       color: 'bg-gray-100 text-gray-500' },
  { label: 'Team Sync',   color: 'bg-pink-100 text-pink-700' },
  { label: 'Training',    color: 'bg-teal-100 text-teal-700' },
  { label: 'Other',       color: 'bg-slate-100 text-slate-600' },
];

const catColor = (cat: string) =>
  CATEGORIES.find(c => c.label === cat)?.color ?? 'bg-gray-100 text-gray-500';

const SALES_TEMPLATE: Omit<ScheduleBlock, 'id'>[] = [
  { time: '07:30', title: 'Prep & planning — review pipeline, set daily targets', category: 'Planning', notes: '' },
  { time: '08:00', title: 'Morning call block — outbound prospecting', category: 'Calls', notes: '' },
  { time: '08:45', title: 'Top12 Stand Up', category: 'Team Sync', notes: '8:45–9:15 AM daily' },
  { time: '09:30', title: 'Email & LinkedIn outreach follow-ups', category: 'Prospecting', notes: '' },
  { time: '10:00', title: 'Client meetings / discovery calls', category: 'Meetings', notes: '' },
  { time: '12:00', title: 'Lunch break', category: 'Break', notes: '' },
  { time: '13:00', title: 'CRM updates & pipeline management', category: 'Admin', notes: '' },
  { time: '14:00', title: 'Afternoon call block — warm leads & follow-ups', category: 'Calls', notes: '' },
  { time: '15:30', title: 'Team sync / check-in', category: 'Team Sync', notes: '' },
  { time: '16:00', title: 'Proposals, prep & deal advancement', category: 'Deep Work', notes: '' },
  { time: '17:00', title: 'EOD wrap-up — notes, plan tomorrow', category: 'Planning', notes: '' },
];

const RECRUITING_TEMPLATE: Omit<ScheduleBlock, 'id'>[] = [
  { time: '07:30', title: 'Prep — review open reqs, candidate pipeline', category: 'Planning', notes: '' },
  { time: '08:00', title: 'Morning sourcing block — LinkedIn, job boards', category: 'Prospecting', notes: '' },
  { time: '08:45', title: 'Top12 Stand Up', category: 'Team Sync', notes: '8:45–9:15 AM daily' },
  { time: '09:00', title: 'Candidate call block — outbound recruiting calls', category: 'Calls', notes: '' },
  { time: '10:30', title: 'Hiring manager check-ins & req updates', category: 'Meetings', notes: '' },
  { time: '12:00', title: 'Lunch break', category: 'Break', notes: '' },
  { time: '13:00', title: 'ATS updates, submissions & scheduling', category: 'Admin', notes: '' },
  { time: '14:00', title: 'Afternoon call block — follow-ups & interviews', category: 'Calls', notes: '' },
  { time: '15:30', title: 'Team sync / pipeline review', category: 'Team Sync', notes: '' },
  { time: '16:00', title: 'Debrief calls, offer prep, candidate notes', category: 'Deep Work', notes: '' },
  { time: '17:00', title: 'EOD wrap-up — update pipeline, plan tomorrow', category: 'Planning', notes: '' },
];

function parseBlocks(raw: string | undefined): ScheduleBlock[] {
  if (!raw) return [];
  try {
    const p = JSON.parse(raw);
    if (Array.isArray(p)) return p;
  } catch {}
  return [];
}

function toMin(t: string) {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function fmt(t: string) {
  const [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ap}`;
}

export default function DailyStructure({ employee, apiUrl, headers, onSave }: Props) {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [saved, setSaved] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setBlocks(parseBlocks(employee.dailyStructure));
  }, [employee.id, employee.dailyStructure]);

  const persist = async (updated: ScheduleBlock[]) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await fetch(`${apiUrl}/employees/${employee.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ dailyStructure: JSON.stringify(updated) }),
        });
        await onSave();
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } catch (err) {
        console.error('Error saving daily structure:', err);
      }
    }, 600);
  };

  const updateBlock = (id: string, field: keyof ScheduleBlock, value: string) => {
    const updated = blocks
      .map(b => b.id === id ? { ...b, [field]: value } : b)
      .sort((a, b) => toMin(a.time) - toMin(b.time));
    setBlocks(updated);
    persist(updated);
  };

  const addBlock = () => {
    const lastTime = blocks.length ? blocks[blocks.length - 1].time : '08:00';
    const [h, m] = lastTime.split(':').map(Number);
    const next = `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const nb: ScheduleBlock = { id: crypto.randomUUID(), time: next, title: '', category: 'Calls', notes: '' };
    const updated = [...blocks, nb].sort((a, b) => toMin(a.time) - toMin(b.time));
    setBlocks(updated);
    persist(updated);
  };

  const deleteBlock = (id: string) => {
    const updated = blocks.filter(b => b.id !== id);
    setBlocks(updated);
    persist(updated);
  };

  const loadTemplate = () => {
    const template = employee.department === 'Recruiting / Delivery' ? RECRUITING_TEMPLATE : SALES_TEMPLATE;
    const hydrated = template.map(t => ({ ...t, id: crypto.randomUUID() }));
    setBlocks(hydrated);
    persist(hydrated);
  };

  const sorted = [...blocks].sort((a, b) => toMin(a.time) - toMin(b.time));

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl font-semibold">Daily Structure</h2>
          <p className="text-sm text-gray-500 mt-0.5">Edit inline — changes save automatically</p>
        </div>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="text-xs text-green-600 font-medium flex items-center gap-1 animate-pulse">
              <Check className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          {blocks.length === 0 && (
            <button
              onClick={loadTemplate}
              className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-full hover:bg-gray-200 transition-colors flex items-center gap-1.5"
            >
              <LayoutTemplate className="w-4 h-4" />
              Load Template
            </button>
          )}
          {blocks.length > 0 && (
            <button
              onClick={loadTemplate}
              className="px-3 py-1.5 text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors flex items-center gap-1"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              Reset to template
            </button>
          )}
          <button
            onClick={addBlock}
            className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors"
          >
            <Plus className="w-4 h-4 inline mr-1.5" />
            Add Block
          </button>
        </div>
      </div>

      {/* Empty state */}
      {sorted.length === 0 && (
        <div className="text-center py-16 border-2 border-dashed border-gray-200 rounded-2xl">
          <LayoutTemplate className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-medium text-gray-500 mb-1">No schedule yet</p>
          <p className="text-xs text-gray-400 mb-5">Start from a template or add blocks manually</p>
          <button
            onClick={loadTemplate}
            className="px-5 py-2.5 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors"
          >
            Load {employee.department === 'Recruiting / Delivery' ? 'Recruiting' : 'Sales'} Template
          </button>
        </div>
      )}

      {/* Schedule rows */}
      {sorted.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
          {/* Column headers */}
          <div className="grid grid-cols-[90px_120px_1fr_140px] gap-0 px-4 py-2 bg-gray-50 border-b border-gray-200">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Time</div>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Category</div>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Activity</div>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Notes</div>
          </div>

          {sorted.map((block, idx) => (
            <div key={block.id}>
              {/* Gap line */}
              {idx > 0 && toMin(block.time) - toMin(sorted[idx - 1].time) > 75 && (
                <div className="flex items-center gap-2 px-4 py-1 bg-gray-50 border-y border-dashed border-gray-200">
                  <div className="flex-1 border-t border-dashed border-gray-200" />
                  <span className="text-xs text-gray-300 whitespace-nowrap">
                    {Math.round(toMin(block.time) - toMin(sorted[idx - 1].time))} min gap
                  </span>
                  <div className="flex-1 border-t border-dashed border-gray-200" />
                </div>
              )}
              <div className="grid grid-cols-[90px_120px_1fr_140px] gap-0 px-4 py-2.5 border-b border-gray-100 hover:bg-gray-50/60 group transition-colors items-start">
                {/* Time */}
                <div className="flex items-center">
                  <input
                    type="time"
                    value={block.time}
                    onChange={e => updateBlock(block.id, 'time', e.target.value)}
                    className="w-24 text-sm font-semibold text-gray-900 bg-transparent border-0 p-0 focus:outline-none focus:ring-0 cursor-pointer hover:text-black [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:w-0"
                    title={fmt(block.time)}
                  />
                </div>

                {/* Category */}
                <div>
                  <select
                    value={block.category}
                    onChange={e => updateBlock(block.id, 'category', e.target.value)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-black ${catColor(block.category)}`}
                  >
                    {CATEGORIES.map(c => <option key={c.label}>{c.label}</option>)}
                  </select>
                </div>

                {/* Title */}
                <div className="pr-3">
                  <input
                    type="text"
                    value={block.title}
                    onChange={e => updateBlock(block.id, 'title', e.target.value)}
                    placeholder="What happens during this block?"
                    className="w-full text-sm text-gray-900 bg-transparent border-0 p-0 focus:outline-none placeholder:text-gray-300"
                  />
                </div>

                {/* Notes + delete */}
                <div className="flex items-start gap-1.5">
                  <input
                    type="text"
                    value={block.notes}
                    onChange={e => updateBlock(block.id, 'notes', e.target.value)}
                    placeholder="Notes..."
                    className="flex-1 text-xs text-gray-500 bg-transparent border-0 p-0 focus:outline-none placeholder:text-gray-300 min-w-0"
                  />
                  <button
                    onClick={() => deleteBlock(block.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-all flex-shrink-0 mt-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Add row at bottom */}
          <button
            onClick={addBlock}
            className="w-full py-3 text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add row
          </button>
        </div>
      )}

      {sorted.length > 0 && (
        <div className="mt-3 flex items-center justify-between text-xs text-gray-400 px-1">
          <span>{sorted.length} block{sorted.length !== 1 ? 's' : ''}</span>
          <span>{fmt(sorted[0].time)} – {fmt(sorted[sorted.length - 1].time)}</span>
        </div>
      )}
    </div>
  );
}
