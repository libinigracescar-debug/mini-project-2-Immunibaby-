export interface User {
  id: number;
  name: string;
  email: string;
  phone_number?: string | null;
}

export interface Baby {
  id: number;
  name: string;
  dob: string;
  parent_id: number;
  sex?: 'female' | 'male' | null;
  photo_url?: string | null;
  notes?: string | null;
}

export interface Vaccination {
  id: number;
  baby_id: number;
  vaccine_name: string;
  due_date: string;
  status: 'Pending' | 'Completed';
  baby_name?: string;
  completed_date?: string | null;
}

export interface SmartScheduleItem {
  id: number;
  vaccine_name: string;
  due_date: string;
  status: 'Pending' | 'Completed';
  earliest_date: string;
  recommended_date: string;
  latest_date: string;
  overdue: boolean;
  reason: string;
}

export interface GrowthRecord {
  id: number;
  baby_id: number;
  date: string;
  weight: number;
  height: number;
  head_circumference: number;
}

export interface Milestone {
  id: number;
  baby_id: number;
  title: string;
  date: string | null;
  category: string;
  achieved: number;
}

export interface Appointment {
  id: number;
  baby_id: number;
  doctor_name: string;
  date: string;
  purpose: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}






