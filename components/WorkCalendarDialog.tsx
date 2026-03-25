
import React, { useState, useEffect, useMemo } from 'react';
import { X, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Google as GoogleIcon, RefreshCw, Info, CheckCircle2, Globe, Mail, Save, Trash2, Plus } from 'lucide-react';
import { fetchCollectionData, setDocumentWithId, deleteDocumentFromCollection } from '../services/firebase';
import { HolidayData } from '../types';

interface WorkCalendarDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const THAI_MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
];

export const WorkCalendarDialog: React.FC<WorkCalendarDialogProps> = ({ isOpen, onClose }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [holidays, setHolidays] = useState<HolidayData[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncEmail, setSyncEmail] = useState('');
  
  // Tagging State
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [tagTitle, setTagTitle] = useState('');
  const [tagType, setTagType] = useState<'HD2' | 'HD3'>('HD2');

  useEffect(() => {
    if (isOpen) {
      loadHolidays();
    }
  }, [isOpen]);

  const loadHolidays = async () => {
    setLoading(true);
    try {
      const data = await fetchCollectionData('work_timing');
      setHolidays(data as unknown as HolidayData[]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    // Padding for first day
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    // Days of month
    for (let i = 1; i <= lastDate; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  }, [currentDate]);

  const getHolidayForDate = (date: Date) => {
    const iso = date.toISOString().split('T')[0];
    const day = date.getDay();
    
    // Check Weekly (HD 1) - ปรับเป็นเฉพาะวันอาทิตย์ (0) เท่านั้น
    if (day === 0) {
      return { type: 'HD1' as const, title: 'วันหยุดประจำสัปดาห์' };
    }
    
    // Check Stored (HD 2, HD 3)
    const stored = holidays.find(h => h.date === iso);
    if (stored) return stored;
    
    return null;
  };

  const handleSaveTag = async () => {
    if (!selectedDate || !tagTitle) return;
    setLoading(true);
    try {
      const payload: Partial<HolidayData> = {
        date: selectedDate,
        title: tagTitle,
        type: tagType,
        updatedAt: new Date().toISOString()
      };
      await setDocumentWithId('work_timing', selectedDate, payload);
      await loadHolidays();
      setSelectedDate(null);
      setTagTitle('');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTag = async (id: string) => {
    if (!confirm("คุณต้องการลบการตั้งค่าวันหยุดนี้ใช่หรือไม่?")) return;
    setLoading(true);
    try {
      await deleteDocumentFromCollection('work_timing', id);
      await loadHolidays();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSync = () => {
    if (!syncEmail.includes('@')) {
      alert("กรุณาระบุ Email บัญชี Google ให้ถูกต้อง");
      return;
    }
    setIsSyncing(true);
    // Simulate API Call
    setTimeout(() => {
      setIsSyncing(false);
      alert(`เชื่อมต่อกับปฏิทินของ ${syncEmail} เรียบร้อยแล้ว (Simulated Sync)`);
    }, 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-hidden">
      <div className="bg-white/40 backdrop-blur-xl rounded-3xl shadow-2xl w-full max-w-5xl border border-white/60 flex flex-col h-[90vh] animate-scale-in">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/40 bg-white/40 rounded-t-3xl backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-slate-900 text-white rounded-2xl shadow-xl">
              <CalendarIcon className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-black text-2xl text-slate-900 tracking-tight leading-tight">ปฏิทินกำหนดวันทำงานและวันหยุด</h3>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mt-0.5">Google Calendar Management Standard</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-slate-600 transition-colors">
            <X className="w-7 h-7" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          
          {/* Main Calendar Area */}
          <div className="flex-1 overflow-y-auto p-6 bg-transparent border-r border-white/20">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                 <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="p-2 bg-white/40 hover:bg-white/80 rounded-xl border border-white/40 transition-colors">
                   <ChevronLeft className="w-5 h-5 text-slate-600" />
                 </button>
                 <h4 className="text-xl font-black text-slate-800 min-w-[200px] text-center">
                   {THAI_MONTHS[currentDate.getMonth()]} {currentDate.getFullYear() + 543}
                 </h4>
                 <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="p-2 bg-white/40 hover:bg-white/80 rounded-xl border border-white/40 transition-colors">
                   <ChevronRight className="w-5 h-5 text-slate-600" />
                 </button>
              </div>

              {/* Legends */}
              <div className="flex flex-wrap gap-4">
                 <div className="flex items-center gap-2 px-3 py-1.5 bg-white/40 backdrop-blur-md rounded-full border border-white/40">
                    <span className="text-[10px] font-black text-yellow-600">HD 1</span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Sunday Off</span>
                 </div>
                 <div className="flex items-center gap-2 px-3 py-1.5 bg-white/40 backdrop-blur-md rounded-full border border-white/40">
                    <span className="text-[10px] font-black text-orange-600">HD 2</span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Annual</span>
                 </div>
                 <div className="flex items-center gap-2 px-3 py-1.5 bg-white/40 backdrop-blur-md rounded-full border border-white/40">
                    <span className="text-[10px] font-black text-red-600">HD 3</span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Tradition</span>
                 </div>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-3">
              {['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'].map((day, i) => (
                <div key={day} className={`text-center py-2 text-[10px] font-black uppercase tracking-widest ${i === 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                  {day}
                </div>
              ))}
              
              {daysInMonth.map((date, i) => {
                if (!date) return <div key={`empty-${i}`} className="h-28 bg-white/10 rounded-2xl border border-dashed border-white/20"></div>;
                
                const holiday = getHolidayForDate(date);
                const isToday = new Date().toDateString() === date.toDateString();
                const isoDate = date.toISOString().split('T')[0];

                return (
                  <div 
                    key={isoDate}
                    onClick={() => holiday?.type !== 'HD1' && setSelectedDate(isoDate)}
                    className={`h-28 backdrop-blur-md rounded-2xl border p-2 transition-all group relative cursor-pointer ${
                      holiday?.type === 'HD1' ? 'bg-yellow-400/20 border-yellow-400/40 shadow-sm' :
                      holiday?.type === 'HD2' ? 'bg-orange-400/30 border-orange-400/50 shadow-md' :
                      holiday?.type === 'HD3' ? 'bg-red-400/30 border-red-400/50 shadow-md' :
                      'bg-white/30 border-white/30 hover:bg-white/50 hover:border-white/60'
                    } ${isToday ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-slate-900/10' : ''}`}
                  >
                    <div className="flex justify-between items-start">
                       <span className={`text-sm font-black ${isToday ? 'text-indigo-600' : holiday?.type === 'HD1' ? 'text-yellow-600' : 'text-slate-700'}`}>
                         {date.getDate()}
                       </span>
                       {holiday && (
                         <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded backdrop-blur-md ${
                           holiday.type === 'HD1' ? 'text-yellow-600' :
                           holiday.type === 'HD2' ? 'text-orange-600 bg-white/60' :
                           'text-red-600 bg-white/60'
                         }`}>
                           {holiday.type}
                         </span>
                       )}
                    </div>
                    {holiday && (
                      <div className={`mt-2 text-[9px] font-bold leading-tight line-clamp-2 ${
                        holiday.type === 'HD1' ? 'text-yellow-700/70' :
                        holiday.type === 'HD2' ? 'text-orange-900' :
                        'text-red-900'
                      }`}>
                        {holiday.title}
                      </div>
                    )}
                    {holiday?.type !== 'HD1' && !holiday && (
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <Plus className="w-6 h-6 text-indigo-400/50" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Sidebar: Sync & Configuration */}
          <div className="w-full md:w-80 bg-white/20 backdrop-blur-md p-6 flex flex-col gap-6 overflow-y-auto">
             
             {/* 1. Google Sync Card */}
             <div className="bg-white/40 backdrop-blur-md p-5 rounded-3xl border border-white/60 shadow-sm space-y-4">
                <div className="flex items-center gap-2 mb-2">
                   <div className="p-1.5 bg-slate-900 text-white rounded-lg"><Globe className="w-4 h-4" /></div>
                   <h5 className="font-black text-xs text-slate-800 uppercase tracking-widest">Global Master Sync</h5>
                </div>
                <div className="space-y-3">
                   <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Calendar Account</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300" />
                        <input 
                          type="email" 
                          placeholder="example@company.com" 
                          value={syncEmail}
                          onChange={(e) => setSyncEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-white/60 border border-white/40 rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-100"
                        />
                      </div>
                   </div>
                   <button 
                     onClick={handleGoogleSync}
                     disabled={isSyncing}
                     className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                   >
                     {isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                     Sync with Google
                   </button>
                </div>
                <div className="pt-2 flex items-center gap-2">
                   <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                   <span className="text-[9px] font-bold text-emerald-600 uppercase">System Sync Active</span>
                </div>
             </div>

             {/* 2. Manual Tagging Area */}
             {selectedDate ? (
               <div className="bg-white/60 backdrop-blur-xl p-5 rounded-3xl border-2 border-indigo-500 shadow-xl space-y-4 animate-fade-in-down">
                  <div className="flex items-center justify-between mb-2">
                     <h5 className="font-black text-xs text-indigo-600 uppercase tracking-widest">Tag Special Date</h5>
                     <button onClick={() => setSelectedDate(null)} className="text-slate-300 hover:text-slate-500 transition-colors"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="bg-indigo-50/60 p-2.5 rounded-xl border border-indigo-100/50 text-center shadow-inner">
                     <p className="text-[10px] font-black text-indigo-400 uppercase">วันที่เลือก</p>
                     <p className="text-sm font-black text-indigo-900">{new Date(selectedDate).toLocaleDateString('th-TH', { dateStyle: 'long' })}</p>
                  </div>
                  <div className="space-y-4">
                     <div>
                        <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">ชื่อวันหยุด (Title)</label>
                        <input 
                          type="text" 
                          placeholder="เช่น วันสงกรานต์, ประชุมใหญ่..." 
                          value={tagTitle}
                          onChange={(e) => setTagTitle(e.target.value)}
                          className="w-full px-3 py-2 bg-white/60 border border-indigo-200/50 rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-100"
                        />
                     </div>
                     <div>
                        <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">ประเภทวันหยุด</label>
                        <div className="grid grid-cols-2 gap-2">
                           <button onClick={() => setTagType('HD2')} className={`py-2 rounded-xl text-[10px] font-black transition-all border ${tagType === 'HD2' ? 'bg-orange-500 text-white border-orange-500 shadow-md' : 'bg-white/60 text-orange-600 border-orange-200'}`}>HD 2 (ANNUAL)</button>
                           <button onClick={() => setTagType('HD3')} className={`py-2 rounded-xl text-[10px] font-black transition-all border ${tagType === 'HD3' ? 'bg-red-500 text-white border-red-500 shadow-md' : 'bg-white/60 text-red-600 border-red-200'}`}>HD 3 (TRADITION)</button>
                        </div>
                     </div>
                     <button 
                       onClick={handleSaveTag}
                       disabled={loading || !tagTitle}
                       className="w-full py-3 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all shadow-xl disabled:opacity-30"
                     >
                       <Save className="w-4 h-4" /> Save Holiday
                     </button>
                  </div>
               </div>
             ) : (
               <div className="bg-white/30 backdrop-blur-md p-6 rounded-3xl border border-white/40 flex flex-col items-center justify-center text-center opacity-80">
                  <CalendarIcon className="w-10 h-10 text-slate-400 mb-3" />
                  <p className="text-[10px] font-black text-slate-600 uppercase leading-relaxed px-4">
                    แตะเลือกวันที่ในปฏิทิน<br/>เพื่อกำหนดวันหยุดพิเศษ HD 2 หรือ HD 3
                  </p>
               </div>
             )}

             {/* 3. Holiday List Summarized */}
             <div className="flex-1 space-y-3">
                <h5 className="font-black text-[10px] text-slate-400 uppercase tracking-widest ml-1">ประวัติวันหยุดที่บันทึก ({holidays.length})</h5>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                   {holidays.map(h => (
                     <div key={h.id} className={`p-3 rounded-2xl border backdrop-blur-md bg-white/40 flex items-center justify-between group ${h.type === 'HD2' ? 'border-orange-200/50' : 'border-red-200/50'}`}>
                        <div className="overflow-hidden">
                           <div className="flex items-center gap-2">
                              <span className={`text-[8px] font-black px-1 rounded ${h.type === 'HD2' ? 'text-orange-600 bg-orange-50/60' : 'text-red-600 bg-red-50/60'}`}>{h.type}</span>
                              <span className="text-[10px] font-bold text-slate-800 truncate">{h.title}</span>
                           </div>
                           <p className="text-[8px] text-slate-400 font-bold mt-0.5">{h.date}</p>
                        </div>
                        <button onClick={() => handleDeleteTag(h.id)} className="p-1.5 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                     </div>
                   ))}
                </div>
             </div>

          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/20 bg-white/40 backdrop-blur-md flex justify-between items-center px-8 rounded-b-3xl">
           <div className="flex items-center gap-3">
              <Info className="w-4 h-4 text-slate-400" />
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                HD 1: Weekly (Sunday Only) • HD 2: Company Annual (Orange) • HD 3: Traditional (Red)
              </p>
           </div>
           <p className="text-[8px] font-black text-slate-950/20 uppercase tracking-[0.3em]">FireView Schedule Intelligence</p>
        </div>
      </div>
    </div>
  );
};
