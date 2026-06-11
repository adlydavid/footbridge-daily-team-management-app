import { useEffect, useState } from 'react';
import { Plus, X, Edit2, Trash2 } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Employee {
  id: string;
  name: string;
  department: string;
}

interface WorkItem {
  id: string;
  employeeId: string;
  title: string;
  priority: string;
  dueDate?: string;
  status: string;
  notes?: string;
}

export default function ActiveWork() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWorkItem, setNewWorkItem] = useState<Partial<WorkItem>>({
    priority: 'Medium',
    status: 'Not Started',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [empRes, workRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/work`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
      ]);

      if (empRes.ok) setEmployees(await empRes.json());
      if (workRes.ok) setWorkItems(await workRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleAddWorkItem = async () => {
    if (!newWorkItem.employeeId || !newWorkItem.title) {
      alert('Please select an employee and enter a title');
      return;
    }

    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/work`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(newWorkItem),
      });

      if (res.ok) {
        await fetchData();
        setShowAddModal(false);
        setNewWorkItem({ priority: 'Medium', status: 'Not Started' });
      }
    } catch (error) {
      console.error('Error adding work item:', error);
    }
  };

  const handleUpdateStatus = async (itemId: string, status: string) => {
    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/work/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Error updating work item:', error);
    }
  };

  const handleDeleteWorkItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this work item?')) return;

    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/work/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${publicAnonKey}` },
      });

      if (res.ok) {
        await fetchData();
      }
    } catch (error) {
      console.error('Error deleting work item:', error);
    }
  };

  const statuses = ['Not Started', 'In Progress', 'Blocked', 'Completed'];

  const itemsByStatus = statuses.reduce((acc, status) => {
    acc[status] = workItems.filter(item => item.status === status);
    return acc;
  }, {} as Record<string, WorkItem[]>);

  const getPriorityColor = (priority: string) => {
    if (priority === 'High') return 'text-red-600 bg-red-50';
    if (priority === 'Medium') return 'text-yellow-600 bg-yellow-50';
    return 'text-blue-600 bg-blue-50';
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Active Work</h1>
          <p className="text-gray-600 mt-1">Track what everyone is working on</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Work Item
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statuses.map(status => (
          <div key={status} className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">{status}</h2>
              <span className="text-sm text-gray-600 bg-white px-2 py-1 rounded">
                {itemsByStatus[status].length}
              </span>
            </div>
            <div className="space-y-3">
              {itemsByStatus[status].map(item => {
                const employee = employees.find(e => e.id === item.employeeId);
                return (
                  <div key={item.id} className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-gray-900 text-sm flex-1">{item.title}</h3>
                      <button
                        onClick={() => handleDeleteWorkItem(item.id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs text-gray-600">{employee?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{employee?.department}</p>

                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${getPriorityColor(item.priority)}`}>
                          {item.priority}
                        </span>
                        {item.dueDate && (
                          <span className="text-xs text-gray-600">
                            Due: {new Date(item.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>

                      {item.notes && (
                        <p className="text-xs text-gray-600 mt-2">{item.notes}</p>
                      )}

                      <select
                        value={item.status}
                        onChange={(e) => handleUpdateStatus(item.id, e.target.value)}
                        className="w-full text-xs px-2 py-1 border border-gray-300 rounded mt-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {statuses.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Add Work Item</h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewWorkItem({ priority: 'Medium', status: 'Not Started' });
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
                  value={newWorkItem.employeeId || ''}
                  onChange={(e) => setNewWorkItem({ ...newWorkItem, employeeId: e.target.value })}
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  value={newWorkItem.title || ''}
                  onChange={(e) => setNewWorkItem({ ...newWorkItem, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Complete client proposal"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  value={newWorkItem.priority || 'Medium'}
                  onChange={(e) => setNewWorkItem({ ...newWorkItem, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={newWorkItem.status || 'Not Started'}
                  onChange={(e) => setNewWorkItem({ ...newWorkItem, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {statuses.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={newWorkItem.dueDate || ''}
                  onChange={(e) => setNewWorkItem({ ...newWorkItem, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={newWorkItem.notes || ''}
                  onChange={(e) => setNewWorkItem({ ...newWorkItem, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                  placeholder="Additional details"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddWorkItem}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add Work Item
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewWorkItem({ priority: 'Medium', status: 'Not Started' });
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
