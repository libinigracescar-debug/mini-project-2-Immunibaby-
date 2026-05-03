import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AddBaby from './components/AddBaby';
import VaccinationSchedule from './components/VaccinationSchedule';
import CareTips from './components/CareTips';
import GrowthTracker from './components/GrowthTracker';
import Milestones from './components/Milestones';
import Appointments from './components/Appointments';
import { LogIn, UserPlus, ShieldCheck, ArrowRight, Baby as BabyIcon, Bell, HeartPulse, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const { isAuthenticated, login, token, user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedBabyId, setSelectedBabyId] = useState<number | null>(null);
  const [isLogin, setIsLogin] = useState(true);
  
  // Auth Form State
  const [authData, setAuthData] = useState({ name: '', email: '', password: '', phoneNumber: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [phoneSaving, setPhoneSaving] = useState(false);

  useEffect(() => {
    setPhoneNumber(user?.phone_number ?? '');
  }, [user?.phone_number]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        login(data.token, data.user);
      } else {
        setAuthError(data.error || data.message || 'Authentication failed');
      }
    } catch (err) {
      setAuthError('Connection error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePhoneSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (!phoneNumber.trim()) {
      setPhoneError('Enter a phone number with country code, for example +919876543210.');
      return;
    }

    setPhoneError('');
    setPhoneSaving(true);

    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ phoneNumber })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPhoneError(data.error || 'Could not save phone number.');
        return;
      }
      updateUser(data.user);
    } catch (err) {
      setPhoneError('Could not save phone number.');
    } finally {
      setPhoneSaving(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-sky-50 flex flex-col lg:flex-row">
        {/* Hero Section */}
        <div className="lg:w-1/2 p-12 flex flex-col justify-center bg-gradient-to-br from-purple-200 via-pink-200 to-sky-200 text-slate-900">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-xl mx-auto lg:mx-0"
          >
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 bg-white/70 rounded-2xl flex items-center justify-center text-purple-500 shadow-sm">
                <BabyIcon size={26} />
              </div>
              <span className="text-3xl font-bold tracking-tight">ImmuniBaby</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Smart Care for Your Little One.
            </h1>
            <p className="text-xl opacity-90 mb-12 leading-relaxed">
              Never miss a vaccination again. Track your baby's health, manage schedules, and get timely reminders all in one place.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                { icon: Bell, text: "Smart Reminders" },
                { icon: BabyIcon, text: "Baby Profiles" },
                { icon: ShieldCheck, text: "Vaccine Tracker" },
                { icon: HeartPulse, text: "Health Tips" }
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 bg-white/60 p-4 rounded-2xl backdrop-blur-sm text-slate-700">
                  <item.icon className="text-purple-400" />
                  <span className="font-medium">{item.text}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Auth Form Section */}
        <div className="lg:w-1/2 p-8 lg:p-24 flex items-center justify-center bg-white">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md"
          >
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {isLogin ? 'Welcome Back' : 'Join ImmuniBaby'}
              </h2>
              <p className="text-gray-500">
                {isLogin ? 'Login to manage your baby\'s health' : 'Create an account to start tracking'}
              </p>
            </div>

            <form onSubmit={handleAuth} className="space-y-5">
              {authError && (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium">
                  {authError}
                </div>
              )}

              {!isLogin && (
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700">Full Name</label>
                  <input
                    required
                    type="text"
                    value={authData.name}
                    onChange={(e) => setAuthData({ ...authData, name: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent outline-none transition-all"
                    placeholder="John Doe"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-700">Email Address</label>
                <input
                  required
                  type="email"
                  value={authData.email}
                  onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                  className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent outline-none transition-all"
                  placeholder="name@example.com"
                />
              </div>

              {!isLogin && (
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700">Phone Number</label>
                  <input
                    type="tel"
                    value={authData.phoneNumber}
                    onChange={(e) => setAuthData({ ...authData, phoneNumber: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent outline-none transition-all"
                    placeholder="+91 9876543210"
                  />
                  <p className="text-xs text-gray-400">Used for SMS vaccination reminders.</p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-700">Password</label>
                <input
                  required
                  type="password"
                  value={authData.password}
                  onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                  className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-purple-200 focus:border-transparent outline-none transition-all"
                  placeholder="********"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-4 bg-purple-400 text-white rounded-xl font-bold hover:bg-purple-500 transition-all shadow-lg shadow-purple-100 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {authLoading ? 'Processing...' : (
                  <>
                    {isLogin ? 'Sign In' : 'Create Account'}
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 text-center">
              <button 
                onClick={() => setIsLogin(!isLogin)}
                className="text-purple-500 font-semibold hover:underline"
              >
                {isLogin ? 'Don\'t have an account? Sign up' : 'Already have an account? Log in'}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 flex">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 lg:ml-64 p-8 lg:p-12">
        <div className="max-w-6xl mx-auto">
          {!user?.phone_number && (
            <form
              onSubmit={handlePhoneSave}
              className="mb-8 rounded-3xl border border-amber-200 bg-amber-50/80 p-5 lg:p-6 shadow-sm"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Reminder Setup</p>
                  <h2 className="mt-2 text-2xl font-bold text-gray-900">Add a phone number for SMS vaccination alerts.</h2>
                  <p className="mt-2 text-sm text-gray-600">
                    Save your number in international format so ImmuniBaby can send vaccination reminders to your phone.
                  </p>
                </div>

                <div className="w-full lg:max-w-md">
                  <label className="text-sm font-semibold text-gray-700">Phone Number</label>
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm outline-none transition-all focus:border-amber-300 focus:ring-2 focus:ring-amber-100"
                      placeholder="+91 9876543210"
                    />
                    <button
                      type="submit"
                      disabled={phoneSaving}
                      className="rounded-2xl bg-amber-500 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
                    >
                      {phoneSaving ? 'Saving...' : 'Save Number'}
                    </button>
                  </div>
                  {phoneError && (
                    <p className="mt-2 text-sm font-medium text-red-600">{phoneError}</p>
                  )}
                </div>
              </div>
            </form>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard 
                  setActiveTab={setActiveTab} 
                  setSelectedBabyId={setSelectedBabyId} 
                  selectedBabyId={selectedBabyId}
                  showAllReminders={false}
                  defaultReminderFilter="upcoming"
                />
              )}
              {activeTab === 'add-baby' && (
                <AddBaby onBabyAdded={() => setActiveTab('dashboard')} />
              )}
              {activeTab === 'schedule' && selectedBabyId && (
                <VaccinationSchedule 
                  babyId={selectedBabyId} 
                  onBack={() => setActiveTab('dashboard')} 
                />
              )}
              {activeTab === 'reminders' && (
                <Dashboard 
                  setActiveTab={setActiveTab} 
                  setSelectedBabyId={setSelectedBabyId} 
                  selectedBabyId={selectedBabyId}
                  showAllReminders={true}
                  defaultReminderFilter="upcoming"
                />
              )}
              {activeTab === 'babies' && (
                <div className="space-y-8">
                  <header className="flex justify-between items-center">
                    <div>
                      <h1 className="text-3xl font-bold text-gray-900">My Babies</h1>
                      <p className="text-gray-500 mt-1">Manage all your baby profiles in one place.</p>
                    </div>
                    <button onClick={() => setActiveTab('add-baby')} className="flex items-center gap-2 px-4 py-2 bg-purple-400 text-white rounded-xl font-bold">
                      <PlusCircle size={20} />
                      Add New Baby
                    </button>
                  </header>
                  <Dashboard 
                    setActiveTab={setActiveTab} 
                    setSelectedBabyId={setSelectedBabyId} 
                    selectedBabyId={selectedBabyId}
                    hideStats={true}
                    showAllReminders={false}
                    defaultReminderFilter="upcoming"
                  />
                </div>
              )}
              {activeTab === 'tips' && <CareTips />}
              {activeTab === 'growth' && selectedBabyId && <GrowthTracker babyId={selectedBabyId} />}
              {activeTab === 'milestones' && selectedBabyId && <Milestones babyId={selectedBabyId} />}
              {activeTab === 'appointments' && selectedBabyId && <Appointments babyId={selectedBabyId} />}
              {(activeTab === 'growth' || activeTab === 'milestones' || activeTab === 'appointments') && !selectedBabyId && (
                <div className="text-center p-12 bg-white rounded-3xl shadow-sm border border-gray-100">
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Select a Baby Profile</h2>
                  <p className="text-gray-500 mb-8">Please select a baby from the dashboard or "My Babies" to view this section.</p>
                  <button onClick={() => setActiveTab('dashboard')} className="px-6 py-2 bg-purple-400 text-white rounded-xl font-bold">Go to Dashboard</button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}






