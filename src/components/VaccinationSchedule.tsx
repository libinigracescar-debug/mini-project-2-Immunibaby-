import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Vaccination, Baby, SmartScheduleItem } from '../types';
import { CheckCircle, Clock, Calendar, ChevronLeft, Info } from 'lucide-react';
import { format } from 'date-fns';
import { cn, formatDateOnly } from '../lib/utils';

export default function VaccinationSchedule({ babyId, onBack }: { babyId: number, onBack: () => void }) {
  const { token } = useAuth();
  const [vaccines, setVaccines] = useState<Vaccination[]>([]);
  const [smartSchedule, setSmartSchedule] = useState<SmartScheduleItem[]>([]);
  const [baby, setBaby] = useState<Baby | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vaccinesRes, babiesRes, smartRes] = await Promise.all([
          fetch(`/api/vaccinations/${babyId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/babies', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/smart-schedule/${babyId}`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        const [vaccinesData, babiesData, smartData] = await Promise.all([
          vaccinesRes.ok ? vaccinesRes.json() : [],
          babiesRes.ok ? babiesRes.json() : [],
          smartRes.ok ? smartRes.json() : []
        ]);

        if (vaccinesRes.ok) setVaccines(vaccinesData);
        if (babiesRes.ok) setBaby((babiesData as Baby[]).find((b: Baby) => b.id === babyId));
        if (smartRes.ok) setSmartSchedule(smartData);
      } catch (error) {
        console.error('Error fetching schedule:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [babyId, token]);

  const toggleStatus = async (vaccine: Vaccination) => {
    const newStatus = vaccine.status === 'Pending' ? 'Completed' : 'Pending';
    const completedDate = newStatus === 'Completed' ? format(new Date(), 'yyyy-MM-dd') : null;
    try {
      const res = await fetch(`/api/vaccinations/${vaccine.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        setVaccines(vaccines.map(v => v.id === vaccine.id ? { ...v, status: newStatus, completed_date: completedDate } : v));
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full">Loading...</div>;

  const completedCount = vaccines.filter(v => v.status === 'Completed').length;
  const progress = Math.round((completedCount / vaccines.length) * 100);
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-700 mb-2"
          >
            <ChevronLeft size={16} />
            Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{baby?.name}'s Schedule</h1>
          <p className="text-gray-500 mt-1">Track and manage upcoming vaccinations.</p>
        </div>

        <div className="bg-white px-6 py-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-6">
          <div className="relative w-16 h-16">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="4"
                fill="transparent"
                className="text-gray-100"
              />
              <circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="4"
                fill="transparent"
                strokeDasharray={175.9}
                strokeDashoffset={175.9 - (175.9 * progress) / 100}
                className="text-purple-500 transition-all duration-1000"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-700">
              {progress}%
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-500">Overall Progress</p>
            <p className="text-lg font-bold text-gray-900">{completedCount} of {vaccines.length} Done</p>
          </div>
        </div>
      </header>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Smart Catch-up Plan</h2>
          <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-3 py-1 rounded-full">Demo logic</span>
        </div>
        {smartSchedule.length === 0 ? (
          <p className="text-gray-500">All caught up. No pending vaccines.</p>
        ) : (
          <div className="space-y-3">
            {smartSchedule.map((item) => {
              const isOverdue = item.overdue ?? (item.due_date < todayStr);
              const reasonText = item.reason || (isOverdue ? 'Overdue - catch-up window recalculated' : 'On schedule');
              return (
              <div key={item.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-gray-50 rounded-2xl">
                <div>
                  <p className="font-bold text-gray-900">{item.vaccine_name}</p>
                  <p className="text-xs text-gray-500">Original due: {formatDateOnly(item.due_date, 'MMM d, yyyy')}</p>
                  <p className="text-xs text-gray-500">{reasonText}</p>
                </div>
                <div className="text-sm text-gray-700">
                  <p className="font-semibold">Recommended: {formatDateOnly(item.recommended_date, 'MMM d, yyyy')}</p>
                  <p className="text-xs text-gray-500">
                    Window: {formatDateOnly(item.earliest_date, 'MMM d, yyyy')} - {formatDateOnly(item.latest_date, 'MMM d, yyyy')}
                  </p>
                </div>
                {isOverdue && (
                  <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded-full">Overdue</span>
                )}
              </div>
            )})}
          </div>
        )}
        <p className="text-xs text-gray-400 mt-4">
          Auto-calculated windows are guidance only. Please consult your pediatrician for exact timing.
        </p>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-bottom border-gray-100">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Vaccine Name</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {vaccines.map((vaccine) => (
                <tr key={vaccine.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        vaccine.status === 'Completed' ? "bg-purple-400" : "bg-amber-500"
                      )} />
                      <span className="font-medium text-gray-900">{vaccine.vaccine_name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar size={14} />
                      {vaccine.status === 'Completed' && vaccine.completed_date
                        ? formatDateOnly(vaccine.completed_date, 'MMM d, yyyy')
                        : formatDateOnly(vaccine.due_date, 'MMM d, yyyy')}
                    </div>
                    <p className="text-[10px] uppercase font-bold text-gray-400 mt-1">
                      {vaccine.status === 'Completed' ? 'Completed On' : 'Due Date'}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold",
                      vaccine.status === 'Completed' 
                        ? "bg-purple-50 text-purple-500" 
                        : "bg-amber-100 text-amber-700"
                    )}>
                      {vaccine.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => toggleStatus(vaccine)}
                      className={cn(
                        "text-sm font-bold transition-colors",
                        vaccine.status === 'Completed' 
                          ? "text-gray-400 hover:text-gray-600" 
                          : "text-purple-500 hover:text-purple-500"
                      )}
                    >
                      {vaccine.status === 'Completed' ? 'Mark Pending' : 'Mark Completed'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex gap-4">
        <Info className="text-blue-600 shrink-0" />
        <div>
          <h4 className="font-bold text-blue-900">Vaccination Note</h4>
          <p className="text-sm text-blue-800 mt-1">
            The dates shown are recommended based on the birth date. Please consult with your pediatrician for the exact schedule as it may vary based on local guidelines and health conditions.
          </p>
        </div>
      </div>
    </div>
  );
}






