import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Baby, Vaccination } from '../types';
import { Plus, Calendar, CheckCircle, Clock, Baby as BabyIcon, Trash2, Pencil } from 'lucide-react';
import { isBefore, addDays } from 'date-fns';
import { cn, formatDateOnly, parseDateOnly } from '../lib/utils';

export default function Dashboard({
  setActiveTab,
  setSelectedBabyId,
  selectedBabyId = null,
  hideStats = false,
  showAllReminders = false,
  defaultReminderFilter = 'upcoming'
}: {
  setActiveTab: (tab: string) => void;
  setSelectedBabyId: (id: number | null) => void;
  selectedBabyId?: number | null;
  hideStats?: boolean;
  showAllReminders?: boolean;
  defaultReminderFilter?: 'upcoming' | 'overdue';
}) {
  const { user, token } = useAuth();
  const [babies, setBabies] = useState<Baby[]>([]);
  const [reminders, setReminders] = useState<Vaccination[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [reminderFilter, setReminderFilter] = useState<'upcoming' | 'overdue'>(defaultReminderFilter);
  const [summary, setSummary] = useState<{ completed: number; upcoming: number; overdue: number } | null>(null);
  const [editingBaby, setEditingBaby] = useState<Baby | null>(null);
  const [editName, setEditName] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editSex, setEditSex] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [editPhotoChanged, setEditPhotoChanged] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const openEditModal = (baby: Baby) => {
    setEditingBaby(baby);
    setEditName(baby.name ?? '');
    setEditDob(baby.dob ?? '');
    setEditNotes(baby.notes ?? '');
    setEditSex(baby.sex ?? '');
    setEditPhoto(baby.photo_url ?? '');
    setEditPhotoChanged(false);
    setEditError('');
  };

  const handlePhotoFileChange = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditPhoto(reader.result);
        setEditPhotoChanged(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async () => {
    if (!editingBaby) return;
    const normalizedName = editName.trim();
    const normalizedDob = editDob.trim();
    if (!normalizedName) {
      setEditError('Please enter a name.');
      return;
    }
    if (!normalizedDob) {
      setEditError('Please select a date of birth.');
      return;
    }
    if (editSex !== 'female' && editSex !== 'male') {
      setEditError('Please select a sex.');
      return;
    }
    const normalizedNotes = editNotes.trim();
    const notesPayload = normalizedNotes ? normalizedNotes : null;
    const hasSexChange = editSex !== (editingBaby.sex ?? '');
    const photoPayload = editPhotoChanged
      ? (editPhoto.trim() ? editPhoto.trim() : null)
      : undefined;
    const payload: Record<string, any> = {};
    if (normalizedName !== (editingBaby.name ?? '')) payload.name = normalizedName;
    if (normalizedDob !== (editingBaby.dob ?? '')) payload.dob = normalizedDob;
    if ((editingBaby.notes ?? null) !== notesPayload) payload.notes = notesPayload;
    if (hasSexChange) payload.sex = editSex;
    if (photoPayload !== undefined) payload.photoUrl = photoPayload;
    if (Object.keys(payload).length === 0) {
      setEditingBaby(null);
      return;
    }
    setEditSaving(true);
    setEditError('');
    try {
      const res = await fetch(`/api/babies/${editingBaby.id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        setEditError('Failed to update baby profile.');
        return;
      }
      setBabies(prev =>
        prev.map(b =>
          b.id === editingBaby.id
            ? {
                ...b,
                name: normalizedName,
                dob: normalizedDob,
                notes: notesPayload ?? undefined,
                sex: editSex,
                ...(photoPayload !== undefined ? { photo_url: photoPayload } : {})
              }
            : b
        )
      );
      setEditingBaby(null);
    } catch (error) {
      console.error('Error updating baby profile:', error);
      setEditError('Failed to update baby profile.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteBaby = async (baby: Baby) => {
    const confirmed = window.confirm(
      `Delete ${baby.name}'s profile? This will remove all related records.`
    );
    if (!confirmed) return;

    setActionError('');
    try {
      setActionBusyId(baby.id);
      const res = await fetch(`/api/babies/${baby.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        setActionError('Failed to delete baby profile.');
        return;
      }

      setBabies(prev => prev.filter(b => b.id !== baby.id));
      if (selectedBabyId === baby.id) setSelectedBabyId(null);
    } catch (error) {
      console.error('Error deleting baby:', error);
      setActionError('Failed to delete baby profile.');
    } finally {
      setActionBusyId(null);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [babiesRes, remindersRes, summaryRes] = await Promise.all([
          fetch('/api/babies', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/reminders?type=${reminderFilter}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/dashboard/summary', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        
        if (babiesRes.ok) setBabies(await babiesRes.json());
        if (remindersRes.ok) setReminders(await remindersRes.json());
        if (summaryRes.ok) setSummary(await summaryRes.json());
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token, reminderFilter]);

  if (loading) return <div className="flex items-center justify-center h-full">Loading...</div>;

  return (
    <div className="space-y-8">
      {!hideStats && (
        <>
          <header>
            <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name}!</h1>
            <p className="text-gray-500 mt-1">Here's an overview of your baby's health and vaccinations.</p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Quick Stats */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <BabyIcon size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Babies Added</p>
                  <p className="text-2xl font-bold text-gray-900">{babies.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                  <Clock size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Upcoming Vaccines</p>
                  <p className="text-2xl font-bold text-gray-900">{summary?.upcoming ?? reminders.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-50 text-purple-500 rounded-xl">
                  <CheckCircle size={24} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Completed</p>
                  <p className="text-2xl font-bold text-gray-900">{summary?.completed ?? 0}</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <div className={cn("grid grid-cols-1 gap-8", !hideStats ? "lg:grid-cols-2" : "lg:grid-cols-3")}>
        {/* Baby Profiles */}
        <section className={cn(hideStats ? "lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-4")}>
          {!hideStats && (
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Baby Profiles</h2>
              <button 
                onClick={() => setActiveTab('add-baby')}
                className="flex items-center gap-2 text-sm font-medium text-purple-500 hover:text-purple-500"
              >
                <Plus size={18} />
                Add Baby
              </button>
            </div>
          )}

          {actionError && (
            <div className="bg-red-50 text-red-600 text-sm font-medium p-3 rounded-xl col-span-full">
              {actionError}
            </div>
          )}
          
          {babies.length === 0 ? (
            <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center col-span-full">
              <p className="text-gray-500">No baby profiles added yet.</p>
              <button 
                onClick={() => setActiveTab('add-baby')}
                className="mt-4 px-4 py-2 bg-purple-400 text-white rounded-lg hover:bg-purple-500 transition-colors"
              >
                Add Your First Baby
              </button>
            </div>
          ) : (
            babies.map((baby) => (
              <div 
                key={baby.id}
                onClick={() => {
                  setSelectedBabyId(baby.id);
                  setActiveTab('schedule');
                }}
                className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col gap-4 hover:border-purple-200 cursor-pointer transition-all group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <BabyIcon size={64} />
                </div>
                <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(baby);
                    }}
                    className={cn(
                      "p-2 rounded-lg bg-white/90 border border-gray-100 text-gray-600 hover:text-purple-600 hover:border-purple-200 transition-colors",
                      actionBusyId === baby.id ? "opacity-50 pointer-events-none" : ""
                    )}
                    title="Edit baby profile"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteBaby(baby);
                    }}
                    className={cn(
                      "p-2 rounded-lg bg-white/90 border border-gray-100 text-gray-600 hover:text-red-600 hover:border-red-200 transition-colors",
                      actionBusyId === baby.id ? "opacity-50 pointer-events-none" : ""
                    )}
                    title="Delete baby profile"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-purple-50 rounded-2xl overflow-hidden flex items-center justify-center">
                    {baby.photo_url ? (
                      <img src={baby.photo_url} alt={`${baby.name} profile`} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-purple-500 font-bold text-2xl">{baby.name[0]}</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-gray-900">{baby.name}</h3>
                    <p className="text-sm text-gray-500">Born: {formatDateOnly(baby.dob, 'MMM d, yyyy')}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button 
                    onClick={(e) => { e.stopPropagation(); setSelectedBabyId(baby.id); setActiveTab('growth'); }}
                    className="text-xs font-bold py-2 bg-gray-50 text-gray-600 rounded-xl hover:bg-purple-50 hover:text-purple-500 transition-colors"
                  >
                    Growth
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setSelectedBabyId(baby.id); setActiveTab('milestones'); }}
                    className="text-xs font-bold py-2 bg-gray-50 text-gray-600 rounded-xl hover:bg-purple-50 hover:text-purple-500 transition-colors"
                  >
                    Milestones
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {!hideStats && (
          /* Upcoming Reminders */
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-gray-900">Reminders</h2>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <button
                    onClick={() => setReminderFilter('upcoming')}
                    className={cn(
                      "px-3 py-1 rounded-full border",
                      reminderFilter === 'upcoming' ? "bg-purple-50 text-purple-500 border-purple-50" : "bg-white text-gray-500 border-gray-200"
                    )}
                  >
                    Upcoming ({summary?.upcoming ?? reminders.length})
                  </button>
                  <button
                    onClick={() => setReminderFilter('overdue')}
                    className={cn(
                      "px-3 py-1 rounded-full border",
                      reminderFilter === 'overdue' ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-white text-gray-500 border-gray-200"
                    )}
                  >
                    Overdue ({summary?.overdue ?? 0})
                  </button>
                </div>
              </div>
              {!showAllReminders && (
                <button 
                  onClick={() => setActiveTab('reminders')}
                  className="text-sm font-medium text-purple-500 hover:text-purple-500"
                >
                  View All
                </button>
              )}
            </div>

            <div className="space-y-4">
              {reminders.length === 0 ? (
                <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center">
                  <p className="text-gray-500">No {reminderFilter} vaccinations.</p>
                </div>
              ) : (
                (showAllReminders ? reminders : reminders.slice(0, 5)).map((reminder) => {
                  const dueDate = parseDateOnly(reminder.due_date);
                  const isSoon = dueDate ? isBefore(dueDate, addDays(new Date(), 7)) : false;
                  return (
                    <div 
                      key={reminder.id}
                      className={cn(
                        "bg-white p-4 rounded-2xl shadow-sm border flex items-center gap-4",
                        isSoon ? "border-amber-200 bg-amber-50/30" : "border-gray-100"
                      )}
                    >
                      <div className={cn(
                        "p-3 rounded-xl",
                        isSoon ? "bg-amber-100 text-amber-600" : "bg-blue-50 text-blue-600"
                      )}>
                        <Calendar size={20} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900">{reminder.vaccine_name}</h3>
                        <p className="text-sm text-gray-500">For {reminder.baby_name}</p>
                      </div>
                      <div className="text-right">
                        <p className={cn(
                          "text-sm font-bold",
                          isSoon ? "text-amber-600" : "text-gray-900"
                        )}>
                          {formatDateOnly(reminder.due_date, 'MMM d')}
                        </p>
                        <p className="text-xs text-gray-400">Due Date</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>
      {editingBaby && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveEdit();
            }}
            className="bg-white w-full max-w-md max-h-[calc(100vh-2rem)] rounded-3xl shadow-xl border border-gray-100 overflow-hidden flex flex-col"
          >
            <div className="p-6 pb-4 border-b border-gray-100 bg-white">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Edit Baby</h3>
                  <p className="text-sm text-gray-500 mt-1">Update profile details for {editingBaby.name}.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingBaby(null)}
                  className="text-sm font-semibold text-gray-500 hover:text-gray-700"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 pt-5 space-y-6">
              {editError && (
                <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm font-medium">
                  {editError}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4">
                <div className="w-28 h-28 rounded-3xl bg-purple-50 overflow-hidden flex items-center justify-center shrink-0">
                  {editPhoto ? (
                    <img src={editPhoto} alt={`${editingBaby.name} profile`} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-purple-400 font-bold text-2xl">{editingBaby.name[0]}</span>
                  )}
                </div>
                <div className="flex-1 space-y-3">
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-gray-700">Upload Photo</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoFileChange(e.target.files?.[0] ?? null)}
                      className="w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-purple-100 file:text-purple-700 file:font-semibold hover:file:bg-purple-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-gray-700">Or Paste Photo URL</label>
                    <input
                      type="url"
                      value={editPhoto}
                      onChange={(e) => {
                        setEditPhoto(e.target.value);
                        setEditPhotoChanged(true);
                      }}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent transition-all outline-none bg-white"
                      placeholder="https://example.com/baby-photo.jpg"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditPhoto('');
                      setEditPhotoChanged(true);
                    }}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-700"
                  >
                    Remove photo
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Baby Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent transition-all outline-none bg-white"
                    placeholder="Baby name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Date of Birth</label>
                  <input
                    type="date"
                    value={editDob}
                    onChange={(e) => setEditDob(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent transition-all outline-none bg-white"
                  />
                  <p className="text-xs text-gray-400">Updating DOB will refresh the vaccination dates.</p>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Sex</label>
                  <select
                    value={editSex}
                    onChange={(e) => setEditSex(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent transition-all outline-none bg-white"
                  >
                    <option value="" disabled>Select sex</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Notes</label>
                  <textarea
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent transition-all outline-none bg-white min-h-[90px]"
                    placeholder="Allergies, special care, etc."
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 bg-white p-4 sm:p-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
              <button
                type="button"
                onClick={() => setEditingBaby(null)}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-gray-100 text-gray-600 font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-purple-400 text-white font-semibold hover:bg-purple-500 disabled:opacity-50"
              >
                {editSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}






