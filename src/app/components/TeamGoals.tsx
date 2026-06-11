import { useEffect, useState } from 'react';
import { Plus, X, Trash2 } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Goal {
  id: string;
  category: 'Delivery' | 'Sales' | 'Company';
  title: string;
  description?: string;
  status?: string;
  progress?: number;
  dueDate?: string;
}

export default function TeamGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newGoal, setNewGoal] = useState<Partial<Goal>>({
    category: 'Delivery',
    status: 'Not Started',
    progress: 0,
  });

  useEffect(() => {
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/team-goals`, {
        headers: { Authorization: `Bearer ${publicAnonKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        setGoals(data);
      }
    } catch (error) {
      console.error('Error fetching goals:', error);
    }
  };

  const handleAddGoal = async () => {
    if (!newGoal.title) {
      alert('Please enter a goal title');
      return;
    }

    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/team-goals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(newGoal),
      });

      if (res.ok) {
        await fetchGoals();
        setShowAddModal(false);
        setNewGoal({ category: 'Delivery', status: 'Not Started', progress: 0 });
      }
    } catch (error) {
      console.error('Error adding goal:', error);
    }
  };

  const updateGoalProgress = async (goalId: string, progress: number) => {
    try {
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/team-goals/${goalId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({ progress }),
      });
      await fetchGoals();
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const updateGoalStatus = async (goalId: string, status: string) => {
    try {
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/team-goals/${goalId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({ status }),
      });
      await fetchGoals();
    } catch (error) {
      console.error('Error updating goal:', error);
    }
  };

  const deleteGoal = async (goalId: string) => {
    if (!confirm('Are you sure you want to delete this goal?')) return;

    try {
      await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/team-goals/${goalId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${publicAnonKey}` },
      });
      await fetchGoals();
    } catch (error) {
      console.error('Error deleting goal:', error);
    }
  };

  const deliveryGoals = goals.filter(g => g.category === 'Delivery');
  const salesGoals = goals.filter(g => g.category === 'Sales');
  const companyGoals = goals.filter(g => g.category === 'Company');

  return (
    <div className="max-w-screen-2xl mx-auto px-12 py-16">
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-5xl font-semibold tracking-tight">Team Goals</h1>
          <p className="text-xl text-gray-500 mt-4">Delivery, Sales, and Company objectives</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-6 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800 transition-colors"
        >
          <Plus className="w-5 h-5 inline mr-2" />
          New Goal
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Delivery Column */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 text-purple-600">Delivery</h2>
          <div className="space-y-4">
            {deliveryGoals.map(goal => (
              <div key={goal.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 relative group">
                <button
                  onClick={() => deleteGoal(goal.id)}
                  className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="mb-4 pr-8">
                  <h3 className="font-semibold text-lg mb-2">{goal.title}</h3>
                  {goal.description && <p className="text-sm text-gray-600 mb-3">{goal.description}</p>}
                  {goal.dueDate && (
                    <p className="text-xs text-gray-500">Due: {new Date(goal.dueDate).toLocaleDateString()}</p>
                  )}
                </div>
                <select
                  value={goal.status || 'Not Started'}
                  onChange={(e) => updateGoalStatus(goal.id, e.target.value)}
                  className={`w-full mb-3 px-3 py-2 text-xs font-semibold rounded-full border-0 ${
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
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600">Progress</span>
                    <span className="text-sm font-semibold">{goal.progress || 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={goal.progress || 0}
                    onChange={(e) => updateGoalProgress(goal.id, parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-600"
                  />
                </div>
              </div>
            ))}
            {deliveryGoals.length === 0 && (
              <p className="text-gray-400 text-center py-8 text-sm">No delivery goals yet</p>
            )}
          </div>
        </div>

        {/* Sales Column */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 text-blue-600">Sales</h2>
          <div className="space-y-4">
            {salesGoals.map(goal => (
              <div key={goal.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 relative group">
                <button
                  onClick={() => deleteGoal(goal.id)}
                  className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="mb-4 pr-8">
                  <h3 className="font-semibold text-lg mb-2">{goal.title}</h3>
                  {goal.description && <p className="text-sm text-gray-600 mb-3">{goal.description}</p>}
                  {goal.dueDate && (
                    <p className="text-xs text-gray-500">Due: {new Date(goal.dueDate).toLocaleDateString()}</p>
                  )}
                </div>
                <select
                  value={goal.status || 'Not Started'}
                  onChange={(e) => updateGoalStatus(goal.id, e.target.value)}
                  className={`w-full mb-3 px-3 py-2 text-xs font-semibold rounded-full border-0 ${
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
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600">Progress</span>
                    <span className="text-sm font-semibold">{goal.progress || 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={goal.progress || 0}
                    onChange={(e) => updateGoalProgress(goal.id, parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600"
                  />
                </div>
              </div>
            ))}
            {salesGoals.length === 0 && (
              <p className="text-gray-400 text-center py-8 text-sm">No sales goals yet</p>
            )}
          </div>
        </div>

        {/* Company Column */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 text-green-600">Company</h2>
          <div className="space-y-4">
            {companyGoals.map(goal => (
              <div key={goal.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 relative group">
                <button
                  onClick={() => deleteGoal(goal.id)}
                  className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="mb-4 pr-8">
                  <h3 className="font-semibold text-lg mb-2">{goal.title}</h3>
                  {goal.description && <p className="text-sm text-gray-600 mb-3">{goal.description}</p>}
                  {goal.dueDate && (
                    <p className="text-xs text-gray-500">Due: {new Date(goal.dueDate).toLocaleDateString()}</p>
                  )}
                </div>
                <select
                  value={goal.status || 'Not Started'}
                  onChange={(e) => updateGoalStatus(goal.id, e.target.value)}
                  className={`w-full mb-3 px-3 py-2 text-xs font-semibold rounded-full border-0 ${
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
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600">Progress</span>
                    <span className="text-sm font-semibold">{goal.progress || 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={goal.progress || 0}
                    onChange={(e) => updateGoalProgress(goal.id, parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-green-600"
                  />
                </div>
              </div>
            ))}
            {companyGoals.length === 0 && (
              <p className="text-gray-400 text-center py-8 text-sm">No company goals yet</p>
            )}
          </div>
        </div>
      </div>

      {showAddModal && (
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
              <h2 className="text-2xl font-semibold">New Team Goal</h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewGoal({ category: 'Delivery', status: 'Not Started', progress: 0 });
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Category</label>
                <select
                  value={newGoal.category || 'Delivery'}
                  onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value as 'Delivery' | 'Sales' | 'Company' })}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option>Delivery</option>
                  <option>Sales</option>
                  <option>Company</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Goal Title</label>
                <input
                  type="text"
                  placeholder="e.g., Launch new product feature"
                  value={newGoal.title || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  placeholder="Additional details..."
                  value={newGoal.description || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl resize-none h-24 focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Due Date</label>
                <input
                  type="date"
                  value={newGoal.dueDate || ''}
                  onChange={(e) => setNewGoal({ ...newGoal, dueDate: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddGoal}
                className="flex-1 px-4 py-3 bg-black text-white font-medium rounded-full hover:bg-gray-800 transition-colors"
              >
                Create Goal
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewGoal({ category: 'Delivery', status: 'Not Started', progress: 0 });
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