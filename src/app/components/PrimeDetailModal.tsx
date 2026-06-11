import { useState, useEffect } from 'react';
import { X, Building2, Phone, Target, FileText, TrendingUp, Star, ChevronRight, Loader2, Trash2, Plus, Check } from 'lucide-react';

interface CallEntry {
  id: string;
  name: string;
  title: string;
  phone: string;
  notes: string;
}

interface PipelineItem {
  id: string;
  timeline: string;
  skillset: string;
  positions: number;
  status: string;
  programName?: string;
  prospectiveDate?: string;
}

interface Prime {
  id: string;
  name: string;
  status: string;
  callList: CallEntry[];
  successNotes: string;
  progressNotes: string;
  primeNotes?: string;
  chasing?: string;
}

interface Props {
  prime: Prime;
  pipelineItems: PipelineItem[];
  onClose: () => void;
  onSave: (field: string, value: string) => void;
}

const COMPANY_BLURBS: Record<string, string> = {
  'lockheed martin': 'Lockheed Martin is an American aerospace, defense, and security company — the world\'s largest defense contractor by revenue.',
  'raytheon': 'Raytheon Technologies is a major U.S. defense and aerospace company known for missiles, radar systems, and cybersecurity solutions.',
  'saic': 'Science Applications International Corporation (SAIC) is a defense and government IT services company supporting national security missions.',
  'leidos': 'Leidos is a defense, intelligence, and healthcare IT company providing solutions to the U.S. government and commercial clients.',
  'booz allen': 'Booz Allen Hamilton is a management and IT consulting firm heavily focused on U.S. defense, intelligence, and federal government work.',
  'caci': 'CACI International provides IT and professional services to defense and federal civilian agencies, specializing in intelligence and cyber.',
  'mantech': 'ManTech International delivers mission-critical technology solutions to U.S. defense, intelligence, and federal civilian agencies.',
  'general dynamics': 'General Dynamics is a defense and aerospace conglomerate with divisions covering IT services, combat systems, and marine systems.',
  'northrop grumman': 'Northrop Grumman is a global security company specializing in aerospace systems, mission systems, and technology services.',
  'bae systems': 'BAE Systems is a British multinational defense, security, and aerospace company with a major U.S. government services presence.',
  'l3harris': 'L3Harris Technologies is a defense electronics and communication systems company serving military and intelligence customers globally.',
  'perspecta': 'Perspecta is a U.S. government services IT company providing enterprise IT, analytics, and cyber solutions to federal agencies.',
};

function getBlurb(name: string): string | null {
  const lower = name.toLowerCase();
  for (const [key, val] of Object.entries(COMPANY_BLURBS)) {
    if (lower.includes(key)) return val;
  }
  return null;
}

const STATUS_COLORS: Record<string, string> = {
  Hot:    'bg-red-100 text-red-700',
  Active: 'bg-green-100 text-green-700',
  Warm:   'bg-yellow-100 text-yellow-700',
  Cold:   'bg-gray-100 text-gray-500',
};

const TIMELINE_COLORS: Record<string, { dot: string; text: string; bg: string }> = {
  '30':  { dot: 'bg-blue-500',   text: 'text-blue-700',   bg: 'bg-blue-50'   },
  '60':  { dot: 'bg-indigo-500', text: 'text-indigo-700', bg: 'bg-indigo-50' },
  '90':  { dot: 'bg-violet-500', text: 'text-violet-700', bg: 'bg-violet-50' },
  '120': { dot: 'bg-rose-500',   text: 'text-rose-700',   bg: 'bg-rose-50'   },
};

type Tab = 'overview' | 'pipeline' | 'chasing' | 'notes' | 'contacts';

