import { useState } from 'react';
import { Database } from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

export default function SeedData() {
  const [isSeeding, setIsSeeding] = useState(false);
  const [showButton, setShowButton] = useState(true);

  const seedDatabase = async () => {
    setIsSeeding(true);

    try {
      const sampleEmployees = [
        { name: 'Sarah Johnson', role: 'Sales Manager', department: 'Sales / Program Management', manager: 'Executive Team', startDate: '2024-01-15', status: 'Active', strengths: 'Excellent at building client relationships, strong closer', areasToImprove: 'Could improve pipeline forecasting accuracy' },
        { name: 'Mike Chen', role: 'Program Manager', department: 'Sales / Program Management', manager: 'Sarah Johnson', startDate: '2024-03-01', status: 'Active', strengths: 'Great at managing complex projects', areasToImprove: 'Sometimes overcommits on timelines' },
        { name: 'Emily Rodriguez', role: 'Sales Rep', department: 'Sales / Program Management', manager: 'Sarah Johnson', startDate: '2024-06-10', status: 'Active' },
        { name: 'David Kim', role: 'Recruiting Lead', department: 'Recruiting / Delivery', manager: 'Executive Team', startDate: '2023-11-20', status: 'Active', strengths: 'Exceptional at identifying top talent', areasToImprove: 'Needs to delegate more to team' },
        { name: 'Jessica Martinez', role: 'Recruiter', department: 'Recruiting / Delivery', manager: 'David Kim', startDate: '2024-02-14', status: 'Active' },
        { name: 'Chris Taylor', role: 'Delivery Manager', department: 'Recruiting / Delivery', manager: 'David Kim', startDate: '2024-04-01', status: 'Active' },
        { name: 'Amanda Lee', role: 'Operations Manager', department: 'Operations', manager: 'Executive Team', startDate: '2023-09-01', status: 'Active', strengths: 'Highly organized, process-oriented', areasToImprove: 'Could be more flexible with changing priorities' },
        { name: 'Tom Wilson', role: 'Operations Specialist', department: 'Operations', manager: 'Amanda Lee', startDate: '2024-05-15', status: 'Active' },
      ];

      for (const emp of sampleEmployees) {
        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${publicAnonKey}` },
          body: JSON.stringify(emp),
        });
      }

      const employeesRes = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/employees`, {
        headers: { Authorization: `Bearer ${publicAnonKey}` },
      });
      const employees = await employeesRes.json();

      const currentWeek = new Date().toISOString().split('T')[0].slice(0, 7) + '-W' +
        Math.ceil((new Date().getDate() - new Date().getDay() + 1) / 7).toString().padStart(2, '0');

      for (const emp of employees) {
        if (emp.department === 'Sales / Program Management') {
          await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/kpis`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${publicAnonKey}` },
            body: JSON.stringify({
              employeeId: emp.id,
              week: currentWeek,
              calls: Math.floor(Math.random() * 600),
              meetings: Math.floor(Math.random() * 15),
              bcs: Math.floor(Math.random() * 30),
              targetCalls: 500,
              targetMeetings: 10,
              targetBcs: 25,
            }),
          });
        } else if (emp.department === 'Recruiting / Delivery') {
          await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/kpis`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${publicAnonKey}` },
            body: JSON.stringify({
              employeeId: emp.id,
              week: currentWeek,
              calls: Math.floor(Math.random() * 400),
              moats: Math.floor(Math.random() * 30),
              submissions: Math.floor(Math.random() * 5),
              targetCalls: 300,
              targetMoats: 25,
              targetSubmissions: 3,
            }),
          });
        }

        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${publicAnonKey}` },
          body: JSON.stringify({
            employeeId: emp.id,
            date: new Date().toISOString().split('T')[0],
            wins: 'Closed major deal with enterprise client',
            issues: 'Facing some challenges with pipeline velocity',
            coaching: 'Work on improving follow-up cadence',
            followUp: 'Check in next week on new leads',
            nextSteps: 'Schedule training on new CRM features',
          }),
        });

        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/goals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${publicAnonKey}` },
          body: JSON.stringify({
            employeeId: emp.id,
            title: 'Q2 Revenue Target',
            description: 'Achieve 120% of quarterly revenue goal',
            dueDate: '2026-06-30',
            status: 'In Progress',
            progress: Math.floor(Math.random() * 100),
            managerNotes: 'Strong performance so far, keep up the momentum',
          }),
        });

        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-cdccf443/work`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${publicAnonKey}` },
          body: JSON.stringify({
            employeeId: emp.id,
            title: emp.department === 'Operations' ? 'Implement new reporting system' : 'Complete client proposal',
            priority: ['High', 'Medium', 'Low'][Math.floor(Math.random() * 3)],
            status: ['Not Started', 'In Progress', 'Completed'][Math.floor(Math.random() * 3)],
            dueDate: '2026-06-15',
            notes: 'High priority task for this quarter',
          }),
        });
      }

      alert('Sample data loaded successfully!');
      setShowButton(false);
    } catch (error) {
      console.error('Error seeding data:', error);
      alert('Error seeding data. Check console for details.');
    } finally {
      setIsSeeding(false);
    }
  };

  if (!showButton) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <button
        onClick={seedDatabase}
        disabled={isSeeding}
        className="flex items-center gap-2 px-5 py-3 bg-black text-white rounded-full shadow-lg hover:bg-gray-800 transition-all disabled:opacity-50 text-sm font-medium"
      >
        <Database className="w-4 h-4" />
        {isSeeding ? 'Loading...' : 'Load Sample Data'}
      </button>
    </div>
  );
}
