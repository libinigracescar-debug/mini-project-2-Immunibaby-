import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Milestone } from '../types';
import { Trophy, Star, Plus, Calendar, CheckCircle2, Circle } from 'lucide-react';
import { format } from 'date-fns';
import { cn, formatDateOnly } from '../lib/utils';

export default function Milestones({ babyId }: { babyId: number }) {
  const { token } = useAuth();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Physical',
    date: format(new Date(), 'yyyy-MM-dd')
  });

  const categories = ['Physical', 'Cognitive', 'Social', 'Language'];

  useEffect(() => {
    fetchMilestones();
  }, [babyId, token]);

  const fetchMilestones = async () => {
    try {
      const res = await fetch(`/api/milestones/${babyId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setMilestones(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/milestones', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...formData, babyId, achieved: true })
      });
      if (res.ok) {
        setShowForm(false);
        fetchMilestones();
        setFormData({ title: '', category: 'Physical', date: format(new Date(), 'yyyy-MM-dd') });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleMilestone = async (m: Milestone) => {
    const newAchieved = m.achieved ? 0 : 1;
    const newDate = newAchieved ? format(new Date(), 'yyyy-MM-dd') : null;
    try {
      const res = await fetch(`/api/milestones/${m.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ achieved: newAchieved, date: newDate })
      });
      if (res.ok) fetchMilestones();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div>Loading...</div>;

  const achievedCount = milestones.filter(m => m.achieved).length;

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Developmental Milestones</h1>
          <p className="text-gray-500 mt-1">Celebrate every little victory in your baby's journey.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-400 text-white rounded-xl font-bold hover:bg-purple-500 transition-all"
        >
          <Plus size={20} />
          Add Milestone
        </button>
      </header>

      {showForm && (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Milestone Title</label>
              <input 
                type="text" 
                required
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
                placeholder="e.g., First Smile"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Category</label>
              <select 
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value})}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
              >
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-purple-400 text-white py-2 rounded-lg font-bold hover:bg-purple-500">Save</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg font-bold hover:bg-gray-200">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-gradient-to-br from-purple-200 via-pink-200 to-purple-200 p-8 rounded-3xl text-slate-900 text-center">
            <Trophy size={48} className="mx-auto mb-4 opacity-80" />
            <p className="text-4xl font-bold">{achievedCount}</p>
            <p className="text-sm opacity-80 mt-1 uppercase tracking-wider font-bold">Milestones Achieved</p>
          </div>
          
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h4 className="font-bold text-gray-900 mb-4">Categories</h4>
            <div className="space-y-3">
              {categories.map(cat => {
                const count = milestones.filter(m => m.category === cat && m.achieved).length;
                return (
                  <div key={cat} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{cat}</span>
                    <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs font-bold text-gray-700">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          {milestones.length > 0 ? (
            milestones.map(m => (
              <div 
                key={m.id} 
                onClick={() => toggleMilestone(m)}
                className={cn(
                  "p-5 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 group",
                  m.achieved 
                    ? "bg-white border-purple-50 shadow-sm" 
                    : "bg-gray-50 border-gray-200 opacity-60 grayscale hover:grayscale-0 hover:opacity-100"
                )}
              >
                <div className={cn(
                  "p-3 rounded-xl",
                  m.achieved ? "bg-purple-50 text-purple-500" : "bg-gray-200 text-gray-400"
                )}>
                  {m.achieved ? <Star size={24} fill="currentColor" /> : <Circle size={24} />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-gray-900">{m.title}</h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{m.category}</span>
                  </div>
                  {m.date && (
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                      <Calendar size={12} />
                      {formatDateOnly(m.date, 'MMM d, yyyy')}
                    </p>
                  )}
                  {m.achieved ? (
                    <p className="text-xs text-purple-500 font-bold mt-2 flex items-center gap-1">
                      <CheckCircle2 size={12} />
                      Completed
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 font-bold mt-2">Click to mark achieved</p>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-2 bg-gray-50 border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center">
              <Trophy size={48} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-bold text-gray-900">No milestones yet</h3>
              <p className="text-gray-500 mt-2">Start recording your baby's developmental milestones.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}






