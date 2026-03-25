
import React, { useState, useEffect, useMemo } from 'react';
import { X, FileSpreadsheet, Search, Download, Loader2, Lock, Unlock, Eye, Building2, User, MapPin, GraduationCap, Banknote, Briefcase, Calendar, Clock, History, ClipboardList, Thermometer, Baby, ShieldCheck, ChevronRight, ArrowLeft, CreditCard, CalendarCheck, UserCheck, BadgeCheck, FileImage, BookOpen, Microscope, ExternalLink, Image as ImageIcon, Award, Hash, MapPinned, Phone, Navigation, ZoomIn, Info, ListFilter, Map, Home, FileText, Cake, Maximize2, Minimize2, Mars, Venus, Smile, Activity } from 'lucide-react';
import { fetchAllSpecifiedCollections, fetchCollectionData } from '../services/firebase';
import { FirestoreDoc, WorkProfileData, AddressData, EducationData, LeaveRequest, WorkPermissionData, DepartmentData } from '../types';

interface AllEmployeeReportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmployeeId?: string | null;
}

interface TrainingRecord extends FirestoreDoc {
  employeeId: string;
  courseName: string;
  date: string;
  institution: string;
  result: string;
}

interface MergedReportData extends FirestoreDoc {
  workProfile?: WorkProfileData;
  address?: AddressData;
  education?: EducationData;
  leaves?: LeaveRequest[];
  training?: TrainingRecord[];
  workPermission?: WorkPermissionData;
  phoneNumber?: string;
  idCardNumber?: string;
  birthDateISO?: string;
  nickname?: string;
}

type DetailSection = 'address' | 'education' | 'employment' | 'leaves' | 'training' | null;

