import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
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
  status: string;
  dueDate?: string;
}

export default function Operations() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);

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

  const opsEmployees = employees.filter(e => e.department === 'Operations');
  const opsWork = workItems.filter(w => {
    const emp = employees.find(e => e.id === w.employeeId);
    return emp?.department === 'Operations';
  });

  const completedProjects = opsWork.filter(w => w.status === 'Completed').length;
  const inProgressProjects = opsWork.filter(w => w.status === 'In Progress').length;
  const blockedProjects = opsWork.filter(w => w.status === 'Blocked').length;

  const projectsByEmployee = opsEmployees.map(emp => {
    const empWork = opsWork.filter(w => w.employeeId === emp.id);
    const completed = empWork.filter(w => w.status === 'Completed').length;
    const inProgress = empWork.filter(w => w.status === 'In Progress').length;
    const blocked = empWork.filter(w => w.status === 'Blocked').length;
    return { emp, completed, inProgress, blocked, total: empWork.length };
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Operations</h1>
        <p className="text-gray-600 mt-1">Track operational metrics and project status</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle2 className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Completed Projects</p>
              <p className="text-2xl font-bold text-gray-900">{completedProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-gray-900">{inProgressProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Blocked</p>
              <p className="text-2xl font-bold text-gray-900">{blockedProjects}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Team Performance</h2>
        {projectsByEmployee.length > 0 ? (
          <div className="space-y-4">
            {projectsByEmployee.map(({ emp, completed, inProgress, blocked, total }) => (
              <div key={emp.id} className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{emp.name}</h3>
                    <p className="text-sm text-gray-600">Total Projects: {total}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-700">{completed}</p>
                    <p className="text-xs text-gray-600">Completed</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-700">{inProgress}</p>
                    <p className="text-xs text-gray-600">In Progress</p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <p className="text-2xl font-bold text-red-700">{blocked}</p>
                    <p className="text-xs text-gray-600">Blocked</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">No operations team members found.</p>
            <p className="text-sm text-gray-400 mt-2">Add employees to the Operations department to track their projects.</p>
          </div>
        )}
      </div>

      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">Operations Metrics</h3>
        <p className="text-sm text-blue-700 mb-4">
          Operations tracks custom task-based goals and project completion metrics. Use the Active Work page to manage
          specific projects and tasks for each team member.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="font-medium text-blue-900">Response Time</p>
            <p className="text-blue-700">Track internal support ticket response times</p>
          </div>
          <div>
            <p className="font-medium text-blue-900">Project Delivery</p>
            <p className="text-blue-700">Monitor on-time project completion rates</p>
          </div>
          <div>
            <p className="font-medium text-blue-900">Internal Support</p>
            <p className="text-blue-700">Measure quality of internal team support</p>
          </div>
        </div>
      </div>
    </div>
  );
}
