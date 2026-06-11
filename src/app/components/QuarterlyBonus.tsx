import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Employee {
  id: string;
  name: string;
  department: string;
  role: string;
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
  targetCalls?: number;
  targetMeetings?: number;
  targetBcs?: number;
  targetMoats?: number;
  targetSubmissions?: number;
}

interface Goal {
  id: string;
  employeeId: string;
  status?: string;
  progress?: number;
}

export default function QuarterlyBonus() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selectedDept, setSelectedDept] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [empRes, kpisRes, goalsRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/kpis`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/goals`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
      ]);

      if (empRes.ok) setEmployees(await empRes.json());
      if (kpisRes.ok) setKpis(await kpisRes.json());
      if (goalsRes.ok) setGoals(await goalsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const calculateKpiCompletion = (emp: Employee) => {
    const currentWeek = new Date().toISOString().split('T')[0].slice(0, 7) + '-W' +
      Math.ceil((new Date().getDate() - new Date().getDay() + 1) / 7).toString().padStart(2, '0');

    const empKpis = kpis.find(k => k.employeeId === emp.id && k.week === currentWeek);
    if (!empKpis) return 0;

    if (emp.department === 'Sales / Program Management') {
      const callsPct = ((empKpis.calls || 0) / (empKpis.targetCalls || 500)) * 100;
      const meetingsPct = ((empKpis.meetings || 0) / (empKpis.targetMeetings || 10)) * 100;
      const bcsPct = ((empKpis.bcs || 0) / (empKpis.targetBcs || 25)) * 100;
      return Math.round((callsPct + meetingsPct + bcsPct) / 3);
    } else if (emp.department === 'Recruiting / Delivery') {
      const callsPct = ((empKpis.calls || 0) / (empKpis.targetCalls || 300)) * 100;
      const moatsPct = ((empKpis.moats || 0) / (empKpis.targetMoats || 25)) * 100;
      const subsPct = ((empKpis.submissions || 0) / (empKpis.targetSubmissions || 3)) * 100;
      return Math.round((callsPct + moatsPct + subsPct) / 3);
    }
    return 0;
  };

  const calculateGoalCompletion = (empId: string) => {
    const empGoals = goals.filter(g => g.employeeId === empId);
    if (empGoals.length === 0) return 0;

    const totalProgress = empGoals.reduce((sum, g) => sum + (g.progress || 0), 0);
    return Math.round(totalProgress / empGoals.length);
  };

  const getBonusStatus = (kpiPct: number, goalPct: number) => {
    const avg = (kpiPct + goalPct) / 2;
    if (avg >= 80) return { label: 'On Track', color: 'text-green-600', bg: 'bg-green-50', icon: TrendingUp };
    if (avg >= 50) return { label: 'At Risk', color: 'text-yellow-600', bg: 'bg-yellow-50', icon: Minus };
    return { label: 'Off Track', color: 'text-red-600', bg: 'bg-red-50', icon: TrendingDown };
  };

  const filteredEmployees = selectedDept === 'all'
    ? employees
    : employees.filter(e => e.department === selectedDept);

  const employeeData = filteredEmployees.map(emp => {
    const kpiPct = calculateKpiCompletion(emp);
    const goalPct = calculateGoalCompletion(emp.id);
    const status = getBonusStatus(kpiPct, goalPct);
    return { emp, kpiPct, goalPct, status };
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Quarterly Bonus Tracking</h1>
        <p className="text-gray-600 mt-1">Monitor bonus eligibility and performance metrics</p>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedDept('all')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedDept === 'all'
                ? 'bg-gray-900 text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
            }`}
          >
            All Departments
          </button>
          <button
            onClick={() => setSelectedDept('Sales / Program Management')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedDept === 'Sales / Program Management'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
            }`}
          >
            Sales / PM
          </button>
          <button
            onClick={() => setSelectedDept('Recruiting / Delivery')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedDept === 'Recruiting / Delivery'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
            }`}
          >
            Recruiting
          </button>
          <button
            onClick={() => setSelectedDept('Operations')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              selectedDept === 'Operations'
                ? 'bg-green-600 text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
            }`}
          >
            Operations
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employeeData.map(({ emp, kpiPct, goalPct, status }) => (
          <Link
            key={emp.id}
            to={`/employees/${emp.id}`}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900 text-lg">{emp.name}</h3>
                <p className="text-sm text-gray-600">{emp.role}</p>
                <p className="text-xs text-gray-500">{emp.department}</p>
              </div>
              <div className={`flex items-center gap-1 px-3 py-1 rounded-full ${status.bg} ${status.color}`}>
                <status.icon className="w-4 h-4" />
                <span className="text-xs font-semibold">{status.label}</span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-600">KPI Completion</span>
                  <span className="text-sm font-semibold text-gray-900">{kpiPct}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      kpiPct >= 80 ? 'bg-green-600' :
                      kpiPct >= 50 ? 'bg-yellow-600' :
                      'bg-red-600'
                    }`}
                    style={{ width: `${Math.min(kpiPct, 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-600">Goal Completion</span>
                  <span className="text-sm font-semibold text-gray-900">{goalPct}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      goalPct >= 80 ? 'bg-green-600' :
                      goalPct >= 50 ? 'bg-yellow-600' :
                      'bg-red-600'
                    }`}
                    style={{ width: `${Math.min(goalPct, 100)}%` }}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                  <span className="text-lg font-bold text-gray-900">
                    {Math.round((kpiPct + goalPct) / 2)}%
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {employeeData.length === 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <p className="text-gray-500">No employees found in this department.</p>
        </div>
      )}
    </div>
  );
}
