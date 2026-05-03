import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Baby, GrowthRecord } from '../types';
import { Heart, Plus, Trash2 } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { whoLHFA, whoWFA } from '../data/whoGrowth';
import { formatDateOnly, parseDateOnly } from '../lib/utils';

type StatusBadge = {
  label: 'Underweight' | 'Overweight' | 'Correct' | 'Short' | 'Tall';
  tone: string;
  badge: string;
};

type GrowthPoint = {
  ageMonths: number;
  value: number;
};

type ReferencePoint = {
  ageMonths: number;
  low: number;
  mid: number;
  high: number;
};

type LmsEntry = {
  month: number;
  L: number;
  M: number;
  S: number;
};

const getAgeMonths = (dob: string, date: string) => {
  const start = parseDateOnly(dob);
  const end = parseDateOnly(date);
  if (!start || !end) return null;
  const days = differenceInDays(end, start);
  return Math.max(0, days / 30.4375);
};

const getLmsForAge = (table: LmsEntry[], ageMonths: number) => {
  if (table.length === 0) return null;
  if (ageMonths < table[0].month || ageMonths > table[table.length - 1].month) return null;
  const lowerMonth = Math.floor(ageMonths);
  const upperMonth = Math.ceil(ageMonths);
  const lower = table.find(entry => entry.month === lowerMonth);
  const upper = table.find(entry => entry.month === upperMonth);
  if (!lower || !upper) return null;
  if (lower.month === upper.month) return lower;
  const t = (ageMonths - lower.month) / (upper.month - lower.month);
  return {
    month: ageMonths,
    L: lower.L + (upper.L - lower.L) * t,
    M: lower.M + (upper.M - lower.M) * t,
    S: lower.S + (upper.S - lower.S) * t
  };
};

const getZScore = (value: number, lms: LmsEntry) => {
  if (lms.L === 0) {
    return Math.log(value / lms.M) / lms.S;
  }
  return (Math.pow(value / lms.M, lms.L) - 1) / (lms.L * lms.S);
};

const getZForAge = (value: number, ageMonths: number, table: LmsEntry[]) => {
  const lms = getLmsForAge(table, ageMonths);
  if (!lms || !Number.isFinite(value)) return null;
  const z = getZScore(value, lms);
  return Number.isFinite(z) ? z : null;
};

const lmsToValue = (lms: LmsEntry, z: number) => {
  if (lms.L === 0) {
    return lms.M * Math.exp(lms.S * z);
  }
  const base = 1 + lms.L * lms.S * z;
  if (base <= 0) return null;
  return lms.M * Math.pow(base, 1 / lms.L);
};

const buildReferenceSeries = (table: LmsEntry[]): ReferencePoint[] =>
  table
    .map(entry => {
      const low = lmsToValue(entry, -2);
      const mid = lmsToValue(entry, 0);
      const high = lmsToValue(entry, 2);
      if (low === null || mid === null || high === null) return null;
      return {
        ageMonths: entry.month,
        low,
        mid,
        high
      };
    })
    .filter(Boolean) as ReferencePoint[];

const smoothPath = (points: { x: number; y: number }[], smoothing = 0.18) => {
  if (points.length < 2) return '';
  const controlPoint = (
    current: { x: number; y: number },
    previous: { x: number; y: number },
    next: { x: number; y: number },
    reverse?: boolean
  ) => {
    const p = previous || current;
    const n = next || current;
    const lengthX = n.x - p.x;
    const lengthY = n.y - p.y;
    const length = Math.hypot(lengthX, lengthY);
    const angle = Math.atan2(lengthY, lengthX) + (reverse ? Math.PI : 0);
    return {
      x: current.x + Math.cos(angle) * length * smoothing,
      y: current.y + Math.sin(angle) * length * smoothing
    };
  };
  return points.reduce((acc, point, index, arr) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const prev = arr[index - 1];
    const next = arr[index + 1] || point;
    const cps = controlPoint(prev, arr[index - 2] || prev, point, false);
    const cpe = controlPoint(point, prev, next, true);
    return `${acc} C ${cps.x} ${cps.y}, ${cpe.x} ${cpe.y}, ${point.x} ${point.y}`;
  }, '');
};

