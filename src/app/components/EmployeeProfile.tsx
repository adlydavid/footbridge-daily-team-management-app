import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import { ArrowLeft, Edit2, Save, X } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  manager?: string;
  startDate?: string;
  status?: string;
  strengths?: string;
  areasToImprove?: string;
  managerComments?: string;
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

interface Note {
  id: string;
  employeeId: string;
  date: string;
  wins?: string;
  issues?: string;
  coaching?: string;
  followUp?: string;
}

interface Goal {
  id: string;
  employeeId: string;
  title: string;
  description?: string;
  dueDate?: string;
  status?: string;
  progress?: number;
}

export default function EmployeeProfile() {
  const { id } = useParams();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editedEmployee, setEditedEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    if (id) {
      fetchEmployeeData();
    }
  }, [id]);

  const fetchEmployeeData = async () => {
    try {
      const [empRes, kpisRes, notesRes, goalsRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees/${id}`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/kpis`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/notes`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/goals`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
      ]);

      if (empRes.ok) {
        const empData = await empRes.json();
        setEmployee(empData);
        setEditedEmployee(empData);
      }
      if (kpisRes.ok) {
        const kpisData = await kpisRes.json();
        setKpis(kpisData.filter((k: KPI) => k.employeeId === id));
      }
      if (notesRes.ok) {
        const notesData = await notesRes.json();
        setNotes(notesData.filter((n: Note) => n.employeeId === id).sort((a: Note, b: Note) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
        ));
      }
      if (goalsRes.ok) {
        const goalsData = await goalsRes.json();
        setGoals(goalsData.filter((g: Goal) => g.employeeId === id));
      }
    } catch (error) {
      console.error('Error fetching employee data:', error);
    }
  };

  const handleSave = async () => {
    if (!editedEmployee || !id) return;

    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(editedEmployee),
      });

      if (res.ok) {
        const updated = await res.json();
        setEmployee(updated);
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Error updating employee:', error);
    }
  };

  if (!employee) {
    return (
      <div className="p-8">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  const currentWeek = new Date().toISOString().split('T')[0].slice(0, 7) + '-W' +
    Math.ceil((new Date().getDate() - new Date().getDay() + 1) / 7).toString().padStart(2, '0');
  const currentKPIs = kpis.find(k => k.week === currentWeek);

  const bonusProgress = () => {
    if (!currentKPIs) return 0;
    if (employee.department === 'Sales / Program Management') {
      const callsPct = ((currentKPIs.calls || 0) / (currentKPIs.targetCalls || 500)) * 100;
      const meetingsPct = ((currentKPIs.meetings || 0) / (currentKPIs.targetMeetings || 10)) * 100;
      const bcsPct = ((currentKPIs.bcs || 0) / (currentKPIs.targetBcs || 25)) * 100;
      return Math.round((callsPct + meetingsPct + bcsPct) / 3);
    } else if (employee.department === 'Recruiting / Delivery') {
      const callsPct = ((currentKPIs.calls || 0) / (currentKPIs.targetCalls || 300)) * 100;
      const moatsPct = ((currentKPIs.moats || 0) / (currentKPIs.targetMoats || 25)) * 100;
      const subsPct = ((currentKPIs.submissions || 0) / (currentKPIs.targetSubmissions || 3)) * 100;
      return Math.round((callsPct + moatsPct + subsPct) / 3);
    }
    return 0;
  };

  const bonusStatus = () => {
    const progress = bonusProgress();
    if (progress >= 80) return { label: 'On Track', color: 'text-green-600 bg-green-50' };
    if (progress >= 50) return { label: 'At Risk', color: 'text-yellow-600 bg-yellow-50' };
    return { label: 'Off Track', color: 'text-red-600 bg-red-50' };
  };

  return (
    <div className="p-8">
      <div className="mb-6">
        <Link to="/employees" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Employees
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{employee.name}</h1>
            <p className="text-gray-600 mt-1">{employee.role} - {employee.department}</p>
          </div>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Edit2 className="w-4 h-4" />
              Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Save className="w-4 h-4" />
                Save
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditedEmployee(employee);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Employee Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Manager</p>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedEmployee?.manager || ''}
                    onChange={(e) => setEditedEmployee({ ...editedEmployee!, manager: e.target.value })}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                ) : (
                  <p className="font-medium text-gray-900">{employee.manager || 'Not assigned'}</p>
                )}
              </div>
              <div>
                <p className="text-sm text-gray-600">Start Date</p>
                {isEditing ? (
                  <input
                    type="date"
                    value={editedEmployee?.startDate || ''}
                    onChange={(e) => setEditedEmployee({ ...editedEmployee!, startDate: e.target.value })}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                ) : (
                  <p className="font-medium text-gray-900">
                    {employee.startDate ? new Date(employee.startDate).toLocaleDateString() : 'Not set'}
                  </p>
                )}
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                {isEditing ? (
                  <select
                    value={editedEmployee?.status || 'Active'}
                    onChange={(e) => setEditedEmployee({ ...editedEmployee!, status: e.target.value })}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                    <option>On Leave</option>
                  </select>
                ) : (
                  <span className={`inline-block px-3 py-1 rounded-full text-sm ${
                    employee.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {employee.status || 'Active'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Weekly KPIs</h2>
            {currentKPIs ? (
              <div className="space-y-3">
                {employee.department === 'Sales / Program Management' && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Calls</span>
                      <span className="font-semibold">{currentKPIs.calls || 0} / {currentKPIs.targetCalls || 500}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Meetings</span>
                      <span className="font-semibold">{currentKPIs.meetings || 0} / {currentKPIs.targetMeetings || 10}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">BCs</span>
                      <span className="font-semibold">{currentKPIs.bcs || 0} / {currentKPIs.targetBcs || 25}</span>
                    </div>
                  </>
                )}
                {employee.department === 'Recruiting / Delivery' && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Calls</span>
                      <span className="font-semibold">{currentKPIs.calls || 0} / {currentKPIs.targetCalls || 300}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">MOATs</span>
                      <span className="font-semibold">{currentKPIs.moats || 0} / {currentKPIs.targetMoats || 25}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Submissions</span>
                      <span className="font-semibold">{currentKPIs.submissions || 0} / {currentKPIs.targetSubmissions || 3}</span>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <p className="text-gray-500">No KPI data for this week</p>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Current Goals</h2>
            {goals.length > 0 ? (
              <div className="space-y-3">
                {goals.map(goal => (
                  <div key={goal.id} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-gray-900">{goal.title}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        goal.status === 'Completed' ? 'bg-green-100 text-green-700' :
                        goal.status === 'In Progress' ? 'bg-blue-100 text-blue-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {goal.status || 'Not Started'}
                      </span>
                    </div>
                    {goal.description && <p className="text-sm text-gray-600 mb-2">{goal.description}</p>}
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      {goal.dueDate && <span>Due: {new Date(goal.dueDate).toLocaleDateString()}</span>}
                      <span>Progress: {goal.progress || 0}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No goals assigned</p>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent 1:1 Notes</h2>
            {notes.length > 0 ? (
              <div className="space-y-4">
                {notes.slice(0, 3).map(note => (
                  <div key={note.id} className="p-4 border border-gray-200 rounded-lg">
                    <p className="text-sm text-gray-600 mb-2">{new Date(note.date).toLocaleDateString()}</p>
                    {note.wins && (
                      <div className="mb-2">
                        <p className="text-xs font-semibold text-green-700">Wins</p>
                        <p className="text-sm text-gray-900">{note.wins}</p>
                      </div>
                    )}
                    {note.issues && (
                      <div className="mb-2">
                        <p className="text-xs font-semibold text-red-700">Issues</p>
                        <p className="text-sm text-gray-900">{note.issues}</p>
                      </div>
                    )}
                    {note.coaching && (
                      <div className="mb-2">
                        <p className="text-xs font-semibold text-blue-700">Coaching</p>
                        <p className="text-sm text-gray-900">{note.coaching}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No 1:1 notes yet</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Quarterly Bonus</h2>
            <div className="text-center mb-4">
              <div className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${bonusStatus().color}`}>
                {bonusStatus().label}
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">KPI Completion</span>
                <span className="font-semibold">{bonusProgress()}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(bonusProgress(), 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Strengths</h2>
            {isEditing ? (
              <textarea
                value={editedEmployee?.strengths || ''}
                onChange={(e) => setEditedEmployee({ ...editedEmployee!, strengths: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
                rows={4}
              />
            ) : (
              <p className="text-gray-700">{employee.strengths || 'Not documented yet'}</p>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Areas to Improve</h2>
            {isEditing ? (
              <textarea
                value={editedEmployee?.areasToImprove || ''}
                onChange={(e) => setEditedEmployee({ ...editedEmployee!, areasToImprove: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
                rows={4}
              />
            ) : (
              <p className="text-gray-700">{employee.areasToImprove || 'Not documented yet'}</p>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Manager Comments</h2>
            {isEditing ? (
              <textarea
                value={editedEmployee?.managerComments || ''}
                onChange={(e) => setEditedEmployee({ ...editedEmployee!, managerComments: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
                rows={4}
              />
            ) : (
              <p className="text-gray-700">{employee.managerComments || 'No comments yet'}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
