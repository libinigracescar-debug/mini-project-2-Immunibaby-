import React from 'react';
import { HeartPulse, Shield, Apple, Moon, Thermometer, Info } from 'lucide-react';

export default function CareTips() {
  const tips = [
    {
      title: "Vaccination Awareness",
      icon: Shield,
      color: "bg-purple-50 text-purple-500",
      content: "Vaccines are the most effective way to protect your baby from serious diseases. Keep your records updated and never miss a scheduled dose. Minor fever after vaccination is normal."
    },
    {
      title: "Nutrition Guide",
      icon: Apple,
      color: "bg-orange-50 text-orange-600",
      content: "Exclusive breastfeeding is recommended for the first 6 months. Introduce solid foods gradually after 6 months while continuing breastfeeding up to 2 years or beyond."
    },
    {
      title: "Sleep Safety",
      icon: Moon,
      color: "bg-sky-50 text-sky-600",
      content: "Always place your baby on their back to sleep. Ensure the crib is firm and free of soft toys, pillows, or loose bedding to reduce the risk of SIDS."
    },
    {
      title: "Fever Management",
      icon: Thermometer,
      color: "bg-red-50 text-red-600",
      content: "If your baby has a fever after vaccination, use a cool cloth on their forehead. Consult your doctor before giving any medication like paracetamol."
    },
    {
      title: "Hygiene Tips",
      icon: HeartPulse,
      color: "bg-pink-50 text-pink-600",
      content: "Wash your hands before handling the baby. Keep the baby's environment clean and ensure all feeding equipment is properly sterilized."
    }
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Baby Care Tips</h1>
        <p className="text-gray-500 mt-1">Expert advice for your little one's health and well-being.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tips.map((tip, index) => (
          <div key={index} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex gap-6">
            <div className={`p-4 rounded-2xl shrink-0 h-fit ${tip.color}`}>
              <tip.icon size={28} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{tip.title}</h3>
              <p className="text-gray-600 leading-relaxed">{tip.content}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-r from-purple-200 via-pink-200 to-sky-200 p-8 rounded-3xl text-slate-900 relative overflow-hidden">
        <div className="relative z-10 max-w-xl">
          <h2 className="text-2xl font-bold mb-4">Need Urgent Help?</h2>
          <p className="opacity-90 mb-6">
            If your baby shows signs of severe allergic reaction, high fever (over 102°F), or persistent crying after vaccination, contact your pediatrician immediately.
          </p>
          <button className="px-6 py-3 bg-white/80 text-purple-500 rounded-xl font-bold hover:bg-white transition-colors">
            Contact Pediatrician
          </button>
        </div>
        <HeartPulse className="absolute -right-8 -bottom-8 w-64 h-64 opacity-10" />
      </div>
    </div>
  );
}







