
import React, { useState, useEffect, useMemo } from 'react';
import { X, Briefcase, Plus, Search, Filter, Trash2, ExternalLink, Save, Building2, Users, Target, Pencil, CheckCircle2, AlertCircle, Clock, Sparkles, Share2, Megaphone, UserPlus, ShieldCheck, AlertTriangle } from 'lucide-react';
import { fetchCollectionData, addDocumentToCollection, deleteDocumentFromCollection, setDocumentWithId } from '../services/firebase';
import { JobPositionData, DepartmentData } from '../types';

interface JobPositionDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MergedJobPosition extends JobPositionData {
  departmentName: string;
}

const POSITION_STATUS_OPTIONS = [
  "อัตรายังว่าง",
  "เต็มอัตรา",
  "เกินอัตรากำลัง",
  "รอขยายอัตรา"
];

export const JobPositionDashboard: React.FC<JobPositionDashboardProps> = ({ isOpen, onClose }) => {
  const [positions, setPositions] = useState<JobPositionData[]>([]);
  const [departments, setDepartments] = useState<DepartmentData[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newPosition, setNewPosition] = useState<Partial<JobPositionData>>({
    departmentId: '',
    title: '',
    targetHeadcount: 1,
    jobDescriptionUrl: '',
    status: 'อัตรายังว่าง'
  });

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [posDocs, deptDocs] = await Promise.all([
        fetchCollectionData('job_positions'),
        fetchCollectionData('departments')
      ]);
      setPositions(posDocs as unknown as JobPositionData[]);
      setDepartments(deptDocs as unknown as DepartmentData[]);
    } catch (e) {
      console.error("Failed to load data", e);
    } finally {
      setLoading(false);
    }
  };

  const groupedPositions = useMemo(() => {
    const merged = positions.map(pos => {
      const dept = departments.find(d => d.departmentId === pos.departmentId);
      return {
        ...pos,
        departmentName: dept ? dept.name : (pos.departmentId || 'ไม่ระบุแผนก')
      } as MergedJobPosition;
    });

    const filtered = merged.filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDept = departmentFilter ? item.departmentId === departmentFilter : true;
      return matchesSearch && matchesDept;
    });

    const groups: Record<string, MergedJobPosition[]> = {};
    filtered.forEach(pos => {
      const groupName = pos.departmentName;
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(pos);
    });

    return groups;
  }, [positions, departments, searchTerm, departmentFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPosition.departmentId || !newPosition.title) {
      alert("กรุณาเลือกแผนกและระบุชื่อตำแหน่ง");
      return;
    }

    setLoading(true);
    try {
      const payload: JobPositionData = {
        departmentId: newPosition.departmentId,
        title: newPosition.title,
        targetHeadcount: newPosition.targetHeadcount || 1,
        jobDescriptionUrl: newPosition.jobDescriptionUrl || '',
        status: newPosition.status || 'อัตรายังว่าง',
        updatedAt: new Date().toISOString()
      };

      if (editingId) {
        await setDocumentWithId('job_positions', editingId, payload);
      } else {
        await addDocumentToCollection('job_positions', payload);
      }
      
      resetForm();
      await loadData();
    } catch (e) {
      console.error("Save failed", e);
      alert("บันทึกไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item: MergedJobPosition) => {
    setEditingId(item.id || null);
    setNewPosition({
      departmentId: item.departmentId,
      title: item.title,
      targetHeadcount: item.targetHeadcount,
      jobDescriptionUrl: item.jobDescriptionUrl,
      status: item.status || 'อัตรายังว่าง'
    });
    setIsAdding(true);
  };

  const resetForm = () => {
    setNewPosition({ departmentId: '', title: '', targetHeadcount: 1, jobDescriptionUrl: '', status: 'อัตรายังว่าง' });
    setEditingId(null);
    setIsAdding(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("คุณต้องการลบตำแหน่งงานนี้ใช่หรือไม่?")) return;
    try {
      await deleteDocumentFromCollection('job_positions', id);
      setPositions(prev => prev.filter(p => p.id !== id));
    } catch (e) {
      console.error("Delete failed", e);
    }
  };

  const handleShare = (item: MergedJobPosition) => {
    const text = `📢 ประกาศรับสมัครงาน!\n\nตำแหน่ง: ${item.title}\nแผนก: ${item.departmentName}\nจำนวน: ${item.targetHeadcount} อัตรา\n\nสนใจดูรายละเอียดเพิ่มเติมที่: ${item.jobDescriptionUrl || '-'}\n\n#Hiring #JobOpportunity #FireViewHR`;
    
    if (navigator.share) {
      navigator.share({ title: 'ประกาศรับสมัครงาน', text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      alert("คัดลอกข้อความสำหรับประกาศงานแล้ว!");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-hidden text-left">
      <div className="bg-rose-50/80 backdrop-blur-xl rounded-3xl shadow-2xl w-full max-w-[95vw] border border-white/40 flex flex-col h-[94vh] animate-scale-in">
        
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-4 border-b border-rose-100/50 bg-white/40 rounded-t-3xl">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-rose-600 text-white rounded-2xl shadow-lg">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-2xl text-rose-900 tracking-tight">ระบบจัดการและวิเคราะห์ตำแหน่งงาน</h3>
              <p className="text-xs font-bold text-rose-400 uppercase tracking-widest">Job Structure & Vacancy Management</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <button 
                onClick={() => isAdding ? resetForm() : setIsAdding(true)}
                className={`px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-md ${
                  isAdding ? 'bg-white/60 text-slate-500' : 'bg-rose-600 text-white hover:bg-rose-700'
                }`}
              >
                {isAdding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {isAdding ? 'ยกเลิก' : 'เพิ่มตำแหน่งงาน'}
              </button>
             <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-slate-400 transition-colors">
               <X className="w-7 h-7" />
             </button>
          </div>
        </div>

        {/* Controls - Filter Strip */}
        <div className="px-8 py-4 border-b border-white/20 bg-white/40 backdrop-blur-md sticky top-0 z-10 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm">
           <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
              <div className="relative w-full md:w-72">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400" />
                 <input 
                   type="text" 
                   placeholder="ค้นหาชื่อตำแหน่ง..." 
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   className="w-full pl-10 pr-4 py-2.5 bg-white/60 border border-rose-200 rounded-xl text-sm font-bold outline-none focus:ring-4 focus:ring-rose-100 transition-all placeholder-rose-300"
                 />
              </div>
              <div className="relative w-full md:w-64">
                 <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400" />
                 <select 
                   value={departmentFilter}
                   onChange={(e) => setDepartmentFilter(e.target.value)}
                   className="w-full pl-10 pr-8 py-2.5 bg-white/60 border border-rose-200 rounded-xl text-sm font-bold outline-none appearance-none cursor-pointer focus:ring-4 focus:ring-rose-100"
                 >
                    <option value="">ทุกแผนก (All Depts)</option>
                    {departments.map(d => <option key={d.departmentId} value={d.departmentId}>{d.name}</option>)}
                 </select>
              </div>
           </div>
           
           <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                 <div className="w-8 h-8 rounded-full bg-emerald-100 border-2 border-white flex items-center justify-center"><CheckCircle2 className="w-4 h-4 text-emerald-600"/></div>
                 <div className="w-8 h-8 rounded-full bg-amber-100 border-2 border-white flex items-center justify-center"><Megaphone className="w-4 h-4 text-amber-600"/></div>
                 <div className="w-8 h-8 rounded-full bg-rose-100 border-2 border-white flex items-center justify-center"><Users className="w-4 h-4 text-rose-600"/></div>
              </div>
              <span className="text-xs font-black text-rose-400 uppercase tracking-widest">Real-time Sync Active</span>
           </div>
        </div>

        {/* Add/Edit Form - Dynamic Header */}
        {isAdding && (
          <div className="px-8 py-6 bg-rose-50/40 border-b border-rose-100/50 animate-fade-in-down overflow-y-auto">
             <div className="max-w-6xl mx-auto">
                <h4 className="font-black text-sm text-rose-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                   <Sparkles className="w-4 h-4" /> 
                   {editingId ? 'แก้ไขข้อมูลตำแหน่งงาน' : 'สร้างรายการตำแหน่งงานใหม่'}
                </h4>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end bg-white/60 backdrop-blur-md p-6 rounded-2xl border border-white/60 shadow-sm">
                   <div className="md:col-span-3">
                      <label className="block text-[10px] font-black text-rose-400 uppercase mb-2 ml-1">แผนก</label>
                      <select 
                        value={newPosition.departmentId}
                        onChange={(e) => setNewPosition({...newPosition, departmentId: e.target.value})}
                        className="w-full p-2.5 border border-rose-200 rounded-xl text-sm font-bold bg-white/60 outline-none focus:ring-4 focus:ring-rose-50 transition-all"
                        required
                      >
                         <option value="">-- เลือกแผนก --</option>
                         {departments.map(d => <option key={d.departmentId} value={d.departmentId}>{d.name}</option>)}
                      </select>
                   </div>
                   <div className="md:col-span-4">
                      <label className="block text-[10px] font-black text-rose-400 uppercase mb-2 ml-1">ชื่อตำแหน่งงาน</label>
                      <input 
                        type="text" 
                        value={newPosition.title}
                        onChange={(e) => setNewPosition({...newPosition, title: e.target.value})}
                        className="w-full p-2.5 border border-rose-200 rounded-xl text-sm font-bold bg-white/60 outline-none focus:ring-4 focus:ring-rose-50 transition-all"
                        placeholder="เช่น Senior Web Developer"
                        required
                      />
                   </div>
                   <div className="md:col-span-2">
                      <label className="block text-[10px] font-black text-rose-400 uppercase mb-2 ml-1">จำนวน (อัตรา)</label>
                      <input 
                        type="number" 
                        min="1"
                        value={newPosition.targetHeadcount}
                        onChange={(e) => setNewPosition({...newPosition, targetHeadcount: Number(e.target.value)})}
                        className="w-full p-2.5 border border-rose-200 rounded-xl text-sm font-bold bg-white/60 outline-none focus:ring-4 focus:ring-rose-50 transition-all"
                      />
                   </div>
                   <div className="md:col-span-3">
                      <label className="block text-[10px] font-black text-rose-400 uppercase mb-2 ml-1">สถานะจัดการ</label>
                      <select 
                        value={newPosition.status}
                        onChange={(e) => setNewPosition({...newPosition, status: e.target.value})}
                        className="w-full p-2.5 border border-rose-200 rounded-xl text-sm font-bold bg-white/60 outline-none focus:ring-4 focus:ring-rose-50 transition-all"
                      >
                         {POSITION_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                   </div>
                   <div className="md:col-span-9">
                      <label className="block text-[10px] font-black text-rose-400 uppercase mb-2 ml-1">Link รายละเอียดลักษณะงาน (Job Description URL)</label>
                      <input 
                        type="text" 
                        value={newPosition.jobDescriptionUrl}
                        onChange={(e) => setNewPosition({...newPosition, jobDescriptionUrl: e.target.value})}
                        className="w-full p-2.5 border border-rose-200 rounded-xl text-sm font-bold bg-white/60 outline-none focus:ring-4 focus:ring-rose-50 transition-all"
                        placeholder="https://docs.google.com/..."
                      />
                   </div>
                   <div className="md:col-span-3 flex gap-2">
                      <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-rose-600 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-rose-700 shadow-lg shadow-rose-100 transition-all active:scale-95">
                         {loading ? '...' : editingId ? 'อัปเดตข้อมูล' : 'บันทึกรายการ'}
                      </button>
                      <button type="button" onClick={resetForm} className="px-4 py-2.5 bg-white/60 text-slate-500 text-xs font-black uppercase tracking-widest rounded-xl hover:bg-white transition-all">ยกเลิก</button>
                   </div>
                </form>
             </div>
          </div>
        )}

        {/* Groups & Cards Grid */}
        <div className="flex-1 overflow-y-auto p-8 bg-transparent">
           {Object.keys(groupedPositions).length === 0 ? (
             <div className="h-full flex flex-col items-center justify-center text-slate-300">
                <Search className="w-16 h-16 mb-4 opacity-20" />
                <p className="text-xl font-black uppercase tracking-[0.3em]">ไม่พบข้อมูลตำแหน่งงาน</p>
             </div>
           ) : (
             <div className="space-y-12">
                {Object.entries(groupedPositions).map(([deptName, groupPositions]: [string, MergedJobPosition[]]) => (
                   <div key={deptName} className="space-y-6">
                      <div className="flex items-center gap-4 border-b-2 border-rose-200/50 pb-3">
                         <div className="p-2 bg-white/60 rounded-lg border border-rose-100 shadow-sm"><Building2 className="w-5 h-5 text-rose-600" /></div>
                         <h4 className="text-xl font-black text-rose-800 uppercase tracking-tight">{deptName}</h4>
                         <span className="px-3 py-1 bg-rose-600 text-white text-[10px] font-black rounded-full shadow-md">{groupPositions.length} ตำแหน่ง</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                         {groupPositions.map(pos => {
                            const status = pos.status;
                            const isVacant = status === 'อัตรายังว่าง' || status === 'รอขยายอัตรา';
                            const isFull = status === 'เต็มอัตรา';
                            const isOver = status === 'เกินอัตรากำลัง';
                            
                            if (isVacant) {
                               return (
                                 <div key={pos.id} className="relative group bg-white/40 backdrop-blur-md rounded-3xl border-2 border-dashed border-rose-300 overflow-hidden flex flex-col transition-all hover:shadow-2xl hover:border-rose-500 hover:-translate-y-1 animate-fade-in shadow-xl shadow-rose-900/5">
                                    <div className="absolute top-0 right-0 bg-amber-500 text-white px-4 py-1.5 rounded-bl-2xl text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 z-10 shadow-sm">
                                       <Megaphone className="w-3 h-3" /> WE ARE HIRING
                                    </div>
                                    <div className="p-6 flex-1">
                                       <p className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] mb-4">Urgent Vacancy</p>
                                       <h5 className="text-xl font-black text-slate-900 leading-tight mb-3 group-hover:text-rose-700 transition-colors">{pos.title}</h5>
                                       <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-6 bg-white/60 px-3 py-1.5 rounded-xl border border-rose-100 inline-flex shadow-inner">
                                          <Users className="w-3.5 h-3.5" />
                                          <span>รับจำนวน <span className="text-rose-600 text-lg font-black">{pos.targetHeadcount}</span> อัตรา</span>
                                       </div>
                                       <div className="flex flex-col gap-2">
                                          <div className="flex items-center gap-2 text-[10px] font-bold text-rose-400/60"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> สวัสดิการพนักงานมาตรฐาน</div>
                                          <div className="flex items-center gap-2 text-[10px] font-bold text-rose-400/60"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> ระบบปฏิบัติงานทันสมัย</div>
                                       </div>
                                    </div>
                                    <div className="bg-white/40 p-4 border-t border-rose-200/50 flex items-center justify-between">
                                       <div className="flex gap-2">
                                          <button onClick={() => handleEdit(pos)} className="p-2 bg-white/60 text-slate-400 hover:text-rose-600 rounded-lg shadow-sm transition-colors border border-rose-100"><Pencil className="w-4 h-4"/></button>
                                          <button onClick={() => pos.id && handleDelete(pos.id)} className="p-2 bg-white/60 text-slate-400 hover:text-red-500 rounded-lg shadow-sm transition-colors border border-rose-100"><Trash2 className="w-4 h-4"/></button>
                                       </div>
                                       <div className="flex gap-2">
                                          <button onClick={() => handleShare(pos)} className="px-3 py-2 bg-rose-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-md hover:bg-rose-600 transition-all active:scale-95"><Share2 className="w-3.5 h-3.5"/> Share</button>
                                          {pos.jobDescriptionUrl && (
                                            <a href={pos.jobDescriptionUrl} target="_blank" rel="noreferrer" className="p-2 bg-white/60 text-rose-600 rounded-xl shadow-sm border border-rose-200 hover:bg-white hover:shadow-md transition-all"><ExternalLink className="w-4 h-4"/></a>
                                          )}
                                       </div>
                                    </div>
                                 </div>
                               );
                            } else {
                               // Styles based on Full or Over status
                               const cardBg = isFull ? 'bg-emerald-50/40 backdrop-blur-md border-emerald-200/50' : isOver ? 'bg-rose-50/40 backdrop-blur-md border-rose-200/50' : 'bg-white/40 backdrop-blur-md border-white/60';
                               const accentColor = isFull ? 'text-emerald-600' : isOver ? 'text-rose-600' : 'text-slate-400';
                               const badgeBg = isFull ? 'bg-emerald-100 text-emerald-700' : isOver ? 'bg-rose-100 text-rose-700' : 'bg-white/60 text-slate-400';
                               const Icon = isFull ? CheckCircle2 : isOver ? AlertTriangle : ShieldCheck;

                               return (
                                 <div key={pos.id} className={`relative group rounded-3xl border overflow-hidden flex flex-col transition-all hover:shadow-xl ${cardBg}`}>
                                    <div className={`absolute top-0 right-0 ${badgeBg} px-4 py-1.5 rounded-bl-2xl text-[9px] font-black uppercase tracking-widest z-10 border-b border-l border-white/50`}>
                                       {pos.status}
                                    </div>
                                    
                                    <div className="p-6 flex-1">
                                       <div className={`p-2 ${badgeBg} rounded-xl w-10 h-10 flex items-center justify-center mb-4 transition-transform group-hover:scale-110 shadow-sm`}><Icon className="w-5 h-5" /></div>
                                       <h5 className={`text-lg font-black leading-tight mb-2 line-clamp-2 transition-colors ${isFull ? 'text-emerald-800' : isOver ? 'text-rose-800' : 'text-slate-700'}`}>{pos.title}</h5>
                                       <p className={`text-[10px] font-bold uppercase tracking-widest mb-4 opacity-70`}>สัดส่วน: {pos.status}</p>
                                       
                                       <div className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-xl border border-white/40 inline-flex ${badgeBg} shadow-inner`}>
                                          <Users className="w-3.5 h-3.5" />
                                          <span>กำหนดไว้ <span className="text-lg font-black">{pos.targetHeadcount}</span> อัตรา</span>
                                       </div>

                                       {isOver && (
                                         <div className="mt-4 p-2 bg-white/40 border border-rose-100 rounded-xl">
                                            <p className="text-[9px] font-black text-rose-500 uppercase flex items-center gap-1.5"><AlertCircle className="w-3 h-3"/> Warning: Headcount exceeded</p>
                                         </div>
                                       )}
                                    </div>

                                    <div className="bg-white/40 p-4 border-t border-white/50 flex items-center justify-between">
                                       <div className="flex gap-2">
                                          <button onClick={() => handleEdit(pos)} className={`p-2 hover:bg-white rounded-lg transition-colors ${accentColor}`}><Pencil className="w-4 h-4"/></button>
                                          <button onClick={() => pos.id && handleDelete(pos.id)} className={`p-2 hover:bg-white rounded-lg transition-colors ${accentColor}`}><Trash2 className="w-4 h-4"/></button>
                                       </div>
                                       {pos.jobDescriptionUrl && (
                                         <a href={pos.jobDescriptionUrl} target="_blank" rel="noreferrer" className={`p-2 hover:bg-white rounded-xl transition-all ${accentColor}`}><ExternalLink className="w-4 h-4"/></a>
                                       )}
                                    </div>
                                 </div>
                               );
                            }
                         })}
                      </div>
                   </div>
                ))}
             </div>
           )}
        </div>
        
        {/* Footer Summary */}
        <div className="px-8 py-3 bg-white/40 backdrop-blur-md border-t border-white/40 flex justify-between items-center rounded-b-3xl">
           <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-400"><div className="w-3 h-3 rounded-full bg-amber-400"></div> อัตราว่าง</div>
              <div className="flex items-center gap-2 text-xs font-bold text-rose-400"><div className="w-3 h-3 rounded-full bg-emerald-400"></div> เต็มอัตรา</div>
              <div className="flex items-center gap-2 text-xs font-bold text-rose-400"><div className="w-3 h-3 rounded-full bg-rose-400"></div> เกินอัตรา</div>
           </div>
           <p className="text-[10px] font-black text-rose-300 uppercase tracking-[0.4em]">FireView Position Intelligence Engine v2.1</p>
        </div>
      </div>
    </div>
  );
};