export default function PrimeDetailModal({ prime, pipelineItems, onClose, onSave }: Props) {
  const [tab, setTab] = useState<Tab>('overview');
  const [blurb, setBlurb] = useState<string | null>(null);
  const [loadingBlurb, setLoadingBlurb] = useState(true);
  const [notes, setNotes] = useState(prime.primeNotes || '');
  const [chasing, setChasing] = useState(prime.chasing || '');
  const [notesSaved, setNotesSaved] = useState(false);
  const [chasingSaved, setChasingSaved] = useState(false);

  useEffect(() => {
    // Simulate a brief "AI lookup" then show blurb
    setLoadingBlurb(true);
    const t = setTimeout(() => {
      setBlurb(getBlurb(prime.name));
      setLoadingBlurb(false);
    }, 700);
    return () => clearTimeout(t);
  }, [prime.name]);

  const saveNotes = () => {
    onSave('primeNotes', notes);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 1800);
  };

  const saveChasing = () => {
    onSave('chasing', chasing);
    setChasingSaved(true);
    setTimeout(() => setChasingSaved(false), 1800);
  };

  const tabs: { id: Tab; label: string; icon: typeof Building2 }[] = [
    { id: 'overview',  label: 'Overview',  icon: Building2  },
    { id: 'pipeline',  label: 'Pipeline',  icon: TrendingUp },
    { id: 'chasing',   label: 'Chasing',   icon: Target     },
    { id: 'notes',     label: 'Notes',     icon: FileText   },
    { id: 'contacts',  label: 'Contacts',  icon: Phone      },
  ];

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="px-7 pt-7 pb-5 border-b border-gray-100">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-900 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{prime.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${STATUS_COLORS[prime.status] || 'bg-gray-100 text-gray-600'}`}>
                    {prime.status}
                  </span>
                  <span className="text-xs text-gray-400">{(prime.callList || []).length} contacts · {pipelineItems.length} open reqs</span>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* AI Blurb */}
          <div className="bg-gray-50 rounded-2xl px-4 py-3 flex items-start gap-3">
            <Star className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
            {loadingBlurb ? (
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Researching company...
              </div>
            ) : blurb ? (
              <p className="text-xs text-gray-600 leading-relaxed">{blurb}</p>
            ) : (
              <p className="text-xs text-gray-400 italic">No profile found — add notes below to capture what you know about this company.</p>
            )}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-4">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${tab === t.id ? 'bg-black text-white' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                <t.icon className="w-3.5 h-3.5" />
                {t.label}
                {t.id === 'pipeline' && pipelineItems.length > 0 && (
                  <span className="ml-0.5 bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded-full font-bold">{pipelineItems.length}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-7 py-5">

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5">
              {/* Relationship health */}
              <div>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Relationship Health</div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Open Reqs',    value: pipelineItems.length,                             sub: 'in pipeline'   },
                    { label: 'Contacts',     value: (prime.callList || []).length,                    sub: 'in call list'  },
                    { label: 'Status',       value: prime.status,                                     sub: 'relationship'  },
                  ].map(({ label, value, sub }) => (
                    <div key={label} className="bg-gray-50 rounded-2xl p-4 text-center">
                      <div className="text-2xl font-bold text-gray-900">{value}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{label}</div>
                      <div className="text-xs text-gray-400">{sub}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Wins */}
              {prime.successNotes && (
                <div>
                  <div className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-2">Successes &amp; Wins</div>
                  <p className="text-sm text-gray-700 bg-green-50 rounded-2xl px-4 py-3 whitespace-pre-wrap">{prime.successNotes}</p>
                </div>
              )}

              {/* Progress */}
              {prime.progressNotes && (
                <div>
                  <div className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-2">Progress &amp; Next Steps</div>
                  <p className="text-sm text-gray-700 bg-blue-50 rounded-2xl px-4 py-3 whitespace-pre-wrap">{prime.progressNotes}</p>
                </div>
              )}

              {!prime.successNotes && !prime.progressNotes && (
                <p className="text-sm text-gray-400 text-center py-6">No overview notes yet — use the Notes tab to capture wins and progress.</p>
              )}
            </div>
          )}

          {/* PIPELINE */}
          {tab === 'pipeline' && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Open Pipeline with {prime.name}</div>
              {pipelineItems.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No open pipeline reqs linked to this prime yet.</p>
                  <p className="text-xs mt-1 text-gray-300">Add pipeline items under the Pipeline tab and associate them with this program.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {pipelineItems.map(item => {
                    const tc = TIMELINE_COLORS[item.timeline] || TIMELINE_COLORS['120'];
                    const daysOut = item.prospectiveDate
                      ? Math.ceil((new Date(item.prospectiveDate).getTime() - Date.now()) / 86400000)
                      : null;
                    return (
                      <div key={item.id} className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-center gap-3">
                        <div className={`w-1.5 h-8 rounded-full flex-shrink-0 ${tc.dot}`} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-gray-900">{item.skillset}</div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {item.programName && <span className="text-xs text-gray-400">{item.programName}</span>}
                            {item.prospectiveDate && (
                              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${tc.bg} ${tc.text}`}>
                                {new Date(item.prospectiveDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                {daysOut !== null && <span className="ml-1 opacity-70">({daysOut}d)</span>}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-lg">{item.positions} pos.</span>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-lg ${
                            item.status === 'Filled' ? 'bg-green-100 text-green-700' :
                            item.status === 'In Progress' ? 'bg-blue-100 text-blue-700' :
                            item.status === 'On Hold' ? 'bg-gray-100 text-gray-500' :
                            'bg-yellow-100 text-yellow-700'
                          }`}>{item.status}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CHASING */}
          {tab === 'chasing' && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">What Am I Chasing?</div>
              <p className="text-xs text-gray-400 mb-3">Contracts, vehicles, task orders, or opportunities you're actively pursuing with this prime.</p>
              <textarea
                value={chasing}
                onChange={e => setChasing(e.target.value)}
                placeholder={`e.g.\n• IDIQ vehicle renewal — Q3 decision expected\n• Task order #TK-2209 for 4 cleared devs\n• Teaming agreement on upcoming DHS BPA\n• BD meeting with their capture team next month`}
                className="w-full h-52 px-4 py-3 bg-gray-50 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none"
              />
              <button
                onClick={saveChasing}
                className={`mt-3 px-4 py-2 text-sm font-medium rounded-full transition-all flex items-center gap-1.5 ${chasingSaved ? 'bg-green-100 text-green-700' : 'bg-black text-white hover:bg-gray-800'}`}
              >
                {chasingSaved ? <><Check className="w-3.5 h-3.5" /> Saved</> : 'Save'}
              </button>
            </div>
          )}

          {/* NOTES */}
          {tab === 'notes' && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Prime Notes</div>
              <p className="text-xs text-gray-400 mb-3">Intel, relationship context, strategy, key info, past conversations.</p>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder={`e.g.\n• Key contact is Sarah Chen — very responsive\n• They prefer staffing augmentation over managed services\n• Usually hire TS/SCI cleared candidates only\n• Budget cycle kicks off in Oct — push BD hard in Aug/Sep`}
                className="w-full h-52 px-4 py-3 bg-gray-50 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none"
              />
              <button
                onClick={saveNotes}
                className={`mt-3 px-4 py-2 text-sm font-medium rounded-full transition-all flex items-center gap-1.5 ${notesSaved ? 'bg-green-100 text-green-700' : 'bg-black text-white hover:bg-gray-800'}`}
              >
                {notesSaved ? <><Check className="w-3.5 h-3.5" /> Saved</> : 'Save'}
              </button>
            </div>
          )}

          {/* CONTACTS */}
          {tab === 'contacts' && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Call List — {prime.name}</div>
              {(prime.callList || []).length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <Phone className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No contacts yet. Add people from the Primes card view.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {prime.callList.map(contact => (
                    <div key={contact.id} className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-gray-600">{contact.name.charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-gray-900">{contact.name}</div>
                        {contact.title && <div className="text-xs text-gray-500">{contact.title}</div>}
                        {contact.phone && (
                          <a href={`tel:${contact.phone}`} className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" /> {contact.phone}
                          </a>
                        )}
                        {contact.notes && <div className="text-xs text-gray-400 mt-0.5">{contact.notes}</div>}
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-1" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
