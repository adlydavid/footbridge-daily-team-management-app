import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Employee {
  id: string;
  name: string;
  department: string;
}

interface Note {
  id: string;
  employeeId: string;
  date: string;
  wins?: string;
  issues?: string;
  coaching?: string;
  followUp?: string;
  nextSteps?: string;
  privateNotes?: string;
}

export default function OneOnOneNotes() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNote, setNewNote] = useState<Partial<Note>>({
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [empRes, notesRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/notes`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
      ]);

      if (empRes.ok) setEmployees(await empRes.json());
      if (notesRes.ok) {
        const notesData = await notesRes.json();
        setNotes(notesData.sort((a: Note, b: Note) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
        ));
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.employeeId) {
      alert('Please select an employee');
      return;
    }

    try {
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(newNote),
      });

      if (res.ok) {
        await fetchData();
        setShowAddModal(false);
        setNewNote({ date: new Date().toISOString().split('T')[0] });
      }
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  const filteredNotes = selectedEmployee
    ? notes.filter(n => n.employeeId === selectedEmployee)
    : notes;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">1:1 Notes</h1>
          <p className="text-gray-600 mt-1">Track one-on-one meetings with your team</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Note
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

      <div className="space-y-4">
        {filteredNotes.map(note => {
          const employee = employees.find(e => e.id === note.employeeId);
          return (
            <div key={note.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{employee?.name || 'Unknown'}</h3>
                  <p className="text-sm text-gray-600">{employee?.department}</p>
                </div>
                <span className="text-sm text-gray-600">{new Date(note.date).toLocaleDateString()}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {note.wins && (
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-semibold text-green-900 mb-2">Wins</h4>
                    <p className="text-sm text-gray-700">{note.wins}</p>
                  </div>
                )}
                {note.issues && (
                  <div className="p-4 bg-red-50 rounded-lg">
                    <h4 className="font-semibold text-red-900 mb-2">Issues</h4>
                    <p className="text-sm text-gray-700">{note.issues}</p>
                  </div>
                )}
                {note.coaching && (
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-900 mb-2">Coaching Notes</h4>
                    <p className="text-sm text-gray-700">{note.coaching}</p>
                  </div>
                )}
                {note.followUp && (
                  <div className="p-4 bg-yellow-50 rounded-lg">
                    <h4 className="font-semibold text-yellow-900 mb-2">Follow-up Items</h4>
                    <p className="text-sm text-gray-700">{note.followUp}</p>
                  </div>
                )}
                {note.nextSteps && (
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-semibold text-purple-900 mb-2">Next Steps</h4>
                    <p className="text-sm text-gray-700">{note.nextSteps}</p>
                  </div>
                )}
                {note.privateNotes && (
                  <div className="p-4 bg-gray-50 rounded-lg border-2 border-gray-300">
                    <h4 className="font-semibold text-gray-900 mb-2">Private Manager Notes</h4>
                    <p className="text-sm text-gray-700">{note.privateNotes}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {filteredNotes.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <p className="text-gray-500">No 1:1 notes found. Click "Add Note" to create one.</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full my-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Add 1:1 Note</h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewNote({ date: new Date().toISOString().split('T')[0] });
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
                  value={newNote.employeeId || ''}
                  onChange={(e) => setNewNote({ ...newNote, employeeId: e.target.value })}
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={newNote.date || ''}
                  onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Wins</label>
                <textarea
                  value={newNote.wins || ''}
                  onChange={(e) => setNewNote({ ...newNote, wins: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                  placeholder="What went well this week?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Issues</label>
                <textarea
                  value={newNote.issues || ''}
                  onChange={(e) => setNewNote({ ...newNote, issues: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                  placeholder="Any challenges or blockers?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Coaching Notes</label>
                <textarea
                  value={newNote.coaching || ''}
                  onChange={(e) => setNewNote({ ...newNote, coaching: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                  placeholder="Areas for development or feedback"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Items</label>
                <textarea
                  value={newNote.followUp || ''}
                  onChange={(e) => setNewNote({ ...newNote, followUp: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={2}
                  placeholder="Action items to follow up on"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Next Steps</label>
                <textarea
                  value={newNote.nextSteps || ''}
                  onChange={(e) => setNewNote({ ...newNote, nextSteps: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={2}
                  placeholder="What should happen next?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Private Manager Notes</label>
                <textarea
                  value={newNote.privateNotes || ''}
                  onChange={(e) => setNewNote({ ...newNote, privateNotes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={2}
                  placeholder="Private notes for manager only"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddNote}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Save Note
              </button>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewNote({ date: new Date().toISOString().split('T')[0] });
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
