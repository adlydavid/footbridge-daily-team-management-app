import { useEffect, useState } from 'react';
import { Plus, TrendingUp, MessageCircle, Target, Briefcase, Calendar, Trash2, X, RefreshCw, Clock, GripVertical } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';
import { createInitialNotesAndGoals } from '../utils/bulkCreateData';
import { AISmartEntryButton } from './AISmartEntry';
import WorkFocus from './WorkFocus';
import DailyStructure from './DailyStructure';
import KPISection from './KPISection';

interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  dailyStructure?: string;
}

interface KPI {
  id: string;
  employeeId: string;
  week: string;
  calls?: number;
  meetings?: number;
  bcs?: number;
  moats?: number;
  submissions?: number;
  interviews?: number;
  dbAdds?: number;
  targetCalls?: number;
  targetMeetings?: number;
  targetBcs?: number;
  targetMoats?: number;
  targetSubmissions?: number;
  targetInterviews?: number;
  targetDbAdds?: number;
}

interface Note {
  id: string;
  employeeId: string;
  date: string;
  wins?: string;
  issues?: string;
  coaching?: string;
  actionItems?: string;
}

interface Goal {
  id: string;
  employeeId: string;
  title: string;
  description?: string;
  status?: string;
  progress?: number;
}

interface WorkItem {
  id: string;
  employeeId: string;
  title: string;
  priority: string;
  status: string;
  notes?: string;
}

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('kpis');
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showAddWork, setShowAddWork] = useState(false);
  const [newEmployee, setNewEmployee] = useState<Partial<Employee>>({
    department: 'Sales / Program Management',
  });
  const [newNote, setNewNote] = useState<Partial<Note>>({
    date: new Date().toISOString().split('T')[0],
  });
  const [newGoal, setNewGoal] = useState<Partial<Goal>>({
    status: 'Not Started',
    progress: 0,
  });
  const [newWork, setNewWork] = useState<Partial<WorkItem>>({
    priority: 'Medium',
    status: 'Not Started',
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deptFilter, setDeptFilter] = useState<'all' | 'sales' | 'recruiting'>('all');

  const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-cdccf443`;
  const headers = { 
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${publicAnonKey}` 
  };

  // Fetch all data on mount
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      console.log('🔄 Fetching all data from Supabase...');
      console.log('📍 API URL:', API_URL);

      const [empRes, kpiRes, noteRes, goalRes, workRes] = await Promise.all([
        fetch(`${API_URL}/employees`, { headers }),
        fetch(`${API_URL}/kpis`, { headers }),
        fetch(`${API_URL}/notes`, { headers }),
        fetch(`${API_URL}/employee-goals`, { headers }),
        fetch(`${API_URL}/work`, { headers }),
      ]);

      if (empRes.ok) {
        const emps = await empRes.json();
        console.log(`✅ LOADED ${emps.length} EMPLOYEES FROM SUPABASE:`, emps);
        setEmployees(emps);
      } else {
        console.error('❌ Failed to fetch employees:', empRes.status, await empRes.text());
      }
      if (kpiRes.ok) setKpis(await kpiRes.json());
      if (noteRes.ok) setNotes(await noteRes.json());
      if (goalRes.ok) setGoals(await goalRes.json());
      if (workRes.ok) setWorkItems(await workRes.json());
    } catch (error) {
      console.error('❌ Error fetching data:', error);
    }
  };

  // Clean up old localStorage data (migration no longer needed)
  useEffect(() => {
    // Remove any old localStorage keys
    localStorage.removeItem('employees');
    localStorage.removeItem('kpis');
    localStorage.removeItem('notes');
    localStorage.removeItem('goals');
    localStorage.removeItem('work');
    localStorage.removeItem('migrated_to_supabase');
  }, []);

  // ONE-TIME: Bulk create initial team members
  useEffect(() => {
    const bulkCreateTeam = async () => {
      try {
        console.log('🔄 Checking if team needs to be initialized...');
        
        // Check if we already have employees (more than just James Nash)
        const checkRes = await fetch(`${API_URL}/employees`, { headers });
        if (checkRes.ok) {
          const existing = await checkRes.json();
          if (existing.length > 2) {
            console.log('✅ Team already exists, skipping initialization');
            return;
          }
        }

        console.log('🔄 Creating team members...');

        const teamMembers = [
          // Recruiting / Delivery
          { name: 'Justin Kyhos', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Reed Szemplinski', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Davis Cote', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Alli Eames', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Aaron Garrison', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Joe Calabro', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Mary Halvorsen', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Camryn Campbell', role: 'Recruiter', department: 'Recruiting / Delivery' },
          { name: 'Ian Daly', role: 'Recruiter', department: 'Recruiting / Delivery' },
          // Sales / Account Management
          { name: 'Jason Endres', role: 'Account Manager', department: 'Sales / Program Management' },
          { name: 'Eli LeRoy', role: 'Account Manager', department: 'Sales / Program Management' },
          { name: 'Charlotte McCabe', role: 'Account Manager', department: 'Sales / Program Management' },
          { name: 'Paige Madden', role: 'Account Manager', department: 'Sales / Program Management' },
          { name: 'Bryn Vaydik', role: 'Account Manager', department: 'Sales / Program Management' },
          { name: 'Hannah Wilkinson', role: 'Account Manager', department: 'Sales / Program Management' },
        ];

        let createdCount = 0;
        for (const member of teamMembers) {
          const res = await fetch(`${API_URL}/employees`, {
            method: 'POST',
            headers,
            body: JSON.stringify(member),
          });

          if (res.ok) {
            const employee = await res.json();
            createdCount++;
            console.log(`✅ Created: ${member.name}`);

            // Create initial KPI entry
            const currentWeek = new Date().toISOString().split('T')[0].slice(0, 7) + '-W' +
              Math.ceil((new Date().getDate() - new Date().getDay() + 1) / 7).toString().padStart(2, '0');

            await fetch(`${API_URL}/kpis`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                employeeId: employee.id,
                week: currentWeek,
                calls: 0,
                meetings: 0,
                bcs: 0,
                moats: 0,
                submissions: 0,
                targetCalls: employee.department === 'Sales / Program Management' ? 500 : 300,
                targetMeetings: 10,
                targetBcs: 25,
                targetMoats: 25,
                targetSubmissions: 3,
              }),
            });
          }
        }

        console.log(`✅ Team initialization complete! Created ${createdCount} members.`);
        await fetchAllData();

        // Now create 1-on-1 notes and goals for all team members
        console.log('🔄 Creating 1-on-1 notes and goals...');
        await createInitialNotesAndGoals(API_URL, headers);
        await fetchAllData();
        console.log('🎉 All data creation complete!');
      } catch (error) {
        console.error('❌ Error creating team:', error);
      }
    };

    bulkCreateTeam();
  }, []);

  // Auto-select first employee
  useEffect(() => {
    if (employees.length > 0 && !selectedEmployee) {
      setSelectedEmployee(employees[0]);
    }
  }, [employees, selectedEmployee]);

  const handleAddEmployee = async () => {
    if (!newEmployee.name || !newEmployee.role) {
      alert('Please enter name and role');
      return;
    }

    try {
      console.log('🔄 Adding employee to Supabase:', newEmployee);

      const res = await fetch(`${API_URL}/employees`, {
        method: 'POST',
        headers,
        body: JSON.stringify(newEmployee),
      });

      if (res.ok) {
        const employee = await res.json();
        console.log('✅ Employee saved to Supabase:', employee);

        // Create initial KPI entry for this week
        const currentWeek = new Date().toISOString().split('T')[0].slice(0, 7) + '-W' +
          Math.ceil((new Date().getDate() - new Date().getDay() + 1) / 7).toString().padStart(2, '0');

        const kpi = {
          employeeId: employee.id,
          week: currentWeek,
          calls: 0,
          meetings: 0,
          bcs: 0,
          moats: 0,
          submissions: 0,
          targetCalls: employee.department === 'Sales / Program Management' ? 500 : 300,
          targetMeetings: 10,
          targetBcs: 25,
          targetMoats: 25,
          targetSubmissions: 3,
        };

        await fetch(`${API_URL}/kpis`, {
          method: 'POST',
          headers,
          body: JSON.stringify(kpi),
        });

        console.log('✅ KPI initialized for employee');

        await fetchAllData();
        setShowAddEmployee(false);
        setNewEmployee({ department: 'Sales / Program Management' });
        setSelectedEmployee(employee);
      } else {
        const errorText = await res.text();
        console.error('❌ Failed to save employee:', res.status, errorText);
        alert(`Failed to save employee: ${errorText}`);
      }
    } catch (error) {
      console.error('❌ Error adding employee:', error);
      alert(`Error adding employee: ${error}`);
    }
  };

  const handleDeleteEmployee = async (empId: string) => {
    if (!confirm('Are you sure you want to delete this employee? This will also delete all their data.')) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/employees/${empId}`, {
        method: 'DELETE',
        headers,
      });

      if (res.ok) {
        await fetchAllData();
        setSelectedEmployee(null);
      }
    } catch (error) {
      console.error('Error deleting employee:', error);
    }
  };

  const updateEmployeeField = async (field: string, value: string) => {
    if (!selectedEmployee) return;
    
    try {
      const res = await fetch(`${API_URL}/employees/${selectedEmployee.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ [field]: value }),
      });

      if (res.ok) {
        const updated = await res.json();
        setSelectedEmployee(updated);
        setEmployees(employees.map(e => e.id === selectedEmployee.id ? updated : e));
      }
    } catch (error) {
      console.error('Error updating employee:', error);
    }
  };

  const updateKPI = async (field: string, value: number, weekKey?: string) => {
    if (!selectedEmployee) return;
    const week = weekKey || (new Date().toISOString().split('T')[0].slice(0, 7) + '-W' +
      Math.ceil((new Date().getDate() - new Date().getDay() + 1) / 7).toString().padStart(2, '0'));

    const existingKpi = kpis.find(k => k.employeeId === selectedEmployee.id && k.week === week);

    try {
      if (existingKpi) {
        const res = await fetch(`${API_URL}/kpis/${existingKpi.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ [field]: value }),
        });
        if (res.ok) await fetchAllData();
      } else {
        const newKpi = {
          employeeId: selectedEmployee.id,
          week,
          [field]: value,
          targetCalls: selectedEmployee.department === 'Sales / Program Management' ? 500 : 300,
          targetMeetings: 10,
          targetBcs: 25,
          targetMoats: 25,
          targetSubmissions: 3,
          targetInterviews: 2,
          targetDbAdds: 20,
        };
        await fetch(`${API_URL}/kpis`, {
          method: 'POST',
          headers,
          body: JSON.stringify(newKpi),
        });
        await fetchAllData();
      }
    } catch (error) {
      console.error('Error updating KPI:', error);
    }
  };

  const handleAddNote = async () => {
    if (!selectedEmployee) return;

    try {
      const res = await fetch(`${API_URL}/notes`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...newNote,
          employeeId: selectedEmployee.id,
        }),
      });

      if (res.ok) {
        await fetchAllData();
        setShowAddNote(false);
        setNewNote({ date: new Date().toISOString().split('T')[0] });
      }
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      const res = await fetch(`${API_URL}/notes/${noteId}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) await fetchAllData();
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  };

  const handleAddGoal = async () => {
    if (!selectedEmployee || !newGoal.title) {
      alert('Please enter a goal title');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/employee-goals`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...newGoal,
          employeeId: selectedEmployee.id,
        }),
      });

      if (res.ok) {
        await fetchAllData();
        setShowAddGoal(false);
        setNewGoal({ status: 'Not Started', progress: 0 });
      }
    } catch (error) {
      console.error('Error adding goal:', error);
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    try {
      const res = await fetch(`${API_URL}/employee-goals/${goalId}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) await fetchAllData();
    } catch (error) {
      console.error('Error deleting goal:', error);
    }
  };

  const updateGoalProgress = async (goalId: string, progress: number) => {
    try {
      const res = await fetch(`${API_URL}/employee-goals/${goalId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ progress }),
      });
      if (res.ok) await fetchAllData();
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const handleAddWork = async () => {
    if (!selectedEmployee || !newWork.title) {
      alert('Please enter a work item title');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/work`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...newWork,
          employeeId: selectedEmployee.id,
        }),
      });

      if (res.ok) {
        await fetchAllData();
        setShowAddWork(false);
        setNewWork({ priority: 'Medium', status: 'Not Started' });
      }
    } catch (error) {
      console.error('Error adding work item:', error);
    }
  };

  const handleDeleteWork = async (workId: string) => {
    try {
      const res = await fetch(`${API_URL}/work/${workId}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) await fetchAllData();
    } catch (error) {
      console.error('Error deleting work item:', error);
    }
  };

  const updateWorkStatus = async (workId: string, status: string) => {
    try {
      const res = await fetch(`${API_URL}/work/${workId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status }),
      });
      if (res.ok) await fetchAllData();
    } catch (error) {
      console.error('Error updating work status:', error);
    }
  };

  const currentWeek = new Date().toISOString().split('T')[0].slice(0, 7) + '-W' +
    Math.ceil((new Date().getDate() - new Date().getDay() + 1) / 7).toString().padStart(2, '0');

  const employeeKpis = selectedEmployee ? kpis.find(k => k.employeeId === selectedEmployee.id && k.week === currentWeek) : null;
  const employeeNotes = selectedEmployee ? notes.filter(n => n.employeeId === selectedEmployee.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [];
  const employeeGoals = selectedEmployee ? goals.filter(g => g.employeeId === selectedEmployee.id).slice(0, 3) : [];
  const employeeWork = selectedEmployee ? workItems.filter(w => w.employeeId === selectedEmployee.id) : [];

  const calculateBonusProgress = () => {
    if (!employeeKpis || !selectedEmployee) return 0;
    if (selectedEmployee.department === 'Sales / Program Management') {
      const callsPct = ((employeeKpis.calls || 0) / (employeeKpis.targetCalls || 500)) * 100;
      const meetingsPct = ((employeeKpis.meetings || 0) / (employeeKpis.targetMeetings || 10)) * 100;
      const bcsPct = ((employeeKpis.bcs || 0) / (employeeKpis.targetBcs || 25)) * 100;
      return Math.round((callsPct + meetingsPct + bcsPct) / 3);
    } else if (selectedEmployee.department === 'Recruiting / Delivery') {
      const callsPct = ((employeeKpis.calls || 0) / (employeeKpis.targetCalls || 300)) * 100;
      const moatsPct = ((employeeKpis.moats || 0) / (employeeKpis.targetMoats || 25)) * 100;
      const subsPct = ((employeeKpis.submissions || 0) / (employeeKpis.targetSubmissions || 3)) * 100;
      return Math.round((callsPct + moatsPct + subsPct) / 3);
    }
    return 0;
  };

  const categories = [
    { id: 'kpis', name: 'KPIs', icon: TrendingUp },
    { id: 'oneOnOnes', name: '1 on 1\'s', icon: MessageCircle },
    { id: 'work', name: 'Work Focus', icon: Briefcase },
    { id: 'daily', name: 'Daily Structure', icon: Calendar },
  ];

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchAllData();
    setIsRefreshing(false);
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <aside className="w-56 border-r border-gray-100 bg-white overflow-y-auto flex flex-col">

        {/* Top actions */}
        <div className="px-3 pt-4 pb-3 space-y-2">
          <button
            onClick={() => setShowAddEmployee(true)}
            className="w-full px-3 py-2 bg-black text-white text-xs font-semibold rounded-xl hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Employee
          </button>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="w-full px-3 py-2 bg-gray-100 text-gray-600 text-xs font-medium rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Syncing…' : 'Sync'}
          </button>
        </div>

        {/* Filter pills */}
        <div className="px-3 pb-2">
          <div className="flex gap-1 bg-gray-100 p-0.5 rounded-lg">
            {([{ key: 'all', label: 'All' }, { key: 'sales', label: 'Sales' }, { key: 'recruiting', label: 'Rec.' }] as const).map(tab => (
              <button
                key={tab.key}
                onClick={() => setDeptFilter(tab.key)}
                className={`flex-1 py-1 text-xs font-semibold rounded-md transition-all ${deptFilter === tab.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Employee lists */}
        <div className="flex-1 px-2 pb-4 space-y-4 overflow-y-auto">
          {/* Sales Group */}
          {(deptFilter === 'all' || deptFilter === 'sales') && (() => {
            const salesEmps = employees.filter(e => e.department === 'Sales / Program Management');
            return salesEmps.length > 0 ? (
              <div>
                {deptFilter === 'all' && (
                  <div className="flex items-center gap-1.5 px-2 pt-2 pb-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Sales</span>
                  </div>
                )}
                <div className="space-y-0.5">
                  {salesEmps.map(emp => {
                    const isActive = selectedEmployee?.id === emp.id;
                    const initials = emp.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();
                    return (
                      <div key={emp.id} className="relative group">
                        <button
                          onClick={() => setSelectedEmployee(emp)}
                          className={`w-full text-left px-2 py-2 rounded-xl transition-all flex items-center gap-2.5 ${isActive ? 'bg-gray-900 text-white' : 'hover:bg-gray-50 text-gray-700'}`}
                        >
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'}`}>
                            {initials}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-semibold truncate ${isActive ? 'text-white' : 'text-gray-800'}`}>{emp.name}</div>
                            {emp.role && <div className={`text-xs truncate ${isActive ? 'text-gray-300' : 'text-gray-400'}`}>{emp.role}</div>}
                          </div>
                          {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white/60 flex-shrink-0" />}
                        </button>
                        <button
                          onClick={() => handleDeleteEmployee(emp.id)}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-all z-10"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null;
          })()}

          {/* Recruiting Group */}
          {(deptFilter === 'all' || deptFilter === 'recruiting') && (() => {
            const recEmps = employees.filter(e => e.department === 'Recruiting / Delivery');
            return recEmps.length > 0 ? (
              <div>
                {deptFilter === 'all' && (
                  <div className="flex items-center gap-1.5 px-2 pt-2 pb-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Recruiting</span>
                  </div>
                )}
                <div className="space-y-0.5">
                  {recEmps.map(emp => {
                    const isActive = selectedEmployee?.id === emp.id;
                    const initials = emp.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();
                    return (
                      <div key={emp.id} className="relative group">
                        <button
                          onClick={() => setSelectedEmployee(emp)}
                          className={`w-full text-left px-2 py-2 rounded-xl transition-all flex items-center gap-2.5 ${isActive ? 'bg-gray-900 text-white' : 'hover:bg-gray-50 text-gray-700'}`}
                        >
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'}`}>
                            {initials}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`text-xs font-semibold truncate ${isActive ? 'text-white' : 'text-gray-800'}`}>{emp.name}</div>
                            {emp.role && <div className={`text-xs truncate ${isActive ? 'text-gray-300' : 'text-gray-400'}`}>{emp.role}</div>}
                          </div>
                          {isActive && <div className="w-1.5 h-1.5 rounded-full bg-white/60 flex-shrink-0" />}
                        </button>
                        <button
                          onClick={() => handleDeleteEmployee(emp.id)}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-all z-10"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null;
          })()}

          {/* Placeholder when empty */}
          {employees.filter(e => deptFilter === 'all' || (deptFilter === 'sales' && e.department === 'Sales / Program Management') || (deptFilter === 'recruiting' && e.department === 'Recruiting / Delivery')).length === 0 && (
            <div className="text-center py-8 text-xs text-gray-400">No employees yet.</div>
          )}
        </div>

        {/* Footer status */}
        <div className="px-3 py-2 border-t border-gray-100">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <span className="text-xs text-gray-400">{employees.length} in database</span>
          </div>
        </div>

      </aside>

      <main className="flex-1 overflow-y-auto">
        {selectedEmployee ? (
          <div>
            <div className="bg-white border-b border-gray-200 px-12 py-6">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-3xl font-semibold tracking-tight text-gray-900">{selectedEmployee.name}</h1>
                  <p className="text-base text-gray-500 mt-1">{selectedEmployee.role} · {selectedEmployee.department}</p>
                </div>
                <AISmartEntryButton
                  apiUrl={API_URL}
                  headers={headers}
                  onSuccess={fetchAllData}
                />
              </div>
            </div>

            <div className="bg-gray-50 border-b border-gray-200 px-12 py-3">
              <div className="flex gap-2 flex-wrap">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${
                      activeCategory === cat.id
                        ? 'bg-black text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <cat.icon className="w-4 h-4 inline mr-1.5" />
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-12 py-8">
              {activeCategory === 'kpis' && (
                <KPISection
                  employee={selectedEmployee}
                  kpis={kpis}
                  onUpdate={(field, value, weekKey) => updateKPI(field, value, weekKey)}
                />
              )}

              {activeCategory === 'oneOnOnes' && (
                <div className="max-w-4xl">
                  {/* Top 3 Goals — compact inline */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Top 3 Goals</span>
                      <button onClick={() => setShowAddGoal(true)} className="text-xs text-black font-semibold hover:underline flex items-center gap-1">
                        <Plus className="w-3 h-3" /> Add Goal
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {employeeGoals.map((goal, idx) => (
                        <div key={goal.id} className="bg-white rounded-xl px-3 py-2.5 border border-gray-200 flex items-center gap-3 group">
                          <span className="text-xs text-gray-400 w-4 flex-shrink-0">{idx + 1}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-gray-800 truncate">{goal.title || 'Untitled'}</span>
                              <span className={`flex-shrink-0 text-xs font-semibold px-1.5 py-0.5 rounded-md ${
                                goal.status === 'Completed' ? 'bg-green-100 text-green-700' :
                                goal.status === 'In Progress' ? 'bg-blue-100 text-blue-700' :
                                'bg-gray-100 text-gray-500'
                              }`}>{goal.status || 'Not Started'}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-1.5">
                              <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-black rounded-full" style={{ width: `${goal.progress || 0}%` }} />
                              </div>
                              <span className="text-xs text-gray-400 w-7 text-right flex-shrink-0">{goal.progress || 0}%</span>
                              <input
                                type="range" min="0" max="100"
                                value={goal.progress || 0}
                                onChange={(e) => updateGoalProgress(goal.id, parseInt(e.target.value))}
                                className="w-16 h-1 bg-gray-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-black"
                              />
                            </div>
                          </div>
                          <button onClick={() => handleDeleteGoal(goal.id)} className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-all flex-shrink-0">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      {employeeGoals.length === 0 && (
                        <p className="text-gray-400 text-xs py-2">No goals yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">1 on 1 Notes</h2>
                    <button
                      onClick={() => setShowAddNote(true)}
                      className="px-4 py-2 bg-black text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors"
                    >
                      <Plus className="w-4 h-4 inline mr-2" />
                      Add Note
                    </button>
                  </div>
                  <div className="space-y-3">
                    {employeeNotes.map(note => (
                      <div key={note.id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200 relative group">
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <div className="text-xs text-gray-500 mb-3">{new Date(note.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                        <div className="space-y-2.5">
                          {note.wins && (
                            <div>
                              <div className="text-xs font-semibold text-green-600 mb-0.5">WINS</div>
                              <div className="text-sm text-gray-900">{note.wins}</div>
                            </div>
                          )}
                          {note.issues && (
                            <div>
                              <div className="text-xs font-semibold text-red-600 mb-0.5">CHALLENGES</div>
                              <div className="text-sm text-gray-900">{note.issues}</div>
                            </div>
                          )}
                          {note.coaching && (
                            <div>
                              <div className="text-xs font-semibold text-blue-600 mb-0.5">COACHING</div>
                              <div className="text-sm text-gray-900">{note.coaching}</div>
                            </div>
                          )}
                          {note.actionItems && (
                            <div>
                              <div className="text-xs font-semibold text-purple-600 mb-0.5">ACTION ITEMS</div>
                              <div className="text-sm text-gray-900">{note.actionItems}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {employeeNotes.length === 0 && (
                      <p className="text-gray-500 text-center py-6 text-sm">No 1 on 1 notes yet. Click "Add Note" to create one.</p>
                    )}
                  </div>
                </div>
              )}


              {activeCategory === 'work' && (
                <WorkFocus
                  employeeId={selectedEmployee.id}
                  apiUrl={API_URL}
                  headers={headers}
                />
              )}

              {activeCategory === 'daily' && (
                <DailyStructure
                  employee={selectedEmployee}
                  apiUrl={API_URL}
                  headers={headers}
                  onSave={fetchAllData}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">Select an employee to view details</p>
          </div>
        )}
      </main>

      {/* Add Employee Modal */}
      {showAddEmployee && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
                e.preventDefault();
                handleAddEmployee();
              }
            }}
          >
            <h2 className="text-2xl font-semibold mb-6">Add Employee</h2>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Name"
                value={newEmployee.name || ''}
                onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
              />
              <input
                type="text"
                placeholder="Role"
                value={newEmployee.role || ''}
                onChange={(e) => setNewEmployee({ ...newEmployee, role: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
              />
              <select
                value={newEmployee.department || 'Sales / Program Management'}
                onChange={(e) => setNewEmployee({ ...newEmployee, department: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
              >
                <option>Sales / Program Management</option>
                <option>Recruiting / Delivery</option>
                <option>Operations</option>
              </select>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddEmployee}
                className="flex-1 px-4 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowAddEmployee(false);
                  setNewEmployee({ department: 'Sales / Program Management' });
                }}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-900 font-medium rounded-full hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Note Modal */}
      {showAddNote && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold">Add 1 on 1 Note</h2>
              <button onClick={() => setShowAddNote(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Date</label>
                <input
                  type="date"
                  value={newNote.date || ''}
                  onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Wins</label>
                <textarea
                  value={newNote.wins || ''}
                  onChange={(e) => setNewNote({ ...newNote, wins: e.target.value })}
                  placeholder="What went well this week?"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl resize-none h-20 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Challenges</label>
                <textarea
                  value={newNote.issues || ''}
                  onChange={(e) => setNewNote({ ...newNote, issues: e.target.value })}
                  placeholder="What challenges did they face?"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl resize-none h-20 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Coaching</label>
                <textarea
                  value={newNote.coaching || ''}
                  onChange={(e) => setNewNote({ ...newNote, coaching: e.target.value })}
                  placeholder="What feedback or coaching did you provide?"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl resize-none h-20 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Action Items</label>
                <textarea
                  value={newNote.actionItems || ''}
                  onChange={(e) => setNewNote({ ...newNote, actionItems: e.target.value })}
                  placeholder="What are the next steps?"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl resize-none h-20 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddNote}
                className="flex-1 px-4 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                Save Note
              </button>
              <button
                onClick={() => {
                  setShowAddNote(false);
                  setNewNote({ date: new Date().toISOString().split('T')[0] });
                }}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-900 font-medium rounded-full hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Goal Modal */}
      {showAddGoal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
                e.preventDefault();
                handleAddGoal();
              }
            }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold">Add Goal</h2>
              <button onClick={() => setShowAddGoal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Goal Title</label>
                <input
                  type="text"
                  value={newGoal.title || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                  placeholder="e.g., Close 10 new deals this quarter"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={newGoal.description || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
                  placeholder="Additional details about this goal..."
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl resize-none h-24 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Status</label>
                <select
                  value={newGoal.status || 'Not Started'}
                  onChange={(e) => setNewGoal({ ...newGoal, status: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option>Not Started</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddGoal}
                className="flex-1 px-4 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                Add Goal
              </button>
              <button
                onClick={() => {
                  setShowAddGoal(false);
                  setNewGoal({ status: 'Not Started', progress: 0 });
                }}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-900 font-medium rounded-full hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Work Item Modal */}
      {showAddWork && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
                e.preventDefault();
                handleAddWork();
              }
            }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold">Add Work Item</h2>
              <button onClick={() => setShowAddWork(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Title</label>
                <input
                  type="text"
                  value={newWork.title || ''}
                  onChange={(e) => setNewWork({ ...newWork, title: e.target.value })}
                  placeholder="e.g., Complete Q2 sales report"
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Priority</label>
                <select
                  value={newWork.priority || 'Medium'}
                  onChange={(e) => setNewWork({ ...newWork, priority: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Notes</label>
                <textarea
                  value={newWork.notes || ''}
                  onChange={(e) => setNewWork({ ...newWork, notes: e.target.value })}
                  placeholder="Additional context or details..."
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl resize-none h-24 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddWork}
                className="flex-1 px-4 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                Add Work Item
              </button>
              <button
                onClick={() => {
                  setShowAddWork(false);
                  setNewWork({ priority: 'Medium', status: 'Not Started' });
                }}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-900 font-medium rounded-full hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}