const hexToRgba = (hex: string, alpha: number) => {
  const sanitized = hex.replace('#', '');
  if (sanitized.length !== 6) return `rgba(148,163,184,${alpha})`;
  const num = Number.parseInt(sanitized, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getStatusBadge = (z: number | null, kind: 'weight' | 'height'): StatusBadge | null => {
  if (z === null || !Number.isFinite(z)) return null;
  if (z < -2) {
    return kind === 'height'
      ? { label: 'Short', tone: 'text-sky-600', badge: 'bg-sky-50' }
      : { label: 'Underweight', tone: 'text-sky-600', badge: 'bg-sky-50' };
  }
  if (z > 2) {
    return kind === 'height'
      ? { label: 'Tall', tone: 'text-amber-600', badge: 'bg-amber-50' }
      : { label: 'Overweight', tone: 'text-amber-600', badge: 'bg-amber-50' };
  }
  return { label: 'Correct', tone: 'text-emerald-600', badge: 'bg-emerald-50' };
};

function StatusCard({
  title,
  status,
  helper,
  accent
}: {
  title: string;
  status: StatusBadge | null;
  helper: string;
  accent: string;
}) {
  return (
    <div className="relative overflow-hidden bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
      <div className="absolute -top-6 right-6 opacity-20">
        <Heart className={`w-12 h-12 ${accent} heart-float`} />
      </div>
      <div className="absolute bottom-6 right-10 opacity-15">
        <Heart className={`w-6 h-6 ${accent} heart-float heart-float-delay`} />
      </div>
      <div className="absolute top-10 right-20 opacity-10">
        <Heart className={`w-4 h-4 ${accent} heart-float heart-float-slow`} />
      </div>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        <Heart className={`w-6 h-6 ${accent} heart-pulse`} />
      </div>
      <div className="mt-6">
        {status ? (
          <span className={`inline-flex items-center px-5 py-2 rounded-full text-sm font-bold ${status.tone} ${status.badge}`}>
            {status.label}
          </span>
        ) : (
          <span className="inline-flex items-center px-4 py-2 rounded-full text-xs font-semibold text-gray-500 bg-gray-100">
            {helper}
          </span>
        )}
      </div>
    </div>
  );
}

function GrowthLineChart({
  title,
  color,
  data,
  reference
}: {
  title: string;
  color: string;
  data: GrowthPoint[];
  reference: ReferencePoint[];
}) {
  if (data.length < 2 && reference.length === 0) {
    return (
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 text-sm text-gray-500">
        {title}: add one more record to see the chart.
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const padding = { left: 32, right: 16, top: 16, bottom: 28 };

  const ages = [
    ...data.map(point => point.ageMonths),
    ...reference.map(point => point.ageMonths)
  ];
  const values = [
    ...data.map(point => point.value),
    ...reference.map(point => point.low),
    ...reference.map(point => point.high)
  ];
  const minX = Math.min(...ages);
  const maxX = Math.max(...ages);
  const minY = Math.min(...values);
  const maxY = Math.max(...values);
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;
  const yPadding = rangeY * 0.1;
  const paddedMinY = Math.max(0, minY - yPadding);
  const paddedMaxY = maxY + yPadding;

  const xScale = (value: number) =>
    padding.left + ((value - minX) / rangeX) * (width - padding.left - padding.right);
  const yScale = (value: number) =>
    padding.top + (1 - (value - paddedMinY) / (paddedMaxY - paddedMinY || 1)) * (height - padding.top - padding.bottom);

  const points = data.map(point => ({ x: xScale(point.ageMonths), y: yScale(point.value) }));
  const path = smoothPath(points);
  const baselineY = height - padding.bottom;
  const areaPath = points.length
    ? `${path} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
    : '';
  const gradientId = `grad-${title.toLowerCase().replace(/\s+/g, '-')}`;
  const refHighPoints = reference.map(point => ({ x: xScale(point.ageMonths), y: yScale(point.high) }));
  const refLowPoints = reference.map(point => ({ x: xScale(point.ageMonths), y: yScale(point.low) }));
  const refMidPoints = reference.map(point => ({ x: xScale(point.ageMonths), y: yScale(point.mid) }));
  const refHighPath = smoothPath(refHighPoints, 0.1);
  const refLowPath = smoothPath(refLowPoints, 0.1);
  const refMidPath = smoothPath(refMidPoints, 0.1);
  const refBandPath = refHighPath && refLowPoints.length
    ? `${refHighPath} ${refLowPoints
        .slice()
        .reverse()
        .map(point => `L ${point.x} ${point.y}`)
        .join(' ')} Z`
    : '';

  const defaultTicks = [0, 6, 12, 24, 36, 48, 60];
  let xTicks = defaultTicks.filter(tick => tick >= minX && tick <= maxX);
  if (xTicks.length < 2) {
    const mid = (minX + maxX) / 2;
    xTicks = [minX, mid, maxX].filter((value, index, arr) => arr.indexOf(value) === index);
  }
  const yTicks = [paddedMinY, (paddedMinY + paddedMaxY) / 2, paddedMaxY];
  const bandGradientId = `band-${title.toLowerCase().replace(/\s+/g, '-')}`;
  const glowId = `glow-${title.toLowerCase().replace(/\s+/g, '-')}`;
  const bandEdge = hexToRgba(color, 0.45);
  const bandFillStrong = hexToRgba(color, 0.22);
  const bandFillSoft = hexToRgba(color, 0.08);
  const haloFill = hexToRgba(color, 0.2);

  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
      <p className="text-sm font-bold text-gray-900 mb-4">{title}</p>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44">
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id={bandGradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={bandFillSoft} />
            <stop offset="55%" stopColor={bandFillStrong} />
            <stop offset="100%" stopColor={bandFillSoft} />
          </linearGradient>
          <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x="0" y="0" width={width} height={height} rx="16" fill="#F8FAFC" />
        {xTicks.map((tick, idx) => (
          <line
            key={`x-${idx}`}
            x1={xScale(tick)}
            x2={xScale(tick)}
            y1={padding.top}
            y2={height - padding.bottom}
            stroke="rgba(148,163,184,0.25)"
            strokeWidth="1"
          />
        ))}
        {yTicks.map((tick, idx) => (
          <line
            key={`y-${idx}`}
            x1={padding.left}
            x2={width - padding.right}
            y1={yScale(tick)}
            y2={yScale(tick)}
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="1"
          />
        ))}
        {refBandPath && <path d={refBandPath} fill={`url(#${bandGradientId})`} filter={`url(#${glowId})`} />}
        {refHighPath && (
          <path d={refHighPath} fill="none" stroke={bandEdge} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {refLowPath && (
          <path d={refLowPath} fill="none" stroke={bandEdge} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {refMidPath && (
          <path d={refMidPath} fill="none" stroke={bandEdge} strokeWidth="1.5" strokeDasharray="2 6" />
        )}
        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
        {path && (
          <path
            d={path}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="chart-line"
          />
        )}
        {points.map((point, idx) => (
          <g key={idx}>
            <circle cx={point.x} cy={point.y} r="9" fill={haloFill} className="chart-halo" />
            <circle cx={point.x} cy={point.y} r="4.5" fill="#fff" stroke={color} strokeWidth="2" className="chart-dot" />
          </g>
        ))}
        {xTicks.map((tick, idx) => (
          <text
            key={`label-${idx}`}
            x={xScale(tick)}
            y={height - 8}
            textAnchor="middle"
            fontSize="10"
            fill="rgba(100,116,139,0.9)"
          >
            {Math.round(tick)}m
          </text>
        ))}
      </svg>
      <p className="mt-3 text-xs text-gray-500">Age in months shown below. Shaded band shows WHO expected range (+/- 2 SD).</p>
    </div>
  );
}

export default function GrowthTracker({ babyId }: { babyId: number }) {
  const { token } = useAuth();
  const [records, setRecords] = useState<GrowthRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [baby, setBaby] = useState<Baby | null>(null);
  const [babyLoading, setBabyLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    weight: '',
    height: '',
    headCircumference: ''
  });

  useEffect(() => {
    fetchRecords();
    fetchBaby();
  }, [babyId, token]);

  const fetchRecords = async () => {
    try {
      const res = await fetch(`/api/growth/${babyId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setRecords(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBaby = async () => {
    try {
      const res = await fetch('/api/babies', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const babies = await res.json();
        const matched = babies.find((item: Baby) => item.id === babyId) ?? null;
        setBaby(matched);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBabyLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/growth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...formData, babyId })
      });
      if (res.ok) {
        setShowForm(false);
        fetchRecords();
        setFormData({
          date: format(new Date(), 'yyyy-MM-dd'),
          weight: '',
          height: '',
          headCircumference: ''
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteRecord = async (recordId: number) => {
    const confirmed = window.confirm('Delete this growth record?');
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/growth/${recordId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return;
      setRecords(prev => prev.filter(record => record.id !== recordId));
    } catch (err) {
      console.error(err);
    }
  };

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => (parseDateOnly(a.date)?.getTime() ?? 0) - (parseDateOnly(b.date)?.getTime() ?? 0)),
    [records]
  );
  const latestRecord = sortedRecords.length ? sortedRecords[sortedRecords.length - 1] : null;
  const latestAgeMonths = baby && latestRecord ? getAgeMonths(baby.dob, latestRecord.date) : null;
  const babySex = baby?.sex === 'female' || baby?.sex === 'male' ? baby.sex : null;
  const chartData = useMemo(() => {
    if (!baby) return [];
    return sortedRecords
      .map(record => {
        const ageMonths = getAgeMonths(baby.dob, record.date);
        if (ageMonths === null) return null;
        return {
          ageMonths,
          weight: record.weight,
          height: record.height
        };
      })
      .filter(Boolean) as { ageMonths: number; weight: number; height: number }[];
  }, [sortedRecords, baby]);
  const weightSeries = useMemo(
    () => chartData.map(point => ({ ageMonths: point.ageMonths, value: point.weight })),
    [chartData]
  );
  const heightSeries = useMemo(
    () => chartData.map(point => ({ ageMonths: point.ageMonths, value: point.height })),
    [chartData]
  );
  const weightReference = useMemo(
    () => (babySex ? buildReferenceSeries(whoWFA[babySex]) : []),
    [babySex]
  );
  const heightReference = useMemo(
    () => (babySex ? buildReferenceSeries(whoLHFA[babySex]) : []),
    [babySex]
  );
  const weightZ =
    latestRecord && latestAgeMonths !== null && babySex
      ? getZForAge(latestRecord.weight, latestAgeMonths, whoWFA[babySex])
      : null;
  const heightZ =
    latestRecord && latestAgeMonths !== null && babySex
      ? getZForAge(latestRecord.height, latestAgeMonths, whoLHFA[babySex])
      : null;
  const weightStatus = getStatusBadge(weightZ, 'weight');
  const heightStatus = getStatusBadge(heightZ, 'height');
  const helperText = !babySex
    ? 'Add baby sex to see status'
    : latestAgeMonths === null
      ? 'Add a valid record'
      : latestAgeMonths > 60
        ? 'Ages 0-5 only'
        : 'Add a record';

  const recordsDisplay = useMemo(
    () => [...records].sort((a, b) => (parseDateOnly(b.date)?.getTime() ?? 0) - (parseDateOnly(a.date)?.getTime() ?? 0)),
    [records]
  );

  if (loading || babyLoading) return <div>Loading...</div>;

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Growth Tracker</h1>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-400 text-white rounded-xl font-bold hover:bg-purple-500 transition-all"
        >
          <Plus size={20} />
          Add Record
        </button>
      </header>

      {showForm && (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 animate-in fade-in slide-in-from-top-4">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Date</label>
              <input 
                type="date" 
                required
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Weight (kg)</label>
              <input 
                type="number" 
                step="0.01"
                required
                value={formData.weight}
                onChange={e => setFormData({...formData, weight: e.target.value})}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase">Height (cm)</label>
              <input 
                type="number" 
                step="0.1"
                required
                value={formData.height}
                onChange={e => setFormData({...formData, height: e.target.value})}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-purple-200"
                placeholder="0.0"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-purple-400 text-white py-2 rounded-lg font-bold hover:bg-purple-500">Save</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg font-bold hover:bg-gray-200">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {records.length > 0 ? (
          <div className="lg:col-span-3 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GrowthLineChart title="Weight" color="#f472b6" data={weightSeries} reference={weightReference} />
              <GrowthLineChart title="Height" color="#38bdf8" data={heightSeries} reference={heightReference} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <StatusCard
                title="Weight"
                status={weightStatus}
                helper={helperText}
                accent="text-pink-300"
              />
              <StatusCard
                title="Height"
                status={heightStatus}
                helper={helperText}
                accent="text-sky-300"
              />
            </div>
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Records</h3>
              <div className="space-y-3">
                {recordsDisplay.map(record => (
                  <div key={record.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
                    <div className="text-sm font-semibold text-gray-700">
                      {formatDateOnly(record.date, 'MMM d, yyyy')}
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-6 text-sm font-bold">
                        <span className="text-pink-500">{record.weight} kg</span>
                        <span className="text-sky-500">{record.height} cm</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(record.id)}
                        className="p-2 rounded-lg bg-white border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 transition-colors"
                        title="Delete record"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-3 bg-gray-50 border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center">
            <Heart className="mx-auto text-pink-200 mb-4 w-12 h-12 heart-pulse" />
            <h3 className="text-xl font-bold text-gray-900">No growth records yet</h3>
            <p className="text-gray-500 mt-2">Add a record to see the status.</p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 px-6 py-2 bg-purple-400 text-white rounded-xl font-bold hover:bg-purple-500"
            >
              Add First Record
            </button>
          </div>
        )}
      </div>
    </div>
  );
}