export const AllEmployeeReportDialog: React.FC<AllEmployeeReportDialogProps> = ({ isOpen, onClose, initialEmployeeId }) => {
  const [data, setData] = useState<MergedReportData[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [pin, setPin] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [activeDetail, setActiveDetail] = useState<DetailSection>(null);
  const [isDossierFullscreen, setIsDossierFullscreen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadMergedData();
      loadDepartments();
      setIsUnlocked(false);
      setPin('');
      setSelectedEmployeeId(initialEmployeeId || null);
      setActiveDetail(null);
      setSearchTerm('');
      setSelectedDept('');
      setSelectedStatus('');
      setIsDossierFullscreen(false);
    }
  }, [isOpen, initialEmployeeId]);

  const loadDepartments = async () => {
    try {
      const docs = await fetchCollectionData('departments');
      const names = docs.map(d => (d as unknown as DepartmentData).name).sort();
      setDepartmentOptions(names);
    } catch (e) {
      console.warn("Failed to load departments");
    }
  };

  const loadMergedData = async () => {
    setLoading(true);
    try {
      const collections = await fetchAllSpecifiedCollections(['employees', 'work_profiles', 'addresses', 'education', 'history', 'work_permissions', 'training']);
      
      const employees = collections['employees'] || [];
      const workProfiles = collections['work_profiles'] || [];
      const addresses = collections['addresses'] || [];
      const education = collections['education'] || [];
      const history = collections['history'] || [];
      const workPerms = collections['work_permissions'] || [];
      const training = collections['training'] || [];

      const merged = employees.map(emp => {
        const empId = emp.employeeId || emp.id;
        return {
          ...emp,
          workProfile: workProfiles.find(wp => wp.employeeId === empId) as unknown as WorkProfileData | undefined,
          address: addresses.find(addr => addr.employeeId === empId) as unknown as AddressData | undefined,
          education: education.find(edu => edu.employeeId === empId) as unknown as EducationData | undefined,
          leaves: (history as any[]).filter(h => h.employeeId === empId) as LeaveRequest[],
          workPermission: workPerms.find(wp => wp.employeeId === empId) as unknown as WorkPermissionData | undefined,
          training: (training as any[]).filter(t => t.employeeId === empId) as TrainingRecord[],
        } as MergedReportData;
      });

      setData(merged);
    } catch (e) {
      console.error(e);
      setError("ไม่สามารถโหลดข้อมูลรวมได้");
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchesSearch = 
        item.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.employeeId?.includes(searchTerm) ||
        item.idCardNumber?.includes(searchTerm);
      
      const matchesDept = selectedDept === '' || item.department === selectedDept;
      
      const status = item.workProfile?.employmentStatus || 'ยังทำงานอยู่';
      const matchesStatus = selectedStatus === '' || status === selectedStatus;
      
      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [data, searchTerm, selectedDept, selectedStatus]);

  // Group data by Department for the grid view
  const groupedData = useMemo(() => {
    const groups: Record<string, MergedReportData[]> = {};
    filteredData.forEach(item => {
      const dept = item.department || 'ไม่ระบุแผนก';
      if (!groups[dept]) groups[dept] = [];
      groups[dept].push(item);
    });

    // Sort within each group: Male first, then Female, then others
    Object.keys(groups).forEach(dept => {
      groups[dept].sort((a, b) => {
        if (a.gender === 'ชาย' && b.gender !== 'ชาย') return -1;
        if (a.gender !== 'ชาย' && b.gender === 'ชาย') return 1;
        if (a.gender === 'หญิง' && b.gender !== 'หญิง') return -1;
        if (a.gender === 'หญิง' && b.gender === 'หญิง') return 1;
        return 0;
      });
    });

    return Object.keys(groups).sort().reduce((acc, key) => {
      acc[key] = groups[key];
      return acc;
    }, {} as Record<string, MergedReportData[]>);
  }, [filteredData]);

  const selectedEmployee = useMemo(() => {
    return data.find(emp => emp.employeeId === selectedEmployeeId || emp.id === selectedEmployeeId);
  }, [data, selectedEmployeeId]);

  const handleUnlockSalary = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === '140812') {
      setIsUnlocked(true);
      setError(null);
    } else {
      setError("PIN ผิด");
      setPin('');
    }
  };

  const calculateAge = (birthDateISO?: string) => {
    if (!birthDateISO) return "-";
    const dob = new Date(birthDateISO);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return `${age} ปี`;
  };

  const calculateTenure = (startDateStr?: string) => {
    if (!startDateStr) return "-";
    const start = new Date(startDateStr);
    const now = new Date();
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    if (months < 0) { years--; months += 12; }
    return `${years}ปี ${months}ด.`;
  };

  const formatThaiDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getAllEmployeeImages = (emp?: MergedReportData): { label: string; url: string }[] => {
    if (!emp) return [];
    const images: { label: string; url: string }[] = [];
    if (emp.employeeImage) images.push({ label: 'รูปถ่าย', url: emp.employeeImage });
    if (emp.idCardImage) images.push({ label: 'บัตร ปชช.', url: emp.idCardImage });
    if (emp.address?.houseRegistrationImage) images.push({ label: 'ทบ.บ้าน', url: emp.address.houseRegistrationImage });
    if (emp.address?.mapImage) images.push({ label: 'แผนที่', url: emp.address.mapImage });
    if (emp.education?.certificateImage) images.push({ label: 'วุฒิการศึกษา', url: emp.education.certificateImage });
    return images;
  };

  const toggleDossierFullscreen = () => {
    setIsDossierFullscreen(!isDossierFullscreen);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-slate-900/60 backdrop-blur-sm overflow-hidden text-left text-slate-900">
      <div className={`bg-purple-50/80 backdrop-blur-xl shadow-2xl flex flex-col animate-scale-in overflow-hidden transition-all duration-300 border border-white/40 ${
        isDossierFullscreen 
          ? 'fixed inset-0 w-full h-full z-[60] rounded-none' 
          : 'rounded-3xl w-full max-w-[98vw] h-[96vh]'
      }`}>
        
        {/* --- Header Compact --- */}
        <div className={`flex items-center justify-between px-6 py-3 border-b border-purple-100/50 bg-white/40 ${isDossierFullscreen ? 'px-10' : ''}`}>
          <div className="flex items-center gap-4">
            <FileSpreadsheet className="w-7 h-7 text-purple-600" />
            <h3 className="font-black text-2xl tracking-tight">แฟ้มข้อมูลประวัติบุคคล: {selectedEmployeeId ? selectedEmployee?.fullName : 'ระบบรายงานพนักงานรวมอัจฉริยะ'}</h3>
          </div>
          
          <div className="flex items-center gap-3">
             {selectedEmployeeId && (
               <button onClick={() => setSelectedEmployeeId(null)} className="px-4 py-2 bg-white/60 border border-purple-200 rounded-xl text-sm font-black uppercase tracking-widest text-purple-600 hover:bg-white flex items-center gap-2 transition-all shadow-sm"><ArrowLeft className="w-4 h-4" /> ย้อนกลับ</button>
             )}
             
             <button 
               onClick={toggleDossierFullscreen} 
               className="p-2 bg-white/60 hover:bg-purple-50 border border-purple-200 rounded-xl text-purple-600 transition-all shadow-sm"
               title={isDossierFullscreen ? "ลดขนาดหน้าจอ" : "ขยายเต็มหน้าจอ"}
             >
                {isDossierFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
             </button>

             <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-slate-400 hover:text-red-500 transition-colors"><X className="w-6 h-6" /></button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col bg-transparent">
           
           {!selectedEmployeeId && (
             <>
               <div className={`p-4 bg-white/40 border-b border-purple-100/30 flex flex-col xl:flex-row gap-3 items-center ${isDossierFullscreen ? 'px-10' : ''}`}>
                  <div className="relative flex-1 w-full">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                    <input type="text" placeholder="ค้นหาชื่อ, รหัส หรือเลขบัตร..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-5 py-2.5 bg-white/60 border border-purple-200 rounded-xl outline-none focus:ring-4 focus:ring-purple-100 text-sm font-bold placeholder-purple-300" />
                  </div>

                  <div className="flex flex-wrap md:flex-nowrap gap-3 w-full xl:w-auto">
                    <div className="relative w-full md:w-64">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                      <select 
                        value={selectedDept} 
                        onChange={(e) => setSelectedDept(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 bg-white/60 border border-purple-200 rounded-xl outline-none focus:ring-4 focus:ring-purple-100 text-sm font-bold appearance-none cursor-pointer"
                      >
                        <option value="">ทุกแผนก (All Depts)</option>
                        {departmentOptions.map(dept => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                        <ListFilter className="w-3.5 h-3.5 text-purple-400" />
                      </div>
                    </div>

                    <div className="relative w-full md:w-56">
                      <Activity className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                      <select 
                        value={selectedStatus} 
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 bg-white/60 border border-purple-200 rounded-xl outline-none focus:ring-4 focus:ring-purple-100 text-sm font-bold appearance-none cursor-pointer"
                      >
                        <option value="">ทุกสถานะงาน</option>
                        <option value="ยังทำงานอยู่">ยังทำงานอยู่ (Active)</option>
                        <option value="ลาออกแล้ว">ลาออกแล้ว (Resigned)</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                        <ListFilter className="w-3.5 h-3.5 text-purple-400" />
                      </div>
                    </div>

                    {!isUnlocked ? (
                      <form onSubmit={handleUnlockSalary} className="flex items-center gap-2 bg-amber-50/80 backdrop-blur-md p-1.5 rounded-xl border border-amber-100 w-full md:w-auto">
                         <Lock className="w-3.5 h-3.5 text-amber-600 ml-1.5" />
                         <input type="password" placeholder="PIN" value={pin} onChange={(e) => setPin(e.target.value)} className="bg-transparent text-sm font-black outline-none w-16 text-amber-900" />
                         <button type="submit" className="px-4 py-1.5 bg-amber-600 text-white text-[10px] font-black rounded-lg uppercase transition-all hover:bg-amber-700 shadow-sm">Unlock</button>
                      </form>
                    ) : <div className="bg-emerald-50/80 backdrop-blur-md px-4 py-2 rounded-xl border border-emerald-100 flex items-center gap-2 w-full md:w-auto justify-center"><Unlock className="w-4 h-4 text-emerald-600" /><span className="text-[10px] font-black text-emerald-600 uppercase">Financial Active</span></div>}
                  </div>
               </div>

               {/* --- Employee Card Grid with Grouping and 7 columns --- */}
               <div className={`flex-1 overflow-auto p-4 md:p-6 ${isDossierFullscreen ? 'px-10' : ''}`}>
                 {loading ? (
                   <div className="h-full flex flex-col items-center justify-center gap-4">
                     <Loader2 className="w-10 h-10 text-purple-600 animate-spin" />
                     <p className="text-xs font-black text-slate-400 uppercase tracking-widest">กำลังเชื่อมโยงข้อมูลแฟ้มประวัติ...</p>
                   </div>
                 ) : (
                   <>
                     {filteredData.length === 0 ? (
                       <div className="h-full flex flex-col items-center justify-center text-slate-300 py-20">
                         <Search className="w-16 h-16 mb-4 opacity-20" />
                         <p className="text-lg font-black uppercase tracking-[0.2em]">ไม่พบพนักงานที่ค้นหา</p>
                       </div>
                     ) : (
                       <div className="space-y-10 pb-12">
                         {/* FIX: Cast Object.entries(groupedData) to explicit type to fix 'unknown' type errors for employees array length and map */}
                         {(Object.entries(groupedData) as [string, MergedReportData[]][]).map(([dept, employees]) => (
                           <div key={dept} className="space-y-4">
                              {/* Department Header */}
                              <div className="flex items-center gap-3 border-b-2 border-purple-200/50 pb-2">
                                 <Building2 className="w-5 h-5 text-purple-600" />
                                 <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">{dept}</h4>
                                 <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[10px] font-black rounded-md border border-purple-200/50">
                                   {employees.length} คน
                                 </span>
                              </div>

                              {/* 7-Column Grid Layout */}
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3">
                                {employees.map(item => {
                                   const isMale = item.gender === 'ชาย';
                                   const isFemale = item.gender === 'หญิง';
                                   const isResigned = item.workProfile?.employmentStatus === 'ลาออกแล้ว';
                                   
                                   const genderColorClass = isResigned 
                                      ? 'border-slate-200 bg-slate-50/60 grayscale-[0.5]' 
                                      : (isMale ? 'border-blue-200 bg-blue-50/40' : isFemale ? 'border-rose-200 bg-rose-50/40' : 'border-purple-200 bg-white/40');
                                   
                                   const genderTextClass = isResigned 
                                      ? 'text-slate-400' 
                                      : (isMale ? 'text-blue-600' : isFemale ? 'text-rose-600' : 'text-purple-400');
                                   
                                   return (
                                     <div 
                                       key={item.id} 
                                       onClick={() => setSelectedEmployeeId(item.employeeId)}
                                       className={`group relative backdrop-blur-md rounded-2xl border p-3 shadow-sm hover:shadow-xl hover:border-purple-400 hover:-translate-y-1 transition-all cursor-pointer flex flex-col overflow-hidden ${genderColorClass}`}
                                     >
                                        {/* Status Tag for Resigned */}
                                        {isResigned && (
                                          <div className="absolute top-0 left-0 bg-slate-400 text-white px-2 py-0.5 text-[8px] font-black uppercase tracking-tighter rounded-br-lg z-10 shadow-sm">
                                            RESIGNED
                                          </div>
                                        )}

                                        <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <ChevronRight className={`w-4 h-4 ${genderTextClass}`} />
                                        </div>

                                        <div className="flex flex-col items-center text-center gap-2 mb-3">
                                          <div className={`w-14 h-14 rounded-2xl overflow-hidden border bg-white shrink-0 group-hover:scale-105 transition-transform shadow-sm relative ${isMale ? 'border-blue-100' : isFemale ? 'border-rose-100' : 'border-purple-100'}`}>
                                            {item.employeeImage ? (
                                              <img src={item.employeeImage} className="w-full h-full object-cover" alt={item.fullName} />
                                            ) : (
                                              <User className="w-6 h-6 m-4 text-slate-200" />
                                            )}
                                            {/* Gender Icon Overlay */}
                                            {!isResigned && (
                                              <div className={`absolute bottom-0 right-0 p-0.5 rounded-tl-lg shadow-sm bg-white ${genderTextClass}`}>
                                                {isMale ? <Mars className="w-2.5 h-2.5" /> : isFemale ? <Venus className="w-2.5 h-2.5" /> : null}
                                              </div>
                                            )}
                                          </div>
                                          
                                          <div className="flex-1 min-w-0 w-full">
                                            <div className="flex items-center justify-center gap-1 mb-0.5">
                                              <span className={`text-[9px] font-black uppercase tracking-tighter leading-none ${genderTextClass}`}>UID: {item.employeeId}</span>
                                            </div>
                                            <h4 className={`text-[13px] font-black truncate leading-tight group-hover:text-purple-700 transition-colors ${isResigned ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-800'}`} title={item.fullName}>
                                              {item.fullName.split(' ').pop()} 
                                              <span className="block text-[10px] text-slate-400 font-bold mt-0.5">({item.nickname || '-'})</span>
                                            </h4>
                                          </div>
                                        </div>

                                        <div className="mt-auto space-y-1.5 border-t border-purple-100/50 pt-2">
                                           <div className="text-[9px] font-bold text-slate-500 truncate text-center leading-tight">
                                              {item.workProfile?.position || 'ไม่ระบุตำแหน่ง'}
                                           </div>
                                           <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-tight">
                                              <span className="text-purple-300">AGE</span>
                                              <span className={genderTextClass}>{calculateAge(item.birthDateISO)}</span>
                                           </div>
                                        </div>
                                     </div>
                                   );
                                })}
                              </div>
                           </div>
                         ))}
                       </div>
                     )}
                   </>
                 )}
               </div>
             </>
           )}

           {selectedEmployeeId && selectedEmployee && (
             <div className={`flex-1 overflow-y-auto px-6 py-4 animate-fade-in relative ${isDossierFullscreen ? 'px-12' : ''}`}>
                <div className="max-7xl mx-auto space-y-4">
                   
                   {/* 1. Dossier Header */}
                   <div className="bg-white/60 backdrop-blur-md p-5 rounded-[28px] border border-white/60 shadow-sm flex items-center gap-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-6 opacity-[0.02]"><ShieldCheck className="w-64 h-64 text-slate-900" /></div>
                      <div className="w-32 h-32 rounded-[28px] border-4 border-white shadow-lg overflow-hidden shrink-0">
                         {selectedEmployee.employeeImage ? <img src={selectedEmployee.employeeImage} className="w-full h-full object-cover" /> : <User className="w-16 h-16 m-8 text-slate-300" />}
                      </div>
                      <div className="flex-1 relative z-10">
                         <div className="flex flex-wrap items-center gap-4 mb-3">
                            <h2 className={`text-4xl font-black leading-tight ${selectedEmployee.workProfile?.employmentStatus === 'ลาออกแล้ว' ? 'text-slate-400' : 'text-slate-900'}`}>{selectedEmployee.title}{selectedEmployee.fullName}</h2>
                            <span className="px-3 py-0.5 bg-purple-600 text-white text-[10px] font-black rounded-lg uppercase tracking-widest shadow-md">UID: {selectedEmployee.employeeId}</span>
                            <div className={`px-3 py-0.5 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 shadow-sm border ${selectedEmployee.gender === 'ชาย' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                               {selectedEmployee.gender === 'ชาย' ? <Mars className="w-3 h-3" /> : <Venus className="w-3 h-3" />}
                               {selectedEmployee.gender || 'ไม่ระบุเพศ'}
                            </div>
                         </div>
                         <div className="grid grid-cols-2 md:grid-cols-8 gap-3">
                            <div className="bg-white/60 p-2.5 rounded-xl border border-indigo-100 shadow-sm"><p className="text-[11px] font-black text-indigo-400 uppercase tracking-tighter mb-0.5">ชื่อเล่น</p><p className="text-sm font-black text-indigo-700 flex items-center gap-1.5"><Smile className="w-3.5 h-3.5"/> {selectedEmployee.nickname || '-'}</p></div>
                            <div className="bg-white/40 p-2.5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase tracking-tighter mb-0.5">แผนก</p><p className="text-sm font-bold text-slate-700 truncate">{selectedEmployee.department || '-'}</p></div>
                            <div className="bg-rose-50/40 p-2.5 rounded-xl border border-rose-100/50"><p className="text-[11px] font-black text-rose-500 uppercase tracking-tighter mb-0.5">อายุปัจจุบัน</p><p className="text-sm font-bold text-rose-600 flex items-center gap-1.5"><Cake className="w-3.5 h-3.5"/> {calculateAge(selectedEmployee.birthDateISO)}</p></div>
                            <div className="bg-indigo-50/40 p-2.5 rounded-xl border border-indigo-100/50"><p className="text-[11px] font-black text-indigo-500 uppercase tracking-tighter mb-0.5">วันเกิด</p><p className="text-sm font-bold text-indigo-600 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5"/> {formatThaiDate(selectedEmployee.birthDateISO)}</p></div>
                            {/* FIX: Corrected phoneNumber display (was using nickname) */}
                            <div className="bg-white/40 p-2.5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase tracking-tighter mb-0.5">โทรศัพท์</p><p className="text-sm font-bold text-purple-600 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5"/> {selectedEmployee.phoneNumber || '-'}</p></div>
                            <div className="bg-white/40 p-2.5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase tracking-tighter mb-0.5">เลขบัตรประชาชน</p><p className="text-sm font-mono font-bold text-slate-700">{selectedEmployee.idCardNumber || '-'}</p></div>
                            <div className="bg-white/40 p-2.5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase tracking-tighter mb-0.5">อายุงาน</p><p className="text-sm font-bold text-slate-700">{calculateTenure(selectedEmployee.workProfile?.startDate)}</p></div>
                            <div className={`p-2.5 rounded-xl border shadow-sm ${selectedEmployee.workProfile?.employmentStatus === 'ลาออกแล้ว' ? 'bg-slate-100 border-slate-200' : 'bg-emerald-50/40 border-emerald-100'}`}>
                               <p className={`text-[11px] font-black uppercase tracking-tighter mb-0.5 ${selectedEmployee.workProfile?.employmentStatus === 'ลาออกแล้ว' ? 'text-slate-400' : 'text-emerald-500'}`}>สถานะงาน</p>
                               <p className={`text-sm font-bold uppercase ${selectedEmployee.workProfile?.employmentStatus === 'ลาออกแล้ว' ? 'text-slate-500' : 'text-emerald-600'}`}>{selectedEmployee.workProfile?.employmentStatus || 'ยังทำงานอยู่'}</p>
                            </div>
                         </div>
                      </div>
                   </div>

                   {/* 2. Three-Column Main Body */}
                   <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      
                      {/* Column 1: Background & Location */}
                      <div className="space-y-4">
                         <div 
                           className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm relative overflow-hidden cursor-pointer hover:border-purple-400 transition-all group/card"
                           onClick={() => setActiveDetail('address')}
                         >
                            <div className="absolute top-0 right-0 p-3 opacity-0 group-hover/card:opacity-100 transition-opacity"><ZoomIn className="w-5 h-5 text-purple-400" /></div>
                            <h4 className="font-black text-sm text-slate-800 flex items-center gap-2.5 mb-3 border-b border-purple-50/50 pb-2"><MapPinned className="w-5 h-5 text-rose-500" /> ข้อมูลพื้นฐาน & ที่อยู่</h4>
                            <div className="space-y-3">
                               <div className="bg-white/40 p-3 rounded-xl border border-white/40">
                                  <p className="text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-tight">รายละเอียดสถานที่ตั้ง</p>
                                  {selectedEmployee.address ? (
                                    <p className="text-base font-medium text-slate-600 leading-snug truncate">
                                      {selectedEmployee.address.houseNumber} ต.{selectedEmployee.address.subDistrict} อ.{selectedEmployee.address.district}...
                                    </p>
                                  ) : <p className="text-sm text-slate-300 italic py-1">ไม่มีข้อมูลที่อยู่</p>}
                               </div>
                               <div className="grid grid-cols-2 gap-2">
                                  <div className="bg-white/40 p-2.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-0.5">ชื่อเล่น</p><p className="text-base font-bold text-slate-700">{selectedEmployee.nickname || '-'}</p></div>
                                  <div className="bg-white/40 p-2.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-0.5">เพศ</p><p className="text-base font-bold text-slate-700">{selectedEmployee.gender || '-'}</p></div>
                               </div>
                            </div>
                         </div>
                         <div 
                           className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm cursor-pointer hover:border-purple-400 transition-all group/card"
                           onClick={() => setActiveDetail('education')}
                         >
                            <div className="flex justify-between items-center mb-3 border-b border-purple-50/50 pb-2">
                               <h4 className="font-black text-sm text-slate-800 flex items-center gap-2.5"><GraduationCap className="w-5 h-5 text-amber-500" /> การศึกษา</h4>
                               <ZoomIn className="w-4 h-4 text-slate-300 group-hover/card:text-purple-400 transition-colors" />
                            </div>
                            {selectedEmployee.education ? (
                              <div className="space-y-2">
                                 <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">วุฒิการศึกษาสูงสุด</p><p className="text-base font-bold text-slate-700 leading-tight">{selectedEmployee.education.highestLevel}</p></div>
                                 <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">สถานศึกษา</p><p className="text-base font-semibold text-slate-600 truncate leading-tight">{selectedEmployee.education.institution}</p></div>
                              </div>
                            ) : <p className="text-sm text-slate-300 italic">ไม่มีข้อมูลการศึกษา</p>}
                         </div>
                      </div>

                      {/* Column 2: Employment & Finance */}
                      <div className="space-y-4">
                         <div 
                           className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm cursor-pointer hover:border-purple-400 transition-all group/card"
                           onClick={() => setActiveDetail('employment')}
                         >
                            <div className="flex justify-between items-center mb-3 border-b border-purple-50/50 pb-2">
                               <h4 className="font-black text-sm text-slate-800 flex items-center gap-2.5"><Briefcase className="w-5 h-5 text-purple-600" /> สัญญาจ้าง & การเงิน</h4>
                               <ZoomIn className="w-4 h-4 text-slate-300 group-hover/card:text-purple-400 transition-colors" />
                            </div>
                            <div className="grid grid-cols-2 gap-3 mb-3">
                               <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">วันที่เริ่มงาน</p><p className="text-base font-bold text-slate-800">{formatThaiDate(selectedEmployee.workProfile?.startDate)}</p></div>
                               <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">ประเภทการจ้าง</p><p className="text-base font-bold text-slate-700 truncate">{selectedEmployee.workProfile?.employmentType || '-'}</p></div>
                            </div>
                            <div className="bg-purple-50/60 backdrop-blur-md p-3 rounded-xl border border-purple-100/50 flex items-center justify-between mb-3 shadow-inner">
                               <div><p className="text-[10px] font-black text-purple-400 uppercase mb-0.5">เงินเดือน/ค่าจ้าง</p>
                               <span className={`text-xl font-black ${isUnlocked ? 'text-purple-700' : 'text-slate-300'}`}>{isUnlocked ? `฿${selectedEmployee.workProfile?.salary?.toLocaleString()}` : '••••••••'}</span></div>
                               {!isUnlocked && <Lock className="w-4 h-4 text-slate-300" />}
                            </div>
                            <div className="flex items-center gap-2.5 text-sm bg-white/40 p-2.5 rounded-xl border border-white/40">
                               <Activity className={`w-4 h-4 ${selectedEmployee.workProfile?.employmentStatus === 'ลาออกแล้ว' ? 'text-slate-400' : 'text-emerald-500'}`} />
                               <span className="font-black uppercase tracking-tight text-slate-600">{selectedEmployee.workProfile?.employmentStatus || 'ยังทำงานอยู่'}</span>
                            </div>
                         </div>
                         <div className="bg-emerald-50/60 backdrop-blur-md p-4 rounded-2xl border border-emerald-100/50 shadow-sm">
                            <div className="flex items-center justify-between mb-2">
                               <h4 className="font-black text-sm text-emerald-800 flex items-center gap-2.5"><BookOpen className="w-5 h-5" /> Work Instruction</h4>
                               <ExternalLink className="w-4 h-4 text-emerald-400" />
                            </div>
                            {selectedEmployee.workPermission?.jobDescriptionUrl ? (
                               <a href={selectedEmployee.workPermission.jobDescriptionUrl} target="_blank" rel="noreferrer" className="text-[10px] font-black text-white bg-emerald-600 px-4 py-2.5 rounded-xl flex items-center justify-center gap-2.5 hover:bg-emerald-700 transition-colors uppercase tracking-widest shadow-md">เปิดดูคู่มือปฏิบัติงาน</a>
                            ) : <p className="text-[10px] text-emerald-400 italic">ยังไม่ได้ระบุลิงก์ JD</p>}
                         </div>
                      </div>

                      {/* Column 3: Stats & Performance */}
                      <div className="space-y-4">
                         <div 
                           className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm cursor-pointer hover:border-purple-400 transition-all group/card"
                           onClick={() => setActiveDetail('leaves')}
                         >
                            <div className="flex justify-between items-center mb-3 border-b border-purple-50/50 pb-2">
                               <h4 className="font-black text-sm text-slate-800 flex items-center gap-2.5"><History className="w-5 h-5 text-purple-600" /> การลางาน</h4>
                               <ZoomIn className="w-4 h-4 text-slate-300 group-hover/card:text-purple-400 transition-colors" />
                            </div>
                            <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                               <div className="bg-red-50/60 py-2 rounded-xl border border-red-100/50"><p className="text-[9px] font-black text-red-400 uppercase">ป่วย</p><p className="text-base font-black text-red-600">{Array.isArray(selectedEmployee.leaves) ? selectedEmployee.leaves.filter(l => l.leaveType === 'Sick' && l.status === 'Approved').length : 0}</p></div>
                               <div className="bg-blue-50/60 py-2 rounded-xl border border-blue-100/50"><p className="text-[9px] font-black text-blue-400 uppercase">กิจ</p><p className="text-base font-black text-blue-600">{Array.isArray(selectedEmployee.leaves) ? selectedEmployee.leaves.filter(l => l.leaveType === 'Personal' && l.status === 'Approved').length : 0}</p></div>
                               <div className="bg-purple-50/60 py-2 rounded-xl border border-purple-100/50"><p className="text-[9px] font-black text-purple-400 uppercase">คลอด</p><p className="text-base font-black text-blue-600">{Array.isArray(selectedEmployee.leaves) ? selectedEmployee.leaves.filter(l => l.leaveType === 'Maternity' && l.status === 'Approved').length : 0}</p></div>
                            </div>
                            <div className="space-y-1.5">
                               {Array.isArray(selectedEmployee.leaves) && selectedEmployee.leaves.slice(0, 1).map((l, i) => (
                                 <div key={i} className="flex justify-between items-center text-[11px] p-2 bg-white/40 rounded-lg border border-white/40">
                                    <span className="font-bold text-slate-600 truncate mr-3">รายการล่าสุด ({new Date(l.startDateTime).toLocaleDateString('th-TH', {day:'numeric', month:'short'})})</span>
                                    <span className="text-[9px] font-black text-emerald-600 uppercase shrink-0">VIEW</span>
                                 </div>
                               ))}
                            </div>
                         </div>
                         <div 
                           className="bg-white/60 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm cursor-pointer hover:border-purple-400 transition-all group/card"
                           onClick={() => setActiveDetail('training')}
                         >
                            <div className="flex justify-between items-center mb-3 border-b border-purple-50/50 pb-2">
                               <h4 className="font-black text-sm text-slate-800 flex items-center gap-2.5"><Award className="w-5 h-5 text-amber-500" /> ประวัติอบรม</h4>
                               <ZoomIn className="w-4 h-4 text-slate-300 group-hover/card:text-purple-400 transition-colors" />
                            </div>
                            <div className="max-h-24 overflow-hidden space-y-2">
                               {Array.isArray(selectedEmployee.training) && (selectedEmployee.training as TrainingRecord[]).length > 0 ? (
                                 (selectedEmployee.training as TrainingRecord[]).slice(0, 1).map((t, idx) => (
                                   <div key={idx} className="p-2.5 bg-white/40 rounded-xl border border-white/40 flex items-center gap-2.5">
                                      <div className="p-1.5 bg-white rounded-lg border border-amber-100 text-amber-500 shadow-sm"><Microscope className="w-3.5 h-3.5" /></div>
                                      <div className="flex-1 min-w-0">
                                         <p className="text-[11px] font-bold text-slate-700 truncate leading-tight">{t.courseName}</p>
                                      </div>
                                   </div>
                                 ))
                               ) : null}
                               {(!Array.isArray(selectedEmployee.training) || (selectedEmployee.training as TrainingRecord[]).length === 0) && <p className="text-[11px] text-center text-slate-300 py-2 italic">ไม่มีข้อมูล</p>}
                            </div>
                         </div>
                      </div>
                   </div>

                   {/* 3. Document Gallery */}
                   <div className="bg-white/60 backdrop-blur-md p-4 rounded-[28px] border border-white/60 shadow-sm">
                      <div className="flex items-center justify-between mb-3 px-1">
                         <h4 className="font-black text-[11px] text-slate-400 uppercase tracking-widest">Digital Assets & Documents</h4>
                         <span className="text-[10px] font-bold text-purple-400 uppercase">{getAllEmployeeImages(selectedEmployee).length} Files Attached</span>
                      </div>
                      <div className="flex gap-4 overflow-x-auto pb-1 custom-scrollbar">
                         {getAllEmployeeImages(selectedEmployee).map((img, idx) => (
                           <div key={idx} className="shrink-0 flex flex-col items-center gap-1.5 group cursor-pointer" onClick={() => setPreviewImage(img.url)}>
                              <div className="w-20 h-28 bg-white/60 rounded-xl border border-white/60 overflow-hidden relative group-hover:shadow-lg transition-all">
                                 <img src={img.url} className="w-full h-full object-cover" alt={img.label} />
                                 <div className="absolute inset-0 bg-purple-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"><Eye className="w-6 h-6" /></div>
                              </div>
                              <span className="text-[9px] font-black text-slate-500 uppercase truncate w-20 text-center">{img.label}</span>
                           </div>
                         ))}
                      </div>
                   </div>
                </div>

                {/* --- Detail Overlays --- */}
                {activeDetail && (
                   <div className="absolute inset-0 z-40 bg-purple-50/95 backdrop-blur-xl p-6 md:p-10 animate-fade-in overflow-y-auto">
                      <div className="max-w-4xl mx-auto">
                         <div className="flex justify-between items-center mb-8 border-b border-purple-200/50 pb-6">
                            <div className="flex items-center gap-5">
                               <div className="p-3.5 bg-purple-600 text-white rounded-2xl shadow-xl">
                                  {activeDetail === 'address' && <MapPinned className="w-8 h-8" />}
                                  {activeDetail === 'education' && <GraduationCap className="w-8 h-8" />}
                                  {activeDetail === 'employment' && <Briefcase className="w-8 h-8" />}
                                  {activeDetail === 'leaves' && <History className="w-8 h-8" />}
                                  {activeDetail === 'training' && <Award className="w-8 h-8" />}
                               </div>
                               <div>
                                  <h3 className="text-3xl font-black text-slate-900">
                                     {activeDetail === 'address' && 'รายละเอียดข้อมูลพื้นฐาน'}
                                     {activeDetail === 'education' && 'ประวัติการศึกษา'}
                                     {activeDetail === 'employment' && 'สัญญาจ้างและเงินเดือน'}
                                     {activeDetail === 'leaves' && 'ประวัติการลาทั้งหมด'}
                                     {activeDetail === 'training' && 'ประวัติการอบรม'}
                                  </h3>
                                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">Official Detailed Dossier Segment • FireView System</p>
                               </div>
                            </div>
                            <button 
                               onClick={() => setActiveDetail(null)}
                               className="p-2.5 bg-white border border-slate-200 rounded-full text-slate-400 hover:text-red-500 shadow-sm transition-all active:scale-95"
                            ><X className="w-7 h-7" /></button>
                         </div>

                         <div className="bg-white/80 backdrop-blur-md p-6 md:p-8 rounded-[32px] border border-white/60 shadow-2xl space-y-8 animate-scale-in">
                            {activeDetail === 'address' && (
                               <div className="space-y-8">
                                  {selectedEmployee.address && (
                                    <div className="bg-rose-50/60 backdrop-blur-md p-6 rounded-2xl border border-rose-100/50 flex items-start gap-5">
                                      <div className="p-3.5 bg-white rounded-xl shadow-sm text-rose-500 border border-rose-100 shrink-0"><Home className="w-6 h-6" /></div>
                                      <div>
                                          <h5 className="text-[11px] font-black text-rose-400 uppercase tracking-[0.2em] mb-1">Full Address (Thai)</h5>
                                          <p className="text-xl font-bold text-slate-800 leading-snug">
                                            บ้านเลขที่ {selectedEmployee.address.houseNumber} {selectedEmployee.address.villageInfo || ''} 
                                            แขวง/ตำบล{selectedEmployee.address.subDistrict} เขต/อำเภอ{selectedEmployee.address.district} 
                                            จังหวัด{selectedEmployee.address.province} {selectedEmployee.address.postalCode}
                                          </p>
                                      </div>
                                    </div>
                                  )}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                     <div className="space-y-6">
                                        <h5 className="font-black text-purple-600 uppercase text-xs tracking-widest border-l-4 border-purple-600 pl-3">Registered Data Fields</h5>
                                        <div className="grid grid-cols-2 gap-3">
                                           <div className="bg-white/40 p-3.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">ชื่อเล่น (Nickname)</p><p className="text-base font-bold text-slate-800">{selectedEmployee.nickname || '-'}</p></div>
                                           <div className="bg-white/40 p-3.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">วันเกิดพนักงาน</p><p className="text-[13px] font-bold text-slate-800">{formatThaiDate(selectedEmployee.birthDateISO)}</p></div>
                                           <div className="bg-white/40 p-3.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">เพศ</p><p className="text-base font-bold text-slate-700">{selectedEmployee.gender || '-'}</p></div>
                                           {selectedEmployee.address && (
                                             <>
                                              <div className="bg-white/40 p-3.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">ตำบล/แขวง</p><p className="text-base font-bold text-slate-800 truncate">{selectedEmployee.address.subDistrict}</p></div>
                                              <div className="bg-white/40 p-3.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">อำเภอ/เขต</p><p className="text-base font-bold text-slate-800 truncate">{selectedEmployee.address.district}</p></div>
                                              <div className="bg-white/40 p-3.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">จังหวัด</p><p className="text-base font-bold text-slate-800 truncate">{selectedEmployee.address.province}</p></div>
                                              <div className="bg-white/40 p-3.5 rounded-xl border border-white/40"><p className="text-[10px] font-black text-slate-400 uppercase mb-1">รหัสไปรษณีย์</p><p className="font-mono text-base font-bold text-slate-800">{selectedEmployee.address.postalCode}</p></div>
                                             </>
                                           )}
                                        </div>
                                     </div>
                                     <div className="space-y-6">
                                        <h5 className="font-black text-slate-900 uppercase text-xs tracking-widest border-l-4 border-slate-900 pl-3">Official Proof Documents</h5>
                                        <div className="grid grid-cols-2 gap-4">
                                           <div className="bg-white/40 p-4 rounded-2xl border border-white/40">
                                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2"><FileText className="w-3.5 h-3.5" /> ทะเบียนบ้าน</span>
                                              <div className="aspect-[1.2/1] bg-white rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center group cursor-pointer" onClick={() => selectedEmployee.address?.houseRegistrationImage && setPreviewImage(selectedEmployee.address.houseRegistrationImage)}>
                                                 {selectedEmployee.address?.houseRegistrationImage ? (
                                                   <img src={selectedEmployee.address.houseRegistrationImage} className="w-full h-full object-contain" />
                                                 ) : <ImageIcon className="w-8 h-8 text-slate-100" />}
                                              </div>
                                           </div>
                                           <div className="bg-white/40 p-4 rounded-2xl border border-white/40">
                                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2"><Map className="w-3.5 h-3.5" /> แผนที่</span>
                                              <div className="aspect-[1.2/1] bg-white rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center group cursor-pointer" onClick={() => selectedEmployee.address?.mapImage && setPreviewImage(selectedEmployee.address.mapImage)}>
                                                 {selectedEmployee.address?.mapImage ? (
                                                   <img src={selectedEmployee.address.mapImage} className="w-full h-full object-contain" />
                                                 ) : <MapPinned className="w-8 h-8 text-slate-100" />}
                                              </div>
                                           </div>
                                        </div>
                                     </div>
                                  </div>
                               </div>
                            )}
                            {activeDetail === 'education' && selectedEmployee.education && (
                               <div className="space-y-8">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                     <div className="bg-white/40 p-5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase mb-1">ระดับสูงสุด</p><p className="text-xl font-black text-purple-700">{selectedEmployee.education.highestLevel}</p></div>
                                     <div className="md:col-span-2 bg-white/40 p-5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase mb-1">สถาบันการศึกษา</p><p className="text-xl font-black text-slate-800 truncate">{selectedEmployee.education.institution}</p></div>
                                     <div className="bg-white/40 p-5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase mb-1">คณะ/สาขาวิชา</p><p className="text-lg font-bold text-slate-700 truncate">{selectedEmployee.education.facultyMajor || '-'}</p></div>
                                     <div className="bg-white/40 p-5 rounded-xl border border-white/40"><p className="text-[11px] font-black text-slate-400 uppercase tracking-tighter mb-1">จบการศึกษา (พ.ศ.)</p><p className="text-lg font-bold text-slate-700">25{selectedEmployee.education.graduationYear}</p></div>
                                  </div>
                                  <div className="p-6 bg-amber-50/60 backdrop-blur-md rounded-2xl border border-amber-100/50">
                                     <h6 className="font-black text-amber-800 text-[11px] uppercase tracking-widest mb-4 flex items-center gap-2.5"><Award className="w-5 h-5"/> ทักษะความชำนาญพิเศษ (Skills Inventory)</h6>
                                     <div className="text-slate-700 text-base leading-snug whitespace-pre-wrap font-medium">
                                        {selectedEmployee.education.skills || 'ไม่มีข้อมูลทักษะ'}
                                     </div>
                                  </div>
                               </div>
                            )}
                            {activeDetail === 'employment' && selectedEmployee.workProfile && (
                               <div className="space-y-8">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                     <div className="space-y-5">
                                        <h5 className="font-black text-emerald-600 uppercase text-xs tracking-widest border-l-4 border-emerald-600 pl-3">Contractual Info</h5>
                                        <div className="bg-white/40 p-5 rounded-xl border border-white/40 space-y-4">
                                           <div><p className="text-[11px] font-black text-slate-400 uppercase mb-0.5">วันที่เริ่มงาน</p><p className="text-lg font-bold text-slate-800">{formatThaiDate(selectedEmployee.workProfile.startDate)}</p></div>
                                           <div><p className="text-[11px] font-black text-slate-400 uppercase mb-0.5">ประเภทพนักงาน</p><p className="text-lg font-bold text-slate-800">{selectedEmployee.workProfile.employmentType}</p></div>
                                           <div><p className="text-[11px] font-black text-slate-400 uppercase mb-0.5">สังกัดแผนก</p><p className="text-lg font-bold text-purple-600">{selectedEmployee.department}</p></div>
                                        </div>
                                     </div>
                                     <div className="space-y-5">
                                        <h5 className="font-black text-purple-600 uppercase text-xs tracking-widest border-l-4 border-purple-600 pl-3">Payroll Identity</h5>
                                        <div className="bg-purple-900 text-white p-6 rounded-[28px] shadow-2xl space-y-6 relative overflow-hidden">
                                           <div className="absolute top-0 right-0 p-5 opacity-10"><Banknote className="w-24 h-24" /></div>
                                           <div><p className="text-[11px] font-black opacity-50 uppercase mb-1">ค่าตอบแทนปัจจุบัน</p><p className="text-4xl font-black">{isUnlocked ? `฿ ${selectedEmployee.workProfile.salary.toLocaleString()}` : 'PROTECTED'}</p></div>
                                           <div><p className="text-[11px] font-black opacity-50 uppercase mb-1">เลขบัญชีธนาคาร</p><p className="text-xl font-mono font-bold tracking-widest">{selectedEmployee.workProfile.bankAccountNumber || 'NOT REGISTERED'}</p></div>
                                        </div>
                                     </div>
                                  </div>
                               </div>
                            )}
                         </div>
                         
                         <div className="mt-8 flex justify-center">
                            <button 
                               onClick={() => setActiveDetail(null)}
                               className="px-10 py-3 bg-purple-900 text-white rounded-xl text-[11px] font-black uppercase tracking-widest shadow-2xl shadow-purple-200 hover:bg-black transition-all flex items-center gap-2.5 active:scale-95"
                            ><ArrowLeft className="w-4 h-4"/> กลับสู่ แฟ้มข้อมูลประวัติบุคคล หลัก</button>
                         </div>
                      </div>
                   </div>
                )}
             </div>
           )}
        </div>

        {/* Mini Footer */}
        <div className={`px-8 py-2.5 border-t border-purple-100/50 bg-white/40 flex justify-between items-center ${isDossierFullscreen ? 'px-16' : ''}`}>
           <div className="flex items-center gap-3">
             <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">แฟ้มข้อมูลประวัติบุคคล (Enterprise Dossier) v3.0</p>
             <div className="h-3 w-px bg-purple-200"></div>
             <p className="text-[9px] font-black text-purple-300 uppercase tracking-widest">Advanced Filter Active</p>
           </div>
           <p className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Security: {isUnlocked ? 'ADMINISTRATIVE' : 'PROTECTED'}</p>
        </div>
      </div>

      {/* Image Preview Overlay */}
      {previewImage && (
        <div className="fixed inset-0 z-[100] bg-slate-950/95 flex flex-col items-center justify-center p-12 animate-fade-in" onClick={() => setPreviewImage(null)}>
           <button onClick={() => setPreviewImage(null)} className="absolute top-10 right-10 p-4 text-white hover:bg-white/10 rounded-full transition-colors"><X className="w-10 h-10" /></button>
           <img src={previewImage} className="max-w-full max-h-full object-contain shadow-2xl rounded-2xl" alt="Full Preview" />
        </div>
      )}
    </div>
  );
};
