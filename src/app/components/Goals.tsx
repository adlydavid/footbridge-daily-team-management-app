import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Employee {
  id: string;
  name: string;
  department: string;
}

interface Goal {
  id: string;
  employeeId: string;
  title: string;
  description?: string;
  dueDate?: string;
  status?: string;
  progress?: number;
  managerNotes?: string;
}

export default function Goals() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newGoal, setNewGoal] = useState<Partial<Goal>>({
    status: 'Not Started',
    progress: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [empRes, goalsRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/goals`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
      ]);

      if (empRes.ok) setEmployees(await empRes.json());
      if (goalsRes.ok) setGoals(await goalsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleAddGoal = async () => {
    if (!newGoal.employeeId || !newGoal.title) {
      alert('Please select an employee and enter a goal title');
      return;
    }

    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/goals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(newGoal),
      });

      if (res.ok) {
        await fetchData();
        setShowAddModal(false);
        setNewGoal({ status: 'Not Started', progress: 0 });
      }
    } catch (error) {
      console.error('Error adding goal:', error);
    }
  };

  const handleUpdateGoal = async (goalId: string, updates: Partial<Goal>) => {
    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/goals/${goalId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(updates),
      });

      if (res.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (!confirm('Are you sure you want to delete this goal?')) return;

    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/goals/${goalId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${publicAnonKey}` },
      });

      if (res.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Error deleting goal:', error);
    }
  };

  const filteredGoals = selectedEmployee
    ? goals.filter(g => g.employeeId === selectedEmployee)
    : goals;

  const groupedGoals = filteredGoals.reduce((acc, goal) => {
    const emp = employees.find(e => e.id === goal.employeeId);
    const empName = emp?.name || 'Unknown';
    if (!acc[empName]) acc[empName] = [];
    acc[empName].push(goal);
    return acc;
  }, {} as Record<string, Goal[]>);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Goals</h1>
          <p className="text-gray-600 mt-1">Track quarterly goals and progress</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Goal
        </button>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Employee</label>
        <select
          value={selectedEmployee}
          onChange={(e) => setSelectedEmployee(e.target.value)}
          className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Employees</option>
          {employees.map(emp => (
            <option key={emp.id} value={emp.id}>
              {emp.name} - {emp.department}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-6">
        {Object.entries(groupedGoals).map(([empName, empGoals]) => (
          <div key={empName} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">{empName}</h2>
            <div className="space-y-4">
              {empGoals.map(goal => (
                <div key={goal.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-lg">{goal.title}</h3>
                      {goal.description && (
                        <p className="text-sm text-gray-600 mt-1">{goal.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={goal.status || 'Not Started'}
                        onChange={(e) => handleUpdateGoal(goal.id, { status: e.target.value })}
                        className={`px-3 py-1 text-xs rounded-full border-0 font-semibold ${
                          goal.status === 'Completed' ? 'bg-green-100 text-green-700' :
                          goal.status === 'In Progress' ? 'bg-blue-100 text-blue-700' :
                          goal.status === 'On Hold' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}
                      >
                        <option>Not Started</option>
                        <option>In Progress</option>
                        <option>On Hold</option>
                        <option>Completed</option>
                      </select>
                      <button
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                    {goal.dueDate && (
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Due Date</p>
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(goal.dueDate).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Progress</p>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={goal.progress || 0}
                          onChange={(e) => handleUpdateGoal(goal.id, { progress: parseInt(e.target.value) })}
                          className="flex-1"
                        />
                        <span className="text-sm font-semibold text-gray-900 w-12">{goal.progress || 0}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${goal.progress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {goal.managerNotes && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs font-semibold text-gray-700 mb-1">Manager Notes</p>
                      <p className="text-sm text-gray-900">{goal.managerNotes}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {Object.keys(groupedGoals).length === 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <p className="text-gray-500">No goals found. Click "Add Goal" to create one.</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Add New Goal</h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewGoal({ status: 'Not Started', progress: 0 });
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select
                  value={newGoal.employeeId || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, employeeId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select an employee</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} - {emp.department}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Goal Title</label>
                <input
                  type="text"
                  value={newGoal.title || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Increase sales by 20%"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={newGoal.description || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                  placeholder="Additional details about this goal"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={newGoal.dueDate || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Manager Notes</label>
                <textarea
                  value={newGoal.managerNotes || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, managerNotes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={2}
                  placeholder="Private notes about this goal"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddGoal}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add Goal
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewGoal({ status: 'Not Started', progress: 0 });
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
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
