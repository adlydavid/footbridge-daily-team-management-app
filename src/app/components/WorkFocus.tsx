import { useState, useEffect } from 'react';
import { Plus, Trash2, X, ChevronDown, ChevronUp, Phone, Building2, Users, TrendingUp, Edit3, Check, AlertCircle } from 'lucide-react';
import PrimeDetailModal from './PrimeDetailModal';

interface WorkFocusProps {
  employeeId: string;
  apiUrl: string;
  headers: Record<string, string>;
}

interface Prime {
  id: string;
  employeeId: string;
  name: string;
  status: string;
  callList: CallEntry[];
  successNotes: string;
  progressNotes: string;
  primeNotes?: string;
  chasing?: string;
}

interface CallEntry {
  id: string;
  name: string;
  title: string;
  phone: string;
  notes: string;
}

interface ChasingProgram {
  id: string;
  employeeId: string;
  prime: string;
  program: string;
  programManager: string;
  agency: string;
  skills: string;
  numContractors: number;
  notes: string;
}

interface PipelineItem {
  id: string;
  timeline: '30' | '60' | '90' | '120';
  skillset: string;
  positions: number;
  manager: string;
  clearance: string;
  location: string;
  status: 'Open' | 'In Progress' | 'Filled' | 'On Hold';
  notes: string;
  prospectiveDate?: string;
  programName?: string;
}

interface ActiveProgram {
  id: string;
  employeeId: string;
  programName: string;
  prime: string;
  pmLead: string;
  deputies: string;
  agency: string;
  contractType: string;
  clearanceRequired: string;
  location: string;
  skills: string;
  status: string;
  forecast30: number;
  forecast60: number;
  forecast90: number;
  pipelineItems: PipelineItem[];
  contractors: ActiveContractor[];
  notes: string;
}

interface ActiveContractor {
  id: string;
  name: string;
  title: string;
  startDate: string;
  clearance: string;
  status: string;
}

type Mode = 'primes' | 'programs' | 'pipeline';

