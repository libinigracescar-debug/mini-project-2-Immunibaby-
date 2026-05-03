import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Appointment } from '../types';
import { Stethoscope, Plus, Calendar, Clock, MapPin, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export default function Appointments({ babyId }: { babyId: number }) {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    doctorName: '',
    date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    purpose: ''
  });

  useEffect(() => {
    fetchAppointments();
  }, [babyId, token]);

  const fetchAppointments = async () => {
    try {
      const res = await fetch(`/api/appointments/${babyId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setAppointments(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...formData, babyId })
      });
      if (res.ok) {
        setShowForm(false);
        fetchAppointments();
        setFormData({ doctorName: '', date: format(new Date(), "yyyy-MM-dd'T'HH:mm"), purpose: '' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) fetchAppointments();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Doctor Appointments</h1>
          <p className="text-gray-500 mt-1">Schedule and manage visits to the pediatrician.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-400 text-white rounded-xl font-bold hover:bg-purple-500 transition-all"
        >
          <Plus size={20} />
          New Appointment
        </button>
      </header>

      {showForm && (
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Doctor's Name</label>
              <input 
                type="text" 
                required
                value={formData.doctorName}
                onChange={e => setFormData({...formData, doctorName: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
                placeholder="Dr. Smith"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Date & Time</label>
              <input 
                type="datetime-local" 
                required
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
            <div className="md:col-span-2 space-y-2">
              <label className="text-sm font-bold text-gray-700">Purpose of Visit</label>
              <input 
                type="text" 
                required
                value={formData.purpose}
                onChange={e => setFormData({...formData, purpose: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
                placeholder="e.g., Routine Checkup, Vaccination"
              />
            </div>
            <div className="md:col-span-2 flex gap-4">
              <button type="submit" className="flex-1 bg-purple-400 text-white py-3 rounded-xl font-bold hover:bg-purple-500">Schedule Appointment</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-8 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {appointments.length > 0 ? (
          appointments.map(app => (
            <div key={app.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <div className={cn(
                  "p-4 rounded-2xl",
                  app.status === 'Scheduled' ? "bg-blue-50 text-blue-600" : 
                  app.status === 'Completed' ? "bg-purple-50 text-purple-500" : "bg-red-50 text-red-600"
                )}>
                  <Stethoscope size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{app.doctor_name}</h3>
                  <p className="text-gray-500 flex items-center gap-2 mt-1">
                    <Clock size={14} />
                    {format(new Date(app.date), 'MMMM d, yyyy - h:mm a')}
                  </p>
                  <p className="text-sm font-medium text-purple-500 mt-2">{app.purpose}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {app.status === 'Scheduled' && (
                  <>
                    <button 
                      onClick={() => updateStatus(app.id, 'Completed')}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-500 rounded-xl text-sm font-bold hover:bg-purple-50 transition-colors"
                    >
                      <CheckCircle size={18} />
                      Mark Done
                    </button>
                    <button 
                      onClick={() => updateStatus(app.id, 'Cancelled')}
                      className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-bold hover:bg-red-100 transition-colors"
                    >
                      <XCircle size={18} />
                      Cancel
                    </button>
                  </>
                )}
                {app.status !== 'Scheduled' && (
                  <span className={cn(
                    "px-4 py-2 rounded-xl text-sm font-bold",
                    app.status === 'Completed' ? "bg-purple-50 text-purple-500" : "bg-red-100 text-red-700"
                  )}>
                    {app.status}
                  </span>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center">
            <Stethoscope size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-xl font-bold text-gray-900">No appointments scheduled</h3>
            <p className="text-gray-500 mt-2">Keep track of your pediatric visits here.</p>
          </div>
        )}
      </div>
    </div>
  );
}