export default function WorkFocus({ employeeId, apiUrl, headers }: WorkFocusProps) {
  const [mode, setMode] = useState<Mode>('primes');
  const [primes, setPrimes] = useState<Prime[]>([]);
  const [chasingPrograms, setChasingPrograms] = useState<ChasingProgram[]>([]);
  const [activePrograms, setActivePrograms] = useState<ActiveProgram[]>([]);
  const [loading, setLoading] = useState(true);

  // Prime detail modal
  const [primeDetailId, setPrimeDetailId] = useState<string | null>(null);

  // Prime state
  const [showAddPrime, setShowAddPrime] = useState(false);
  const [newPrime, setNewPrime] = useState<Partial<Prime>>({ status: 'Active', callList: [], successNotes: '', progressNotes: '' });
  const [expandedPrime, setExpandedPrime] = useState<string | null>(null);
  const [editingPrime, setEditingPrime] = useState<string | null>(null);
  const [editPrimeData, setEditPrimeData] = useState<Partial<Prime>>({});

  // Add call entry to prime form
  const [addCallEntry, setAddCallEntry] = useState<Partial<CallEntry>>({});
  const [addCallToPrime, setAddCallToPrime] = useState<string | null>(null);

  // Chasing Programs state
  const [showAddChasing, setShowAddChasing] = useState(false);
  const [newChasing, setNewChasing] = useState<Partial<ChasingProgram>>({ numContractors: 0 });
  const [editingChasing, setEditingChasing] = useState<string | null>(null);
  const [editChasingData, setEditChasingData] = useState<Partial<ChasingProgram>>({});

  // Active Programs state
  const [showAddActive, setShowAddActive] = useState(false);
  const [newActive, setNewActive] = useState<Partial<ActiveProgram>>({ status: 'Active', forecast30: 0, forecast60: 0, forecast90: 0, contractors: [], notes: '' });
  const [selectedActiveProgram, setSelectedActiveProgram] = useState<ActiveProgram | null>(null);
  const [activeProgramTab, setActiveProgramTab] = useState<'overview' | 'forecast' | 'contractors' | 'notes'>('overview');
  const [newContractor, setNewContractor] = useState<Partial<ActiveContractor>>({ status: 'Active', clearance: 'None' });
  const [showAddContractor, setShowAddContractor] = useState(false);
  const [showAddPipelineItem, setShowAddPipelineItem] = useState(false);
  const [newPipelineItem, setNewPipelineItem] = useState<Partial<PipelineItem>>({ timeline: '30', positions: 1, status: 'Open', clearance: 'None' });
  const [pipelineFilter, setPipelineFilter] = useState<'all' | '30' | '60' | '90' | '120'>('all');
  const [topPipelineFilter, setTopPipelineFilter] = useState<'all' | '30' | '60' | '90' | '120'>('all');
  const [showAddTopPipelineItem, setShowAddTopPipelineItem] = useState(false);
  const [addTopPipelineProgramId, setAddTopPipelineProgramId] = useState<string>('');
  const [addTopPipelineProgramName, setAddTopPipelineProgramName] = useState<string>('');
  const [standalonePipelineItems, setStandalonePipelineItems] = useState<(PipelineItem & { programName: string })[]>(() => {
    try { return JSON.parse(localStorage.getItem(`pipeline_standalone_${employeeId}`) || '[]'); } catch { return []; }
  });
  const [newTopPipelineItem, setNewTopPipelineItem] = useState<Partial<PipelineItem & { prospectiveDate: string }>>({ positions: 1, status: 'Open', clearance: 'None', prospectiveDate: '' });

  useEffect(() => {
    fetchAll();
  }, [employeeId]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [primesRes, chasingRes, activeRes] = await Promise.all([
        fetch(`${apiUrl}/primes`, { headers }),
        fetch(`${apiUrl}/chasing-programs`, { headers }),
        fetch(`${apiUrl}/active-programs`, { headers }),
      ]);
      if (primesRes.ok) {
        const all = await primesRes.json();
        setPrimes(all.filter((p: Prime) => p.employeeId === employeeId));
      }
      if (chasingRes.ok) {
        const all = await chasingRes.json();
        setChasingPrograms(all.filter((p: ChasingProgram) => p.employeeId === employeeId));
      }
      if (activeRes.ok) {
        const all = await activeRes.json();
        const filtered = all.filter((p: ActiveProgram) => p.employeeId === employeeId);
        setActivePrograms(filtered);
        if (selectedActiveProgram) {
          const updated = filtered.find((p: ActiveProgram) => p.id === selectedActiveProgram.id);
          if (updated) setSelectedActiveProgram(updated);
        }
      }
    } catch (err) {
      console.error('Error fetching work focus data:', err);
    } finally {
      setLoading(false);
    }
  };

  // ── PRIME CRUD ──────────────────────────────────────────────────────────────
  const handleAddPrime = async () => {
    if (!newPrime.name) return;
    const res = await fetch(`${apiUrl}/primes`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...newPrime, employeeId, callList: newPrime.callList || [] }),
    });
    if (res.ok) {
      await fetchAll();
      setShowAddPrime(false);
      setNewPrime({ status: 'Active', callList: [], successNotes: '', progressNotes: '' });
    }
  };

  const handleSavePrimeField = async (primeId: string, field: string, value: string) => {
    await fetch(`${apiUrl}/primes/${primeId}`, { method: 'PUT', headers, body: JSON.stringify({ [field]: value }) });
    await fetchAll();
  };

  const handleDeletePrime = async (id: string) => {
    await fetch(`${apiUrl}/primes/${id}`, { method: 'DELETE', headers });
    await fetchAll();
  };

  const handleSavePrimeEdit = async (id: string) => {
    await fetch(`${apiUrl}/primes/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(editPrimeData),
    });
    await fetchAll();
    setEditingPrime(null);
  };

  const handleAddCallToPrime = async (primeId: string) => {
    if (!addCallEntry.name) return;
    const prime = primes.find(p => p.id === primeId);
    if (!prime) return;
    const callList = [...(prime.callList || []), { ...addCallEntry, id: crypto.randomUUID() }];
    await fetch(`${apiUrl}/primes/${primeId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ callList }),
    });
    await fetchAll();
    setAddCallEntry({});
    setAddCallToPrime(null);
  };

  const handleDeleteCallEntry = async (primeId: string, callId: string) => {
    const prime = primes.find(p => p.id === primeId);
    if (!prime) return;
    const callList = (prime.callList || []).filter(c => c.id !== callId);
    await fetch(`${apiUrl}/primes/${primeId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ callList }),
    });
    await fetchAll();
  };

  // ── CHASING PROGRAMS CRUD ───────────────────────────────────────────────────
  const handleAddChasing = async () => {
    if (!newChasing.program) return;
    const res = await fetch(`${apiUrl}/chasing-programs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...newChasing, employeeId }),
    });
    if (res.ok) {
      await fetchAll();
      setShowAddChasing(false);
      setNewChasing({ numContractors: 0 });
    }
  };

  const handleDeleteChasing = async (id: string) => {
    await fetch(`${apiUrl}/chasing-programs/${id}`, { method: 'DELETE', headers });
    await fetchAll();
  };

  const handleSaveChasingEdit = async (id: string) => {
    await fetch(`${apiUrl}/chasing-programs/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(editChasingData),
    });
    await fetchAll();
    setEditingChasing(null);
  };

  // ── ACTIVE PROGRAMS CRUD ────────────────────────────────────────────────────
  const handleAddActiveProgram = async () => {
    if (!newActive.programName) return;
    const res = await fetch(`${apiUrl}/active-programs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...newActive, employeeId, contractors: newActive.contractors || [] }),
    });
    if (res.ok) {
      await fetchAll();
      setShowAddActive(false);
      setNewActive({ status: 'Active', forecast30: 0, forecast60: 0, forecast90: 0, contractors: [], notes: '' });
    }
  };

  const handleDeleteActiveProgram = async (id: string) => {
    await fetch(`${apiUrl}/active-programs/${id}`, { method: 'DELETE', headers });
    if (selectedActiveProgram?.id === id) setSelectedActiveProgram(null);
    await fetchAll();
  };

  const handleAddContractor = async () => {
    if (!selectedActiveProgram || !newContractor.name) return;
    const contractors = [...(selectedActiveProgram.contractors || []), { ...newContractor, id: crypto.randomUUID() }];
    await fetch(`${apiUrl}/active-programs/${selectedActiveProgram.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ contractors }),
    });
    await fetchAll();
    setNewContractor({ status: 'Active', clearance: 'None' });
    setShowAddContractor(false);
  };

  const handleDeleteContractor = async (contractorId: string) => {
    if (!selectedActiveProgram) return;
    const contractors = (selectedActiveProgram.contractors || []).filter(c => c.id !== contractorId);
    await fetch(`${apiUrl}/active-programs/${selectedActiveProgram.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ contractors }),
    });
    await fetchAll();
  };

  const handleAddPipelineItem = async () => {
    if (!selectedActiveProgram || !newPipelineItem.skillset) return;
    const pipelineItems = [...(selectedActiveProgram.pipelineItems || []), { ...newPipelineItem, id: crypto.randomUUID() }];
    await fetch(`${apiUrl}/active-programs/${selectedActiveProgram.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ pipelineItems }),
    });
    await fetchAll();
    setNewPipelineItem({ timeline: '30', positions: 1, status: 'Open', clearance: 'None' });
    setShowAddPipelineItem(false);
  };

  const handleDeletePipelineItem = async (itemId: string) => {
    if (!selectedActiveProgram) return;
    const pipelineItems = (selectedActiveProgram.pipelineItems || []).filter(p => p.id !== itemId);
    await fetch(`${apiUrl}/active-programs/${selectedActiveProgram.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ pipelineItems }),
    });
    await fetchAll();
  };

  const handleUpdatePipelineStatus = async (itemId: string, status: PipelineItem['status']) => {
    if (!selectedActiveProgram) return;
    const pipelineItems = (selectedActiveProgram.pipelineItems || []).map(p =>
      p.id === itemId ? { ...p, status } : p
    );
    await fetch(`${apiUrl}/active-programs/${selectedActiveProgram.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ pipelineItems }),
    });
    await fetchAll();
  };

  const updateActiveProgramField = async (field: string, value: any) => {
    if (!selectedActiveProgram) return;
    await fetch(`${apiUrl}/active-programs/${selectedActiveProgram.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ [field]: value }),
    });
    await fetchAll();
  };

  const pipelineSummary = (prog: ActiveProgram) => {
    const items = prog.pipelineItems || [];
    const open = items.filter(p => p.status !== 'Filled').reduce((s, p) => s + (p.positions || 0), 0);
    const total = items.reduce((s, p) => s + (p.positions || 0), 0);
    return { open, total };
  };

  const statusColor = (status: string) => {
    if (status === 'Active' || status === 'Hot') return 'bg-green-100 text-green-700';
    if (status === 'Warm') return 'bg-yellow-100 text-yellow-700';
    if (status === 'Cold' || status === 'Inactive') return 'bg-blue-100 text-blue-700';
    if (status === 'Lost') return 'bg-red-100 text-red-700';
    return 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return <div className="py-12 text-center text-gray-400 text-sm">Loading...</div>;
  }

  return (
    <div className="max-w-5xl">
      {/* Mode Selector */}
      <div className="flex gap-3 mb-8">
        <button
          onClick={() => setMode('primes')}
          className={`flex-1 py-5 rounded-2xl font-semibold text-base transition-all border-2 flex flex-col items-center gap-1.5 ${
            mode === 'primes'
              ? 'bg-black text-white border-black'
              : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
          }`}
        >
          <Building2 className="w-6 h-6" />
          Primes
          <span className={`text-xs font-normal ${mode === 'primes' ? 'text-gray-300' : 'text-gray-400'}`}>
            Key client relationships
          </span>
        </button>
        <button
          onClick={() => setMode('programs')}
          className={`flex-1 py-5 rounded-2xl font-semibold text-base transition-all border-2 flex flex-col items-center gap-1.5 ${
            mode === 'programs'
              ? 'bg-black text-white border-black'
              : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
          }`}
        >
          <TrendingUp className="w-6 h-6" />
          Programs
          <span className={`text-xs font-normal ${mode === 'programs' ? 'text-gray-300' : 'text-gray-400'}`}>
            Chasing &amp; active programs
          </span>
        </button>
        <button
          onClick={() => setMode('pipeline')}
          className={`flex-1 py-5 rounded-2xl font-semibold text-base transition-all border-2 flex flex-col items-center gap-1.5 ${
            mode === 'pipeline'
              ? 'bg-black text-white border-black'
              : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
          }`}
        >
          <AlertCircle className="w-6 h-6" />
          Pipeline
          <span className={`text-xs font-normal ${mode === 'pipeline' ? 'text-gray-300' : 'text-gray-400'}`}>
            Forecast &amp; open positions
          </span>
        </button>
      </div>

      {/* ──────── PRIMES MODE ──────── */}
      {mode === 'primes' && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-xl font-semibold">Primes</h2>
              <p className="text-sm text-gray-500 mt-0.5">Maintain 3–5 key prime relationships with active call lists</p>
            </div>
            <button
              onClick={() => setShowAddPrime(true)}
              className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors"
            >
              <Plus className="w-4 h-4 inline mr-1.5" />
              Add Prime
            </button>
          </div>

          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold mb-6 ${
            primes.length >= 3 && primes.length <= 5
              ? 'bg-green-100 text-green-700'
              : primes.length < 3
              ? 'bg-yellow-100 text-yellow-700'
              : 'bg-orange-100 text-orange-700'
          }`}>
            <AlertCircle className="w-3.5 h-3.5" />
            {primes.length} / 5 Primes — {primes.length < 3 ? 'Add more to reach minimum of 3' : primes.length > 5 ? 'Consider trimming to 5' : 'Great coverage!'}
          </div>

          <div className="space-y-4">
            {primes.map(prime => (
              <div key={prime.id} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-gray-600" />
                    </div>
                    <div>
                      <button
                        onClick={() => setPrimeDetailId(prime.id)}
                        className="font-semibold text-gray-900 text-base hover:underline hover:text-black text-left"
                      >
                        {prime.name}
                      </button>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${statusColor(prime.status)}`}>
                          {prime.status}
                        </span>
                        <span className="text-xs text-gray-400">{(prime.callList || []).length} contacts in call list</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingPrime(prime.id);
                        setEditPrimeData({ name: prime.name, status: prime.status, successNotes: prime.successNotes, progressNotes: prime.progressNotes });
                        setExpandedPrime(prime.id);
                      }}
                      className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeletePrime(prime.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setExpandedPrime(expandedPrime === prime.id ? null : prime.id)}
                      className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
                    >
                      {expandedPrime === prime.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {expandedPrime === prime.id && (
                  <div className="border-t border-gray-100 px-6 pb-6">
                    {editingPrime === prime.id ? (
                      <div className="pt-5 space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Prime Name</label>
                            <input
                              value={editPrimeData.name || ''}
                              onChange={e => setEditPrimeData({ ...editPrimeData, name: e.target.value })}
                              className="w-full px-3 py-2 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Status</label>
                            <select
                              value={editPrimeData.status || 'Active'}
                              onChange={e => setEditPrimeData({ ...editPrimeData, status: e.target.value })}
                              className="w-full px-3 py-2 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            >
                              <option>Hot</option>
                              <option>Active</option>
                              <option>Warm</option>
                              <option>Cold</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Success &amp; Wins</label>
                          <textarea
                            value={editPrimeData.successNotes || ''}
                            onChange={e => setEditPrimeData({ ...editPrimeData, successNotes: e.target.value })}
                            placeholder="What successes have you had with this prime?"
                            className="w-full px-3 py-2 bg-gray-50 rounded-xl text-sm resize-none h-24 focus:outline-none focus:ring-2 focus:ring-black"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Progress &amp; Next Steps</label>
                          <textarea
                            value={editPrimeData.progressNotes || ''}
                            onChange={e => setEditPrimeData({ ...editPrimeData, progressNotes: e.target.value })}
                            placeholder="Where are you in the relationship? What's the plan?"
                            className="w-full px-3 py-2 bg-gray-50 rounded-xl text-sm resize-none h-24 focus:outline-none focus:ring-2 focus:ring-black"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handleSavePrimeEdit(prime.id)} className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800">
                            <Check className="w-4 h-4 inline mr-1.5" />Save
                          </button>
                          <button onClick={() => setEditingPrime(null)} className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-full hover:bg-gray-200">
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-5 grid grid-cols-2 gap-6">
                        <div className="space-y-4">
                          {prime.successNotes && (
                            <div>
                              <div className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-1">Successes &amp; Wins</div>
                              <p className="text-sm text-gray-700 whitespace-pre-wrap">{prime.successNotes}</p>
                            </div>
                          )}
                          {prime.progressNotes && (
                            <div>
                              <div className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-1">Progress &amp; Next Steps</div>
                              <p className="text-sm text-gray-700 whitespace-pre-wrap">{prime.progressNotes}</p>
                            </div>
                          )}
                          {!prime.successNotes && !prime.progressNotes && (
                            <p className="text-sm text-gray-400">Click edit to add notes on success and progress.</p>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5" /> Call List
                            </div>
                            <button
                              onClick={() => setAddCallToPrime(prime.id)}
                              className="text-xs text-black font-medium hover:underline"
                            >
                              + Add Contact
                            </button>
                          </div>
                          {addCallToPrime === prime.id && (
                            <div className="bg-gray-50 rounded-xl p-3 mb-3 space-y-2" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'SELECT') { e.preventDefault(); handleAddCallToPrime(prime.id); } }}>
                              <input
                                placeholder="Contact Name *"
                                value={addCallEntry.name || ''}
                                onChange={e => setAddCallEntry({ ...addCallEntry, name: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                              <input
                                placeholder="Title"
                                value={addCallEntry.title || ''}
                                onChange={e => setAddCallEntry({ ...addCallEntry, title: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                              <input
                                placeholder="Phone"
                                value={addCallEntry.phone || ''}
                                onChange={e => setAddCallEntry({ ...addCallEntry, phone: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                              <input
                                placeholder="Notes"
                                value={addCallEntry.notes || ''}
                                onChange={e => setAddCallEntry({ ...addCallEntry, notes: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                              <div className="flex gap-2">
                                <button onClick={() => handleAddCallToPrime(prime.id)} className="flex-1 py-1.5 bg-black text-white text-xs font-medium rounded-lg">Add</button>
                                <button onClick={() => { setAddCallToPrime(null); setAddCallEntry({}); }} className="flex-1 py-1.5 bg-gray-200 text-gray-700 text-xs font-medium rounded-lg">Cancel</button>
                              </div>
                            </div>
                          )}
                          <div className="space-y-2">
                            {(prime.callList || []).length === 0 && (
                              <p className="text-sm text-gray-400">No contacts yet. Add people to call at this prime.</p>
                            )}
                            {(prime.callList || []).map(contact => (
                              <div key={contact.id} className="bg-gray-50 rounded-xl px-3 py-2.5 flex items-start justify-between group">
                                <div>
                                  <div className="font-medium text-sm text-gray-900">{contact.name}</div>
                                  {contact.title && <div className="text-xs text-gray-500">{contact.title}</div>}
                                  {contact.phone && (
                                    <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                      <Phone className="w-3 h-3" /> {contact.phone}
                                    </div>
                                  )}
                                  {contact.notes && <div className="text-xs text-gray-400 mt-0.5">{contact.notes}</div>}
                                </div>
                                <button
                                  onClick={() => handleDeleteCallEntry(prime.id, contact.id)}
                                  className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-all"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {primes.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Building2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No primes yet. Add 3–5 key prime relationships to get started.</p>
              </div>
            )}
          </div>

          {/* Add Prime Modal */}
          {showAddPrime && (
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'SELECT') { e.preventDefault(); handleAddPrime(); } }}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-semibold">Add Prime</h2>
                  <button onClick={() => setShowAddPrime(false)} className="text-gray-400 hover:text-gray-600">
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Prime / Company Name *</label>
                    <input
                      placeholder="e.g., Lockheed Martin, Raytheon, SAIC"
                      value={newPrime.name || ''}
                      onChange={e => setNewPrime({ ...newPrime, name: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"

                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Status</label>
                    <select
                      value={newPrime.status || 'Active'}
                      onChange={e => setNewPrime({ ...newPrime, status: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option>Hot</option>
                      <option>Active</option>
                      <option>Warm</option>
                      <option>Cold</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button onClick={handleAddPrime} className="flex-1 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800">Add Prime</button>
                  <button onClick={() => setShowAddPrime(false)} className="flex-1 py-3 bg-gray-100 text-gray-900 font-medium rounded-full hover:bg-gray-200">Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* Prime Detail Modal */}
          {primeDetailId && (() => {
            const detailPrime = primes.find(p => p.id === primeDetailId);
            if (!detailPrime) return null;
            // Gather pipeline items that mention this prime's name
            const primePipelineItems = activePrograms
              .filter(prog => prog.programName?.toLowerCase().includes(detailPrime.name.toLowerCase()) || detailPrime.name.toLowerCase().includes(prog.programName?.toLowerCase() || ''))
              .flatMap(prog => (prog.pipelineItems || []).map(item => ({
                ...item,
                programName: item.programName || prog.programName,
              })));
            return (
              <PrimeDetailModal
                prime={detailPrime}
                pipelineItems={primePipelineItems}
                onClose={() => setPrimeDetailId(null)}
                onSave={(field, value) => handleSavePrimeField(primeDetailId, field, value)}
              />
            );
          })()}
        </div>
      )}

      {/* ──────── PROGRAMS MODE ──────── */}
      {mode === 'programs' && (
        <div className="space-y-10">
          {/* ── CHASING PROGRAMS ── */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold">Chasing Programs</h2>
                <p className="text-sm text-gray-500 mt-0.5">Programs in pursuit — track key details for each opportunity</p>
              </div>
              <button
                onClick={() => setShowAddChasing(true)}
                className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                <Plus className="w-4 h-4 inline mr-1.5" />
                Add Program
              </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Prime</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Program</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Program Manager</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Agency</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">Skills</th>
                    <th className="text-center px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide"># Contractors</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {chasingPrograms.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-gray-400 text-sm">
                        No programs being chased yet. Click "Add Program" to track an opportunity.
                      </td>
                    </tr>
                  )}
                  {chasingPrograms.map(prog => (
                    <tr key={prog.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors group">
                      {editingChasing === prog.id ? (
                        <>
                          <td className="px-3 py-2"><input value={editChasingData.prime || ''} onChange={e => setEditChasingData({ ...editChasingData, prime: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black" /></td>
                          <td className="px-3 py-2"><input value={editChasingData.program || ''} onChange={e => setEditChasingData({ ...editChasingData, program: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black" /></td>
                          <td className="px-3 py-2"><input value={editChasingData.programManager || ''} onChange={e => setEditChasingData({ ...editChasingData, programManager: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black" /></td>
                          <td className="px-3 py-2"><input value={editChasingData.agency || ''} onChange={e => setEditChasingData({ ...editChasingData, agency: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black" /></td>
                          <td className="px-3 py-2"><input value={editChasingData.skills || ''} onChange={e => setEditChasingData({ ...editChasingData, skills: e.target.value })} className="w-full px-2 py-1.5 bg-gray-50 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black" /></td>
                          <td className="px-3 py-2"><input type="number" value={editChasingData.numContractors || 0} onChange={e => setEditChasingData({ ...editChasingData, numContractors: parseInt(e.target.value) || 0 })} className="w-full px-2 py-1.5 bg-gray-50 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-black" /></td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1.5 justify-end">
                              <button onClick={() => handleSaveChasingEdit(prog.id)} className="p-1.5 bg-black text-white rounded-lg"><Check className="w-3.5 h-3.5" /></button>
                              <button onClick={() => setEditingChasing(null)} className="p-1.5 bg-gray-200 text-gray-600 rounded-lg"><X className="w-3.5 h-3.5" /></button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3 font-medium text-gray-900">{prog.prime || '—'}</td>
                          <td className="px-4 py-3 text-gray-700">{prog.program}</td>
                          <td className="px-4 py-3 text-gray-600">{prog.programManager || '—'}</td>
                          <td className="px-4 py-3 text-gray-600">{prog.agency || '—'}</td>
                          <td className="px-4 py-3 text-gray-500 max-w-[160px] truncate">{prog.skills || '—'}</td>
                          <td className="px-4 py-3 text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full text-sm font-semibold text-gray-700">{prog.numContractors || 0}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1.5 justify-end opacity-0 group-hover:opacity-100 transition-all">
                              <button onClick={() => { setEditingChasing(prog.id); setEditChasingData({ prime: prog.prime, program: prog.program, programManager: prog.programManager, agency: prog.agency, skills: prog.skills, numContractors: prog.numContractors }); }} className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg"><Edit3 className="w-3.5 h-3.5" /></button>
                              <button onClick={() => handleDeleteChasing(prog.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── ACTIVE PROGRAMS ── */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold">Active Programs</h2>
                <p className="text-sm text-gray-500 mt-0.5">Programs you're actively staffing — click a card to dive in</p>
              </div>
              <button
                onClick={() => setShowAddActive(true)}
                className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                <Plus className="w-4 h-4 inline mr-1.5" />
                Add Program
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {activePrograms.map(prog => (
                <button
                  key={prog.id}
                  onClick={() => { setSelectedActiveProgram(prog); setActiveProgramTab('overview'); }}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 text-left hover:shadow-md hover:border-gray-300 transition-all group"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center flex-shrink-0">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${statusColor(prog.status)}`}>
                      {prog.status}
                    </span>
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-0.5">{prog.programName}</h3>
                  <p className="text-sm text-gray-500">{prog.prime || 'No prime set'}</p>
                  <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-2 text-center">
                    {(['30', '60', '90'] as const).map(w => {
                      const cnt = (prog.pipelineItems || []).filter(p => p.timeline === w).reduce((s, p) => s + (p.positions || 0), 0);
                      return (
                        <div key={w}>
                          <div className="text-base font-bold text-gray-900">{cnt}</div>
                          <div className="text-xs text-gray-400">{w}-day</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {(prog.contractors || []).length} contractor{(prog.contractors || []).length !== 1 ? 's' : ''}
                    </span>
                    {(() => { const { open } = pipelineSummary(prog); return open > 0 ? <span className="text-yellow-600 font-semibold">{open} open req{open !== 1 ? 's' : ''}</span> : null; })()}
                  </div>
                </button>
              ))}
              {activePrograms.length === 0 && (
                <div className="col-span-3 text-center py-12 text-gray-400">
                  <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No active programs yet. Add your first program to track staffing.</p>
                </div>
              )}
            </div>
          </div>

          {/* ── ADD CHASING PROGRAM MODAL ── */}
          {showAddChasing && (
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'SELECT') { e.preventDefault(); handleAddChasing(); } }}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-semibold">Add Chasing Program</h2>
                  <button onClick={() => setShowAddChasing(false)}><X className="w-6 h-6 text-gray-400" /></button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Prime', key: 'prime', placeholder: 'e.g., Lockheed Martin' },
                    { label: 'Program Name *', key: 'program', placeholder: 'e.g., F-35 Sustainment' },
                    { label: 'Program Manager', key: 'programManager', placeholder: 'Contact name' },
                    { label: 'Agency', key: 'agency', placeholder: 'e.g., USAF, Navy' },
                    { label: 'Skills Required', key: 'skills', placeholder: 'e.g., TS/SCI, Java, Cloud' },
                  ].map(field => (
                    <div key={field.key} className={field.key === 'skills' ? 'col-span-2' : ''}>
                      <label className="text-sm font-medium mb-1.5 block">{field.label}</label>
                      <input
                        placeholder={field.placeholder}
                        value={(newChasing as any)[field.key] || ''}
                        onChange={e => setNewChasing({ ...newChasing, [field.key]: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="text-sm font-medium mb-1.5 block"># of Contractors Needed</label>
                    <input
                      type="number"
                      min="0"
                      value={newChasing.numContractors || 0}
                      onChange={e => setNewChasing({ ...newChasing, numContractors: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button onClick={handleAddChasing} className="flex-1 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800">Add Program</button>
                  <button onClick={() => setShowAddChasing(false)} className="flex-1 py-3 bg-gray-100 text-gray-900 font-medium rounded-full hover:bg-gray-200">Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* ── ADD ACTIVE PROGRAM MODAL ── */}
          {showAddActive && (
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'SELECT') { e.preventDefault(); handleAddActiveProgram(); } }}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-semibold">Add Active Program</h2>
                  <button onClick={() => setShowAddActive(false)}><X className="w-6 h-6 text-gray-400" /></button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Program Name *', key: 'programName', placeholder: 'e.g., ABMS Digital Backbone' },
                    { label: 'Prime', key: 'prime', placeholder: 'e.g., Boeing' },
                    { label: 'PM Lead', key: 'pmLead', placeholder: 'Program manager name' },
                    { label: 'Deputies', key: 'deputies', placeholder: 'Deputy names (comma separated)' },
                    { label: 'Agency', key: 'agency', placeholder: 'e.g., USAF, Army, DHS' },
                    { label: 'Contract Type', key: 'contractType', placeholder: 'e.g., FFP, T&M, IDIQ' },
                    { label: 'Clearance Required', key: 'clearanceRequired', placeholder: 'e.g., TS/SCI' },
                    { label: 'Location', key: 'location', placeholder: 'e.g., Arlington, VA' },
                  ].map(field => (
                    <div key={field.key}>
                      <label className="text-sm font-medium mb-1.5 block">{field.label}</label>
                      <input
                        placeholder={field.placeholder}
                        value={(newActive as any)[field.key] || ''}
                        onChange={e => setNewActive({ ...newActive, [field.key]: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                  ))}
                  <div className="col-span-2">
                    <label className="text-sm font-medium mb-1.5 block">Skills / Tech Stack</label>
                    <input
                      placeholder="e.g., TS/SCI, AWS, Python, Agile"
                      value={newActive.skills || ''}
                      onChange={e => setNewActive({ ...newActive, skills: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium mb-2 block">30-60-90 Day Hiring Forecast</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[30, 60, 90].map(days => (
                        <div key={days}>
                          <label className="text-xs text-gray-500 mb-1 block">{days}-Day Target</label>
                          <input
                            type="number"
                            min="0"
                            value={(newActive as any)[`forecast${days}`] || 0}
                            onChange={e => setNewActive({ ...newActive, [`forecast${days}`]: parseInt(e.target.value) || 0 })}
                            className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black text-center font-semibold"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Status</label>
                    <select
                      value={newActive.status || 'Active'}
                      onChange={e => setNewActive({ ...newActive, status: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option>Active</option>
                      <option>Hot</option>
                      <option>Warm</option>
                      <option>On Hold</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button onClick={handleAddActiveProgram} className="flex-1 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800">Add Program</button>
                  <button onClick={() => setShowAddActive(false)} className="flex-1 py-3 bg-gray-100 text-gray-900 font-medium rounded-full hover:bg-gray-200">Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* ── ACTIVE PROGRAM DETAIL MODAL ── */}
          {selectedActiveProgram !== null && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl max-h-[92vh] flex flex-col">
                {/* Modal Header */}
                <div className="px-8 pt-7 pb-5 border-b border-gray-100">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${statusColor(selectedActiveProgram.status)}`}>
                          {selectedActiveProgram.status}
                        </span>
                        {selectedActiveProgram.prime && <span className="text-xs text-gray-500">{selectedActiveProgram.prime}</span>}
                      </div>
                      <h2 className="text-2xl font-semibold text-gray-900">{selectedActiveProgram.programName}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDeleteActiveProgram(selectedActiveProgram.id)}
                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setSelectedActiveProgram(null)} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-5">
                    {(['overview', 'forecast', 'contractors', 'notes'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setActiveProgramTab(tab)}
                        className={`px-4 py-2 text-sm font-medium rounded-full transition-all capitalize ${
                          activeProgramTab === tab ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {tab === 'contractors' ? 'Active Contractors' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-8 py-6">
                  {/* Overview Tab */}
                  {activeProgramTab === 'overview' && (
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: 'Prime', field: 'prime', value: selectedActiveProgram.prime },
                        { label: 'PM Lead', field: 'pmLead', value: selectedActiveProgram.pmLead },
                        { label: 'Deputies', field: 'deputies', value: selectedActiveProgram.deputies },
                        { label: 'Agency', field: 'agency', value: selectedActiveProgram.agency },
                        { label: 'Contract Type', field: 'contractType', value: selectedActiveProgram.contractType },
                        { label: 'Clearance Required', field: 'clearanceRequired', value: selectedActiveProgram.clearanceRequired },
                        { label: 'Location', field: 'location', value: selectedActiveProgram.location },
                        { label: 'Status', field: 'status', value: selectedActiveProgram.status, type: 'select', options: ['Active', 'Hot', 'Warm', 'On Hold'] },
                      ].map(({ label, field, value, type, options }) => (
                        <div key={field}>
                          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">{label}</label>
                          {type === 'select' ? (
                            <select
                              defaultValue={value || ''}
                              onBlur={e => updateActiveProgramField(field, e.target.value)}
                              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            >
                              {(options || []).map(opt => <option key={opt}>{opt}</option>)}
                            </select>
                          ) : (
                            <input
                              defaultValue={value || ''}
                              onBlur={e => updateActiveProgramField(field, e.target.value)}
                              placeholder={`Enter ${label.toLowerCase()}`}
                              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                            />
                          )}
                        </div>
                      ))}
                      <div className="col-span-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Skills / Tech Stack</label>
                        <input
                          defaultValue={selectedActiveProgram.skills || ''}
                          onBlur={e => updateActiveProgramField('skills', e.target.value)}
                          placeholder="Required skills"
                          className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>
                    </div>
                  )}

                  {/* Forecast / Pipeline Tab */}
                  {activeProgramTab === 'forecast' && (() => {
                    const pipeline = selectedActiveProgram.pipelineItems || [];
                    const filtered = pipelineFilter === 'all' ? pipeline : pipeline.filter(p => p.timeline === pipelineFilter);

                    const timelineColors: Record<string, { bg: string; text: string; dot: string }> = {
                      '30':  { bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-500'   },
                      '60':  { bg: 'bg-indigo-50', text: 'text-indigo-700', dot: 'bg-indigo-500' },
                      '90':  { bg: 'bg-violet-50', text: 'text-violet-700', dot: 'bg-violet-500' },
                      '120': { bg: 'bg-rose-50',   text: 'text-rose-700',   dot: 'bg-rose-500'   },
                    };
                    const statusColors: Record<string, string> = {
                      'Open':        'bg-yellow-100 text-yellow-700',
                      'In Progress': 'bg-blue-100 text-blue-700',
                      'Filled':      'bg-green-100 text-green-700',
                      'On Hold':     'bg-gray-100 text-gray-500',
                    };

                    const summaryByWindow = (['30', '60', '90', '120'] as const).map(w => ({
                      window: w,
                      total: pipeline.filter(p => p.timeline === w).reduce((s, p) => s + (p.positions || 0), 0),
                      open: pipeline.filter(p => p.timeline === w && p.status !== 'Filled').reduce((s, p) => s + (p.positions || 0), 0),
                      ...timelineColors[w],
                    }));

                    return (
                      <div>
                        {/* Summary Cards */}
                        <div className="grid grid-cols-4 gap-3 mb-6">
                          {summaryByWindow.map(({ window, total, open, bg, text, dot }) => (
                            <div key={window} className={`${bg} rounded-2xl p-4`}>
                              <div className="flex items-center gap-2 mb-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${dot}`} />
                                <span className={`text-xs font-bold uppercase tracking-wide ${text}`}>{window}-Day</span>
                              </div>
                              <div className={`text-3xl font-bold ${text}`}>{open}</div>
                              <div className={`text-xs mt-0.5 ${text} opacity-70`}>{open} open · {total} total</div>
                            </div>
                          ))}
                        </div>

                        {/* Filter + Add */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                            {(['all', '30', '60', '90', '120'] as const).map(f => (
                              <button
                                key={f}
                                onClick={() => setPipelineFilter(f)}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${pipelineFilter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                              >
                                {f === 'all' ? 'All' : `${f}-Day`}
                              </button>
                            ))}
                          </div>
                          <button
                            onClick={() => setShowAddPipelineItem(true)}
                            className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800"
                          >
                            <Plus className="w-4 h-4 inline mr-1.5" />
                            Add Pipeline Item
                          </button>
                        </div>

                        {/* Add Pipeline Item Form */}
                        {showAddPipelineItem && (
                          <div className="bg-gray-50 rounded-2xl p-5 mb-4 grid grid-cols-2 gap-3" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'SELECT') { e.preventDefault(); handleAddPipelineItem(); } }}>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block">Skillset / Role *</label>
                              <input
                                placeholder="e.g., Senior Software Engineer, DevSecOps"
                                value={newPipelineItem.skillset || ''}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, skillset: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block">Hiring Manager</label>
                              <input
                                placeholder="Manager name or POC"
                                value={newPipelineItem.manager || ''}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, manager: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block">Timeline</label>
                              <select
                                value={newPipelineItem.timeline || '30'}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, timeline: e.target.value as PipelineItem['timeline'] })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              >
                                <option value="30">30-Day</option>
                                <option value="60">60-Day</option>
                                <option value="90">90-Day</option>
                                <option value="120">120-Day</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block"># of Positions</label>
                              <input
                                type="number"
                                min="1"
                                value={newPipelineItem.positions || 1}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, positions: parseInt(e.target.value) || 1 })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block">Clearance Required</label>
                              <select
                                value={newPipelineItem.clearance || 'None'}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, clearance: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              >
                                <option>None</option>
                                <option>Public Trust</option>
                                <option>Secret</option>
                                <option>Top Secret</option>
                                <option>TS/SCI</option>
                                <option>TS/SCI w/ Poly</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block">Location</label>
                              <input
                                placeholder="e.g., Arlington, VA / Remote"
                                value={newPipelineItem.location || ''}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, location: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block">Status</label>
                              <select
                                value={newPipelineItem.status || 'Open'}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, status: e.target.value as PipelineItem['status'] })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              >
                                <option>Open</option>
                                <option>In Progress</option>
                                <option>Filled</option>
                                <option>On Hold</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-gray-500 mb-1 block">Notes</label>
                              <input
                                placeholder="Additional context"
                                value={newPipelineItem.notes || ''}
                                onChange={e => setNewPipelineItem({ ...newPipelineItem, notes: e.target.value })}
                                className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                              />
                            </div>
                            <div className="col-span-2 flex gap-2 mt-1">
                              <button onClick={handleAddPipelineItem} className="flex-1 py-2.5 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800">Add to Pipeline</button>
                              <button onClick={() => { setShowAddPipelineItem(false); setNewPipelineItem({ timeline: '30', positions: 1, status: 'Open', clearance: 'None' }); }} className="flex-1 py-2.5 bg-gray-200 text-gray-700 text-sm font-medium rounded-full hover:bg-gray-300">Cancel</button>
                            </div>
                          </div>
                        )}

                        {/* Pipeline Items grouped by timeline */}
                        {filtered.length === 0 && (
                          <div className="text-center py-10 text-gray-400">
                            <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-30" />
                            <p className="text-sm">No pipeline items yet. Add skillsets, timelines, and managers above.</p>
                          </div>
                        )}

                        {pipelineFilter === 'all' ? (
                          (['30', '60', '90', '120'] as const).map(window => {
                            const items = pipeline.filter(p => p.timeline === window);
                            if (items.length === 0) return null;
                            const { bg, text, dot } = timelineColors[window];
                            return (
                              <div key={window} className="mb-5">
                                <div className="flex items-center gap-2 mb-2.5">
                                  <div className={`w-2 h-2 rounded-full ${dot}`} />
                                  <span className={`text-xs font-bold uppercase tracking-wide ${text}`}>{window}-Day Pipeline</span>
                                  <span className={`ml-1 px-2 py-0.5 text-xs font-semibold rounded-full ${bg} ${text}`}>{items.length} item{items.length !== 1 ? 's' : ''}</span>
                                </div>
                                <div className="space-y-2">
                                  {items.map(item => (
                                    <PipelineRow key={item.id} item={item} statusColors={statusColors} timelineColors={timelineColors} onDelete={handleDeletePipelineItem} onStatusChange={handleUpdatePipelineStatus} />
                                  ))}
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="space-y-2">
                            {filtered.map(item => (
                              <PipelineRow key={item.id} item={item} statusColors={statusColors} timelineColors={timelineColors} onDelete={handleDeletePipelineItem} onStatusChange={handleUpdatePipelineStatus} />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Contractors Tab */}
                  {activeProgramTab === 'contractors' && (
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-gray-900">Active Contractors</h3>
                          <p className="text-sm text-gray-500 mt-0.5">{(selectedActiveProgram.contractors || []).length} on this program</p>
                        </div>
                        <button
                          onClick={() => setShowAddContractor(true)}
                          className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800"
                        >
                          <Plus className="w-4 h-4 inline mr-1.5" />
                          Add Contractor
                        </button>
                      </div>

                      {showAddContractor && (
                        <div className="bg-gray-50 rounded-2xl p-5 mb-4 grid grid-cols-2 gap-3" onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'SELECT') { e.preventDefault(); handleAddContractor(); } }}>
                          <div>
                            <label className="text-xs font-semibold text-gray-500 mb-1 block">Name *</label>
                            <input value={newContractor.name || ''} onChange={e => setNewContractor({ ...newContractor, name: e.target.value })} placeholder="Contractor name" className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black" />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-500 mb-1 block">Title</label>
                            <input value={newContractor.title || ''} onChange={e => setNewContractor({ ...newContractor, title: e.target.value })} placeholder="e.g., Sr. Software Engineer" className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black" />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-500 mb-1 block">Start Date</label>
                            <input type="date" value={newContractor.startDate || ''} onChange={e => setNewContractor({ ...newContractor, startDate: e.target.value })} className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black" />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-500 mb-1 block">Clearance Level</label>
                            <select value={newContractor.clearance || 'None'} onChange={e => setNewContractor({ ...newContractor, clearance: e.target.value })} className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black">
                              <option>None</option>
                              <option>Public Trust</option>
                              <option>Secret</option>
                              <option>Top Secret</option>
                              <option>TS/SCI</option>
                              <option>TS/SCI w/ Poly</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-500 mb-1 block">Status</label>
                            <select value={newContractor.status || 'Active'} onChange={e => setNewContractor({ ...newContractor, status: e.target.value })} className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black">
                              <option>Active</option>
                              <option>Onboarding</option>
                              <option>Ending Soon</option>
                              <option>Inactive</option>
                            </select>
                          </div>
                          <div className="col-span-2 flex gap-2 mt-1">
                            <button onClick={handleAddContractor} className="flex-1 py-2.5 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800">Add Contractor</button>
                            <button onClick={() => { setShowAddContractor(false); setNewContractor({ status: 'Active', clearance: 'None' }); }} className="flex-1 py-2.5 bg-gray-200 text-gray-700 text-sm font-medium rounded-full hover:bg-gray-300">Cancel</button>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        {(selectedActiveProgram.contractors || []).length === 0 && (
                          <div className="text-center py-8 text-gray-400">
                            <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                            <p className="text-sm">No contractors on this program yet.</p>
                          </div>
                        )}
                        {(selectedActiveProgram.contractors || []).map(c => (
                          <div key={c.id} className="bg-gray-50 rounded-xl px-4 py-3 flex items-center justify-between group">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-sm font-semibold text-gray-600">
                                {c.name.charAt(0)}
                              </div>
                              <div>
                                <div className="font-medium text-sm text-gray-900">{c.name}</div>
                                <div className="text-xs text-gray-500">{c.title || 'No title'}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {c.clearance && c.clearance !== 'None' && (
                                <span className="px-2 py-1 text-xs font-semibold bg-yellow-100 text-yellow-700 rounded-full">{c.clearance}</span>
                              )}
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                c.status === 'Active' ? 'bg-green-100 text-green-700' :
                                c.status === 'Onboarding' ? 'bg-blue-100 text-blue-700' :
                                c.status === 'Ending Soon' ? 'bg-orange-100 text-orange-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>{c.status}</span>
                              {c.startDate && <span className="text-xs text-gray-400">{new Date(c.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>}
                              <button onClick={() => handleDeleteContractor(c.id)} className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes Tab */}
                  {activeProgramTab === 'notes' && (
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">Program Notes</h3>
                      <p className="text-sm text-gray-500 mb-4">Internal notes, strategy, and key updates for this program</p>
                      <textarea
                        defaultValue={selectedActiveProgram.notes || ''}
                        onBlur={e => updateActiveProgramField('notes', e.target.value)}
                        placeholder="Add notes, status updates, strategy, key contacts, challenges, wins..."
                        className="w-full h-72 px-4 py-3 bg-gray-50 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-black resize-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ──────── PIPELINE MODE ──────── */}
      {mode === 'pipeline' && (() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const dateToWindow = (dateStr: string): PipelineItem['timeline'] => {
          if (!dateStr) return '120';
          const d = new Date(dateStr);
          const days = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (days <= 30) return '30';
          if (days <= 60) return '60';
          if (days <= 90) return '90';
          return '120';
        };

        const timelineColors: Record<string, { bg: string; text: string; dot: string; label: string }> = {
          '30':  { bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-500',   label: '30-Day'  },
          '60':  { bg: 'bg-indigo-50', text: 'text-indigo-700', dot: 'bg-indigo-500', label: '60-Day'  },
          '90':  { bg: 'bg-violet-50', text: 'text-violet-700', dot: 'bg-violet-500', label: '90-Day'  },
          '120': { bg: 'bg-rose-50',   text: 'text-rose-700',   dot: 'bg-rose-500',   label: '120-Day' },
        };
        const statusColors: Record<string, string> = {
          'Open':        'bg-yellow-100 text-yellow-700',
          'In Progress': 'bg-blue-100 text-blue-700',
          'Filled':      'bg-green-100 text-green-700',
          'On Hold':     'bg-gray-100 text-gray-500',
        };

        const allItems = [
          ...activePrograms.flatMap(prog =>
            (prog.pipelineItems || []).map(item => ({
              ...item,
              programName: item.programName || prog.programName,
              programId: prog.id,
              timeline: item.prospectiveDate ? dateToWindow(item.prospectiveDate) : item.timeline,
            }))
          ),
          ...standalonePipelineItems.map(item => ({
            ...item,
            programId: '__standalone__',
            timeline: item.prospectiveDate ? dateToWindow(item.prospectiveDate) : item.timeline,
          })),
        ];
        const filtered = topPipelineFilter === 'all' ? allItems : allItems.filter(p => p.timeline === topPipelineFilter);

        const summaryByWindow = (['30', '60', '90', '120'] as const).map(w => ({
          window: w,
          total: allItems.filter(p => p.timeline === w).reduce((s, p) => s + (p.positions || 0), 0),
          open:  allItems.filter(p => p.timeline === w && p.status !== 'Filled').reduce((s, p) => s + (p.positions || 0), 0),
          ...timelineColors[w],
        }));

        const previewWindow = newTopPipelineItem.prospectiveDate ? dateToWindow(newTopPipelineItem.prospectiveDate) : null;

        const handleAddTopPipelineItem = async () => {
          if (!newTopPipelineItem.skillset || !newTopPipelineItem.prospectiveDate) return;
          const programLabel = addTopPipelineProgramName.trim() || 'TBD';
          const matchedProg = activePrograms.find(p => p.programName.toLowerCase() === programLabel.toLowerCase());
          const item: PipelineItem & { programName: string } = {
            id: crypto.randomUUID(),
            timeline: dateToWindow(newTopPipelineItem.prospectiveDate),
            skillset: newTopPipelineItem.skillset || '',
            positions: newTopPipelineItem.positions || 1,
            manager: newTopPipelineItem.manager || '',
            clearance: newTopPipelineItem.clearance || 'None',
            location: newTopPipelineItem.location || '',
            status: (newTopPipelineItem.status as PipelineItem['status']) || 'Open',
            notes: newTopPipelineItem.notes || '',
            prospectiveDate: newTopPipelineItem.prospectiveDate,
            programName: programLabel,
          };
          try {
            if (matchedProg) {
              const updated = { ...matchedProg, pipelineItems: [...(matchedProg.pipelineItems || []), item] };
              await fetch(`${apiUrl}/active-programs/${matchedProg.id}`, { method: 'PUT', headers, body: JSON.stringify(updated) });
              await fetchAll();
            } else {
              const next = [...standalonePipelineItems, item];
              localStorage.setItem(`pipeline_standalone_${employeeId}`, JSON.stringify(next));
              setStandalonePipelineItems(next);
            }
            setShowAddTopPipelineItem(false);
            setNewTopPipelineItem({ positions: 1, status: 'Open', clearance: 'None', prospectiveDate: '' });
            setAddTopPipelineProgramName('');
          } catch (err) {
            console.error('Error adding pipeline item:', err);
          }
        };

        const handleDeleteTopPipelineItem = async (programId: string, itemId: string) => {
          if (programId === '__standalone__') {
            const next = standalonePipelineItems.filter(i => i.id !== itemId);
            localStorage.setItem(`pipeline_standalone_${employeeId}`, JSON.stringify(next));
            setStandalonePipelineItems(next);
            return;
          }
          const prog = activePrograms.find(p => p.id === programId);
          if (!prog) return;
          const updated = { ...prog, pipelineItems: (prog.pipelineItems || []).filter(i => i.id !== itemId) };
          try {
            await fetch(`${apiUrl}/active-programs/${prog.id}`, { method: 'PUT', headers, body: JSON.stringify(updated) });
            await fetchAll();
          } catch (err) {
            console.error('Error deleting pipeline item:', err);
          }
        };

        const handleUpdateTopPipelineStatus = async (programId: string, itemId: string, status: PipelineItem['status']) => {
          if (programId === '__standalone__') {
            const next = standalonePipelineItems.map(i => i.id === itemId ? { ...i, status } : i);
            localStorage.setItem(`pipeline_standalone_${employeeId}`, JSON.stringify(next));
            setStandalonePipelineItems(next);
            return;
          }
          const prog = activePrograms.find(p => p.id === programId);
          if (!prog) return;
          const updated = { ...prog, pipelineItems: (prog.pipelineItems || []).map(i => i.id === itemId ? { ...i, status } : i) };
          try {
            await fetch(`${apiUrl}/active-programs/${prog.id}`, { method: 'PUT', headers, body: JSON.stringify(updated) });
            await fetchAll();
          } catch (err) {
            console.error('Error updating pipeline status:', err);
          }
        };

        const PipeCard = ({ item }: { item: typeof allItems[0] }) => {
          const tc = timelineColors[item.timeline];
          const daysOut = item.prospectiveDate
            ? Math.ceil((new Date(item.prospectiveDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
            : null;
          return (
            <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-center gap-4 group hover:border-gray-300 transition-all">
              <div className={`w-1.5 h-12 rounded-full flex-shrink-0 ${tc.dot}`} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-gray-900">{item.skillset}</div>
                <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                  <span className="text-xs text-gray-400 font-medium">{item.programName}</span>
                  {item.manager && <span className="text-xs text-gray-500 flex items-center gap-1"><Users className="w-3 h-3" />{item.manager}</span>}
                  {item.clearance && item.clearance !== 'None' && <span className="text-xs font-semibold text-yellow-700 bg-yellow-50 px-1.5 py-0.5 rounded">{item.clearance}</span>}
                  {item.prospectiveDate && (
                    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${tc.bg} ${tc.text}`}>
                      {new Date(item.prospectiveDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {daysOut !== null && <span className="ml-1 opacity-70">({daysOut}d)</span>}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg">{item.positions} pos.</span>
                <select
                  value={item.status}
                  onChange={e => handleUpdateTopPipelineStatus(item.programId, item.id, e.target.value as PipelineItem['status'])}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-black ${statusColors[item.status]}`}
                >
                  <option>Open</option><option>In Progress</option><option>Filled</option><option>On Hold</option>
                </select>
                <button onClick={() => handleDeleteTopPipelineItem(item.programId, item.id)} className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        };

        return (
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-xl font-semibold">Pipeline</h2>
                <p className="text-sm text-gray-500 mt-0.5">Forecast across all active programs — auto-bucketed by prospective start date</p>
              </div>
              <button
                onClick={() => setShowAddTopPipelineItem(v => !v)}
                className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                <Plus className="w-4 h-4 inline mr-1.5" />
                Add a Pipe
              </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-3 mt-6 mb-6">
              {summaryByWindow.map(({ window, total, open, bg, text, dot, label }) => (
                <div key={window} className={`${bg} rounded-2xl p-4`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${dot}`} />
                    <span className={`text-xs font-bold uppercase tracking-wide ${text}`}>{label}</span>
                  </div>
                  <div className={`text-3xl font-bold ${text}`}>{open}</div>
                  <div className={`text-xs mt-0.5 ${text} opacity-70`}>{open} open · {total} total</div>
                </div>
              ))}
            </div>

            {/* Add a Pipe Form */}
            {showAddTopPipelineItem && (
              <div className="bg-gray-50 rounded-2xl p-5 mb-6 border border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">New Pipeline Req</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Program <span className="font-normal text-gray-400">(type a name or "TBD")</span></label>
                    <input
                      list="pipeline-program-suggestions"
                      placeholder="e.g., Project Falcon or TBD"
                      value={addTopPipelineProgramName}
                      onChange={e => setAddTopPipelineProgramName(e.target.value)}
                      className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    />
                    <datalist id="pipeline-program-suggestions">
                      <option value="TBD" />
                      {activePrograms.map(p => <option key={p.id} value={p.programName} />)}
                    </datalist>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Req / Role *</label>
                    <input
                      placeholder="e.g., Senior DevSecOps Engineer"
                      value={newTopPipelineItem.skillset || ''}
                      onChange={e => setNewTopPipelineItem({ ...newTopPipelineItem, skillset: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">
                      Prospective Start Date *
                      {previewWindow && (
                        <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${timelineColors[previewWindow].bg} ${timelineColors[previewWindow].text}`}>
                          → {timelineColors[previewWindow].label} bucket
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      value={newTopPipelineItem.prospectiveDate || ''}
                      onChange={e => setNewTopPipelineItem({ ...newTopPipelineItem, prospectiveDate: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Hiring Manager</label>
                    <input
                      placeholder="Manager / POC"
                      value={newTopPipelineItem.manager || ''}
                      onChange={e => setNewTopPipelineItem({ ...newTopPipelineItem, manager: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block"># of Positions</label>
                    <input
                      type="number" min="1"
                      value={newTopPipelineItem.positions || 1}
                      onChange={e => setNewTopPipelineItem({ ...newTopPipelineItem, positions: parseInt(e.target.value) || 1 })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Clearance</label>
                    <select
                      value={newTopPipelineItem.clearance || 'None'}
                      onChange={e => setNewTopPipelineItem({ ...newTopPipelineItem, clearance: e.target.value })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option>None</option><option>Public Trust</option><option>Secret</option><option>Top Secret</option><option>TS/SCI</option><option>TS/SCI w/ Poly</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Status</label>
                    <select
                      value={newTopPipelineItem.status || 'Open'}
                      onChange={e => setNewTopPipelineItem({ ...newTopPipelineItem, status: e.target.value as PipelineItem['status'] })}
                      className="w-full px-3 py-2 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option>Open</option><option>In Progress</option><option>Filled</option><option>On Hold</option>
                    </select>
                  </div>
                  <div className="col-span-2 flex gap-2 mt-1">
                    <button
                      onClick={handleAddTopPipelineItem}
                      disabled={!newTopPipelineItem.skillset || !newTopPipelineItem.prospectiveDate}
                      className="flex-1 py-2.5 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Add to Pipeline
                    </button>
                    <button
                      onClick={() => { setShowAddTopPipelineItem(false); setNewTopPipelineItem({ positions: 1, status: 'Open', clearance: 'None', prospectiveDate: '' }); setAddTopPipelineProgramName(''); }}
                      className="flex-1 py-2.5 bg-gray-200 text-gray-700 text-sm font-medium rounded-full hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Filter */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit mb-4">
              {(['all', '30', '60', '90', '120'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setTopPipelineFilter(f)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${topPipelineFilter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  {f === 'all' ? 'All' : `${f}-Day`}
                </button>
              ))}
            </div>

            {/* No active programs */}
            {activePrograms.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No active programs yet. Add programs under the Programs tab to build your pipeline.</p>
              </div>
            )}

            {activePrograms.length > 0 && filtered.length === 0 && (
              <div className="text-center py-10 text-gray-400">
                <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No pipeline reqs yet. Click "Add a Pipe" to get started.</p>
              </div>
            )}

            {topPipelineFilter === 'all' ? (
              (['30', '60', '90', '120'] as const).map(window => {
                const items = allItems.filter(p => p.timeline === window);
                if (items.length === 0) return null;
                const { bg, text, dot, label } = timelineColors[window];
                return (
                  <div key={window} className="mb-6">
                    <div className="flex items-center gap-2 mb-2.5">
                      <div className={`w-2 h-2 rounded-full ${dot}`} />
                      <span className={`text-xs font-bold uppercase tracking-wide ${text}`}>{label} Pipeline</span>
                      <span className={`ml-1 px-2 py-0.5 text-xs font-semibold rounded-full ${bg} ${text}`}>{items.length} req{items.length !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="space-y-2">
                      {items.map(item => <PipeCard key={item.id} item={item} />)}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="space-y-2">
                {filtered.map(item => <PipeCard key={item.id} item={item} />)}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

interface PipelineRowProps {
  item: PipelineItem;
  statusColors: Record<string, string>;
  timelineColors: Record<string, { bg: string; text: string; dot: string }>;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: PipelineItem['status']) => void;
}

function PipelineRow({ item, statusColors, timelineColors, onDelete, onStatusChange }: PipelineRowProps) {
  const tc = timelineColors[item.timeline];
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-center gap-4 group hover:border-gray-300 transition-all">
      <div className={`w-1.5 h-10 rounded-full flex-shrink-0 ${tc.dot}`} />
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm text-gray-900">{item.skillset}</div>
        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
          {item.manager && (
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <Users className="w-3 h-3" /> {item.manager}
            </span>
          )}
          {item.clearance && item.clearance !== 'None' && (
            <span className="text-xs font-semibold text-yellow-700 bg-yellow-50 px-1.5 py-0.5 rounded">{item.clearance}</span>
          )}
          {item.location && (
            <span className="text-xs text-gray-400">{item.location}</span>
          )}
          {item.notes && (
            <span className="text-xs text-gray-400 truncate max-w-[160px]">{item.notes}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="text-center">
          <div className="text-lg font-bold text-gray-900">{item.positions}</div>
          <div className="text-xs text-gray-400">pos.</div>
        </div>
        <select
          value={item.status}
          onChange={e => onStatusChange(item.id, e.target.value as PipelineItem['status'])}
          className={`px-2.5 py-1.5 text-xs font-semibold rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-black ${statusColors[item.status] || 'bg-gray-100 text-gray-700'}`}
        >
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Filled">Filled</option>
          <option value="On Hold">On Hold</option>
        </select>
        <button
          onClick={() => onDelete(item.id)}
          className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
