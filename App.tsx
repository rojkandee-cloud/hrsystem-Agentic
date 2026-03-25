
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Database, Search, RefreshCw, AlertCircle, Layers, UserPlus, LayoutGrid, Table as TableIcon, Pencil, Trash2, User, Loader2, Cake, MapPin, GraduationCap, Menu, X, Briefcase, ScrollText, History, Wifi, WifiOff, Clock, Lock, Unlock, QrCode, ScanLine, Filter, BarChart3, PieChart, Building2, DownloadCloud, BookOpen, Monitor, Smartphone, CreditCard, Maximize2, Minimize2, FileSpreadsheet, Calendar, CalendarClock, MessageCircle, Activity, ShieldCheck, Zap } from 'lucide-react';
import { fetchCollectionData, addDocumentToCollection, setDocumentWithId, deleteDocumentFromCollection, fetchAllSpecifiedCollections } from './services/firebase';
import { askCrossCollectionQuestion } from './services/geminiService';
import { FirestoreDoc, FetchStatus, DepartmentData, WorkProfileData } from './types';
import { InsightPanel } from './components/InsightPanel';
import { AddDocumentDialog } from './components/AddDocumentDialog';
import { EmployeeFormDialog } from './components/EmployeeFormDialog';
import { EmployeeTag } from './components/EmployeeTag';
import { ConfirmDialog } from './components/ConfirmDialog';
import { AddressFormDialog } from './components/AddressFormDialog';
import { EducationFormDialog } from './components/EducationFormDialog';
import { WorkPermissionDialog } from './components/WorkPermissionDialog';
import { WorkProfileDialog } from './components/WorkProfileDialog';
import { LeaveHistoryDialog } from './components/LeaveHistoryDialog';
import { CompanyLeaveReportDialog } from './components/CompanyLeaveReportDialog';
import { WorkforceDashboardDialog } from './components/WorkforceDashboardDialog';
import { WorkPermissionDashboardDialog } from './components/WorkPermissionDashboardDialog';
import { DepartmentFormDialog } from './components/DepartmentFormDialog';
import { DepartmentCard } from './components/DepartmentCard';
import { DepartmentPositionsDialog } from './components/DepartmentPositionsDialog';
import { JobPositionDashboard } from './components/JobPositionDashboard';
import { AiAssistant } from './components/AiAssistant';
import { IdCardGeneratorDialog } from './components/IdCardGeneratorDialog';
import { AllEmployeeReportDialog } from './components/AllEmployeeReportDialog';
import { WorkCalendarDialog } from './components/WorkCalendarDialog';
import { LineAiBridgeDialog } from './components/LineAiBridgeDialog';

const DEFAULT_COLLECTION = "employees";
const SECURE_PIN = "0005284015";

const ALLOWED_COLLECTIONS = [
  { id: "employees", label: "ข้อมูลพนักงาน (Employees)" },
  { id: "departments", label: "ข้อมูลแผนก (Departments)" },
  { id: "job_positions", label: "ตำแหน่งงาน (Job Positions)" },
  { id: "education", label: "การศึกษา (Education)" },
  { id: "addresses", label: "ที่อยู่ (Addresses)" },
  { id: "history", label: "ประวัติการลา (Leave History)" },
  { id: "work_permissions", label: "ใบอนุญาตทำงาน (Permissions)" },
  { id: "work_profiles", label: "ข้อมูลการจ้างงาน (Profiles)" },
  { id: "work_timing", label: "ปฏิทินวันทำงาน (Schedule)" },
];

const getOS = () => {
  const userAgent = window.navigator.userAgent;
  const platform = (window.navigator as any).platform;
  const macosPlatforms = ['Macintosh', 'MacIntel', 'MacPPC', 'Mac68K'];
  const windowsPlatforms = ['Win32', 'Win64', 'Windows', 'WinCE'];
  const iosPlatforms = ['iPhone', 'iPad', 'iPod'];
  let os = 'Unknown OS';
  if (macosPlatforms.indexOf(platform) !== -1) os = 'macOS';
  else if (iosPlatforms.indexOf(platform) !== -1) os = 'iOS';
  else if (windowsPlatforms.indexOf(platform) !== -1) os = 'Windows';
  else if (/Android/.test(userAgent)) os = 'Android';
  else if (!os && /Linux/.test(platform)) os = 'Linux';
  return os;
};

export default function App() {
  const [collectionName, setCollectionName] = useState(DEFAULT_COLLECTION);
  const [isCollectionLocked, setIsCollectionLocked] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [showPinInput, setShowPinInput] = useState(false);
  const [documents, setDocuments] = useState<FirestoreDoc[]>([]);
  const [workProfiles, setWorkProfiles] = useState<WorkProfileData[]>([]);
  const [departmentList, setDepartmentList] = useState<string[]>([]);
  const [status, setStatus] = useState<FetchStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [employmentStatusFilter, setEmploymentStatusFilter] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [osName, setOsName] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<FirestoreDoc | null>(null);
  const [isDepartmentModalOpen, setIsDepartmentModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<DepartmentData | null>(null);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressTarget, setAddressTarget] = useState<{id: string, name: string} | null>(null);
  const [isEducationModalOpen, setIsEducationModalOpen] = useState(false);
  const [educationTarget, setEducationTarget] = useState<{id: string, name: string} | null>(null);
  const [isWorkPermissionModalOpen, setIsWorkPermissionModalOpen] = useState(false);
  const [workPermissionTarget, setWorkPermissionTarget] = useState<{id: string, name: string} | null>(null);
  const [isWorkProfileModalOpen, setIsWorkProfileModalOpen] = useState(false);
  const [workProfileTarget, setWorkProfileTarget] = useState<{id: string, name: string} | null>(null);
  const [isLeaveHistoryModalOpen, setIsLeaveHistoryModalOpen] = useState(false);
  const [leaveHistoryTarget, setLeaveHistoryTarget] = useState<{id: string, name: string} | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isWorkforceModalOpen, setIsWorkforceModalOpen] = useState(false);
  const [isIdCardGeneratorOpen, setIsIdCardGeneratorOpen] = useState(false);
  const [isAllEmployeeReportOpen, setIsAllEmployeeReportOpen] = useState(false);
  const [initialDossierId, setInitialDossierId] = useState<string | null>(null);
  const [isWorkCalendarOpen, setIsWorkCalendarOpen] = useState(false);
  const [isLineBridgeOpen, setIsLineBridgeOpen] = useState(false);
  
  // Job & Position states
  const [isWorkPermissionDashboardOpen, setIsWorkPermissionDashboardOpen] = useState(false);
  const [isJobPositionDashboardOpen, setIsJobPositionDashboardOpen] = useState(false);
  const [deptPositionsTarget, setDeptPositionsTarget] = useState<{id: string, name: string} | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    setOsName(getOS());
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(timer);
    };
  }, []);

  const loadDepartmentsForFilter = async () => {
    try {
      const deptDocs = await fetchCollectionData('departments');
      const depts = deptDocs.map(d => (d as unknown as DepartmentData).name).sort();
      setDepartmentList(depts);
    } catch (e) { console.warn(e); }
  };

  const loadData = async (name: string) => {
    setStatus('loading');
    setErrorMsg(null);
    try {
      const data = await fetchCollectionData(name);
      setDocuments(data);
      
      const profiles = await fetchCollectionData('work_profiles');
      setWorkProfiles(profiles as unknown as WorkProfileData[]);

      if (name === 'employees') {
        const uniqueDepts = Array.from(new Set(data.map(d => d.department).filter(Boolean))).sort() as string[];
        setDepartmentList(uniqueDepts);
      } else if (name !== 'departments') {
        loadDepartmentsForFilter();
      } else {
        setDepartmentList(data.map(d => (d as unknown as DepartmentData).name).sort());
      }
      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err.message || "Failed to fetch data.");
    }
  };

  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      const lowerTerm = searchTerm.toLowerCase().trim();
      if (departmentFilter && doc.department !== departmentFilter) return false;
      if (collectionName === 'employees' && employmentStatusFilter) {
        const profile = workProfiles.find(p => p.employeeId === doc.employeeId || p.id === doc.employeeId);
        const status = profile?.employmentStatus || 'ยังทำงานอยู่';
        if (status !== employmentStatusFilter) return false;
      }
      if (lowerTerm === '') return true;
      if (collectionName === 'employees') {
        const targetValues = [doc.employeeId, doc.fullName, doc.nickname];
        return targetValues.some(val => val && String(val).toLowerCase().includes(lowerTerm));
      }
      return Object.entries(doc).some(([key, val]) => {
         const excludedKeys = ['image', 'signature', 'qrcode', 'base64'];
         if (excludedKeys.some(ex => key.toLowerCase().includes(ex))) return false;
         return val && String(val).toLowerCase().includes(lowerTerm);
      });
    });
  }, [documents, searchTerm, departmentFilter, employmentStatusFilter, collectionName, workProfiles]);

  const activeEmployeesForCards = useMemo(() => {
    return documents.filter(emp => {
      const profile = workProfiles.find(p => p.employeeId === emp.employeeId || p.id === emp.id);
      const status = profile?.employmentStatus || 'ยังทำงานอยู่';
      return status === 'ยังทำงานอยู่';
    });
  }, [documents, workProfiles]);

  const handleUnlockCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === SECURE_PIN) { setIsCollectionLocked(false); setShowPinInput(false); setPinInput(''); setPinError(false); } else { setPinError(true); setPinInput(''); }
  };

  const handleCollectionSelect = (e: React.ChangeEvent<HTMLSelectElement>) => { 
    const newCol = e.target.value; 
    setCollectionName(newCol); 
    loadData(newCol); 
  };

  const handleGlobalAsk = async (question: string): Promise<any> => { 
    try { 
      const colNames = ALLOWED_COLLECTIONS.map(c => c.id); 
      const allData = await fetchAllSpecifiedCollections(colNames); 
      return await askCrossCollectionQuestion(allData, question); 
    } catch (e) { return "เกิดข้อผิดพลาดในการค้นหาข้อมูล"; } 
  };

  const handleSaveEmployee = async (id: string, data: any) => { 
    if (!isOnline) throw new Error("Offline"); 
    await setDocumentWithId('employees', id, data); 
    await loadData('employees'); 
    setEditingEmployee(null); 
  };

  const handleSaveDepartment = async () => { 
    await loadData('departments'); 
    setEditingDepartment(null); 
  };

  const handleEditEmployee = (employee: FirestoreDoc) => { 
    setEditingEmployee(employee); 
    setIsEmployeeModalOpen(true); 
  };

  const handleEditDepartment = (dept: DepartmentData) => { 
    setEditingDepartment(dept); 
    setIsDepartmentModalOpen(true); 
  };

  const executeDelete = async () => { 
    if (!deleteTargetId) return; 
    setIsDeleting(true); 
    try { 
      await deleteDocumentFromCollection(collectionName, deleteTargetId); 
      setDocuments(prev => prev.filter(doc => doc.id !== deleteTargetId || (collectionName === 'departments' && (doc as unknown as DepartmentData).departmentId !== deleteTargetId))); 
      setIsConfirmDialogOpen(false); 
      setDeleteTargetId(null); 
      if (collectionName === 'departments') loadData('departments');
    } catch (err: any) { 
      console.error(err); 
    } finally { 
      setIsDeleting(false); 
    } 
  };

  const handleViewDossier = (employeeId: string) => { 
    setInitialDossierId(employeeId); 
    setIsAllEmployeeReportOpen(true); 
  };

  const handleManageDeptPositions = (dept: DepartmentData) => {
    setDeptPositionsTarget({ id: dept.departmentId, name: dept.name });
  };

  useEffect(() => { loadData(collectionName); }, []);

  return (
    <div className="min-h-screen bg-transparent flex flex-col font-sans text-slate-900">
      <div className={`sticky top-0 z-[40] ${isOnline ? 'bg-emerald-600/90' : 'bg-red-600/90'} backdrop-blur-md text-white flex flex-col sm:flex-row items-center justify-between gap-2 py-1.5 px-6 text-xs font-bold shadow-md`}>
        <div className="flex items-center gap-2">
           {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
           <span>สถานะ: {isOnline ? 'ออนไลน์ (พร้อมใช้งาน)' : 'ออฟไลน์'}</span>
        </div>
        <div className="flex items-center gap-4 bg-white/10 px-3 py-1 rounded-full border border-white/20">
           <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5" /><span>{currentTime.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
           <div className="w-px h-3 bg-white/20"></div>
           <div className="flex items-center gap-2 font-mono"><Clock className="w-3.5 h-3.5" /><span className="text-[13px] tracking-widest">{currentTime.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} น.</span></div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1">
        {isSidebarOpen && (
          <aside className="w-full md:w-72 bg-white/85 backdrop-blur-md border-r border-amber-900/10 flex flex-col shrink-0 sticky top-[64px] h-[calc(100vh-64px)] z-40">
            <div className="p-5 border-b border-amber-900/5 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-indigo-600"><div className="p-1.5 bg-indigo-50/80 rounded-lg"><Database className="w-5 h-5" /></div><span className="font-bold text-lg tracking-tight">FireView</span></div>
              <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-1.5 text-slate-400 hover:bg-slate-100/50 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-4 flex-1 flex flex-col gap-1.5 overflow-y-auto scrollbar-hide">
              {/* Primary Action Button */}
              {collectionName === 'departments' ? (
                <button onClick={() => setIsDepartmentModalOpen(true)} disabled={!isOnline} className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white text-xs font-black rounded-xl shadow-lg transition-all flex items-center justify-start gap-3 active:scale-95"><Building2 className="w-5 h-5" />เพิ่มแผนกใหม่</button>
              ) : (
                <button onClick={() => setIsEmployeeModalOpen(true)} disabled={!isOnline} className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-lg transition-all flex items-center justify-start gap-3 active:scale-95"><UserPlus className="w-5 h-5" />ลงทะเบียนพนักงาน</button>
              )}

              <div className="h-4"></div>

              {/* Main Analysis Section - Highly Prominent */}
              <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Management Suite</p>
              
              <button onClick={() => setIsJobPositionDashboardOpen(true)} className="w-full py-3 px-4 bg-rose-600 text-white hover:bg-rose-700 text-xs font-black rounded-xl transition-all flex items-center justify-start gap-3 shadow-xl shadow-rose-100 border border-rose-500 mb-2 group">
                <div className="p-1 bg-white/20 rounded-lg group-hover:scale-110 transition-transform"><Briefcase className="w-4 h-4" /></div>
                <span>วิเคราะห์ตำแหน่งงานว่าง</span>
              </button>

              <button onClick={() => setIsWorkPermissionDashboardOpen(true)} className="w-full py-2.5 px-4 bg-white hover:bg-cyan-50 text-cyan-700 text-xs font-bold rounded-xl transition-all flex items-center justify-start gap-3 border border-cyan-100 shadow-sm mb-1">
                <ShieldCheck className="w-4.5 h-4.5" /> รายงานใบอนุญาตทำงาน
              </button>

              <div className="h-4"></div>
              
              <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Reports & Operations</p>
              <button onClick={() => { setInitialDossierId(null); setIsAllEmployeeReportOpen(true); }} className="w-full py-2.5 px-3 text-indigo-700 bg-white hover:bg-indigo-50 text-xs font-bold rounded-xl transition-all flex items-center justify-start gap-3 shadow-sm border border-indigo-100"><FileSpreadsheet className="w-4 h-4" />แฟ้มประวัติพนักงานรวม</button>
              <button onClick={() => setIsIdCardGeneratorOpen(true)} className="w-full py-2.5 px-3 text-slate-600 hover:bg-slate-50 text-xs font-bold rounded-xl transition-all flex items-center justify-start gap-3"><CreditCard className="w-4 h-4" />สร้างบัตรพนักงาน CR80</button>
              <button onClick={() => setIsReportModalOpen(true)} className="w-full py-2.5 px-3 text-slate-600 hover:bg-slate-50 text-xs font-bold rounded-xl transition-all flex items-center justify-start gap-3"><BarChart3 className="w-4 h-4" />วิเคราะห์การลาสะสม</button>
              <button onClick={() => setIsWorkforceModalOpen(true)} className="w-full py-2.5 px-3 text-slate-600 hover:bg-slate-50 text-xs font-bold rounded-xl transition-all flex items-center justify-start gap-3"><PieChart className="w-4 h-4" />สรุปอัตรากำลังพล ISO</button>
              
              <div className="h-4"></div>
              
              <p className="px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Connectivity</p>
              <button onClick={() => setIsLineBridgeOpen(true)} className="w-full py-2.5 px-3 text-emerald-700 bg-emerald-50/50 hover:bg-emerald-100 text-xs font-black rounded-xl transition-all flex items-center justify-start gap-3 border border-emerald-100"><MessageCircle className="w-4 h-4" />OpenClaw LINE Bridge</button>
              <button onClick={() => setIsWorkCalendarOpen(true)} className="w-full py-2.5 px-3 text-amber-700 bg-amber-50/50 hover:bg-amber-100 text-xs font-black rounded-xl transition-all flex items-center justify-start gap-3 border border-amber-100 mt-1"><CalendarClock className="w-4 h-4" />ปฏิทินวันทำงานบริษัท</button>
            </div>

            <div className="p-4 border-t border-amber-900/5 bg-slate-50/30">
               <div className="bg-slate-50/80 p-3 rounded-lg border border-slate-200 relative">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Database Access</label>
                  <div className="flex gap-1.5">
                    {isCollectionLocked ? (
                      <div className="flex-1 px-2.5 py-1.5 bg-slate-200/80 text-slate-500 text-[11px] rounded-md border border-slate-300 flex items-center gap-2"><Lock className="w-3 h-3"/> Locked</div>
                    ) : (
                      <select value={collectionName} onChange={handleCollectionSelect} className="flex-1 p-1.5 bg-white/80 border border-green-400 rounded-md text-[11px] outline-none font-bold">
                        {ALLOWED_COLLECTIONS.map(col => (<option key={col.id} value={col.id}>{col.label}</option>))}
                      </select>
                    )}
                    <button onClick={() => setShowPinInput(!showPinInput)} className="p-1.5 bg-indigo-100 text-indigo-600 rounded-md hover:bg-indigo-200 transition-colors"><Unlock className="w-3.5 h-3.5" /></button>
                  </div>
                  {showPinInput && isCollectionLocked && (
                    <form onSubmit={handleUnlockCollection} className="mt-2 p-2 bg-white shadow-xl rounded-xl border border-indigo-100 animate-fade-in-down">
                      <input type="password" value={pinInput} onChange={(e) => { setPinInput(e.target.value); setPinError(false); }} className={`w-full p-2 text-center text-sm border rounded-lg outline-none font-black ${pinError ? 'border-red-400 bg-red-50' : 'border-indigo-200'}`} placeholder="PIN CODE" autoFocus/>
                      <button type="submit" className="w-full mt-2 py-1.5 bg-indigo-600 text-white text-[10px] font-black rounded-lg uppercase tracking-widest shadow-md">Unlock Access</button>
                    </form>
                  )}
               </div>
            </div>
          </aside>
        )}

        <main className="flex-1 p-4 md:p-8 overflow-y-auto scroll-behavior-smooth">
          <header className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2.5 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-all"><Menu className="w-5 h-5 text-slate-600" /></button>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
                    <Layers className="w-6 h-6 text-indigo-600" />
                    {ALLOWED_COLLECTIONS.find(c => c.id === collectionName)?.label.split('(')[0] || collectionName}
                  </h1>
                </div>
                <p className="text-slate-500 text-xs font-bold mt-1 uppercase tracking-widest">Active Insight: {filteredDocuments.length} Record{filteredDocuments.length !== 1 ? 's' : ''} Found</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Quick Launch Analysis Button in Header */}
              <button 
                onClick={() => setIsJobPositionDashboardOpen(true)}
                className="hidden lg:flex items-center gap-2 px-4 py-2 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-rose-100 transition-all shadow-sm active:scale-95"
              >
                <Zap className="w-3.5 h-3.5" /> วิเคราะห์ตำแหน่งงาน
              </button>
              
              <AiAssistant documents={documents} isOnline={isOnline} />
              
              <div className="flex bg-white/80 p-1 rounded-xl border border-slate-200 shadow-sm">
                <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-lg flex items-center gap-2 px-4 transition-all ${viewMode === 'grid' ? 'bg-indigo-600 shadow-lg text-white' : 'text-slate-400 hover:text-slate-600'}`}><LayoutGrid className="w-4 h-4" /><span className="text-[10px] font-black uppercase">Grid</span></button>
                <button onClick={() => setViewMode('table')} className={`p-1.5 rounded-lg flex items-center gap-2 px-4 transition-all ${viewMode === 'table' ? 'bg-indigo-600 shadow-lg text-white' : 'text-slate-400 hover:text-slate-600'}`}><TableIcon className="w-4 h-4" /><span className="text-[10px] font-black uppercase">Table</span></button>
              </div>
              <button onClick={() => loadData(collectionName)} className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-indigo-600 hover:shadow-md transition-all active:rotate-180 duration-500"><RefreshCw className={`w-5 h-5 ${status === 'loading' ? 'animate-spin' : ''}`} /></button>
            </div>
          </header>

          {status === 'success' && documents.length > 0 && (
            <>
              <InsightPanel hasData={true} documents={documents} collectionName={collectionName} onGlobalAsk={handleGlobalAsk} onSearchTermChange={setSearchTerm} filteredDocuments={filteredDocuments} currentSearchTerm={searchTerm} onRegisterClick={collectionName === 'employees' ? () => setIsEmployeeModalOpen(true) : undefined} currentDepartmentFilter={departmentFilter} onDepartmentFilterChange={setDepartmentFilter} currentStatusFilter={employmentStatusFilter} onStatusFilterChange={setEmploymentStatusFilter} departmentOptions={departmentList} />
              
              {viewMode === 'grid' && (
                <div className={`grid gap-6 animate-fade-in ${osName === 'Windows' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}`}>
                  {filteredDocuments.map((doc) => { 
                    if (collectionName === 'departments') return <DepartmentCard key={doc.id} data={doc as unknown as DepartmentData} onEdit={handleEditDepartment} onDelete={() => { setDeleteTargetId((doc as unknown as DepartmentData).departmentId); setIsConfirmDialogOpen(true); }} onManagePositions={handleManageDeptPositions} />; 
                    return <EmployeeTag key={doc.id} id={doc.id} data={doc} onEdit={handleEditEmployee} onDelete={() => { setDeleteTargetId(doc.id); setIsConfirmDialogOpen(true); }} onManageAddress={() => setAddressTarget({id: doc.id, name: doc.fullName})} onManageEducation={() => setEducationTarget({id: doc.id, name: doc.fullName})} onManageWorkPermission={() => setWorkPermissionTarget({id: doc.id, name: doc.fullName})} onManageWorkProfile={() => setWorkProfileTarget({id: doc.id, name: doc.fullName})} onManageLeaveHistory={() => setLeaveHistoryTarget({id: doc.id, name: doc.fullName})} onViewDossier={handleViewDossier} />; 
                  })}
                </div>
              )}
              
              {viewMode === 'table' && (
                <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-fade-in">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] uppercase tracking-[0.2em] text-slate-500 font-black">
                          <th className="px-6 py-4">{collectionName === 'departments' ? 'Department Unit' : 'Identity / Employee'}</th>
                          {collectionName === 'employees' && <th className="px-6 py-4">Structure / Status</th>}
                          <th className="px-6 py-4">Verification Details</th>
                          <th className="px-6 py-4 text-right">System Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredDocuments.map((doc) => { 
                          if (collectionName === 'departments') {
                            const d = doc as unknown as DepartmentData;
                            return (
                              <tr key={d.departmentId} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-4"><div className="font-black text-slate-900">{d.name}</div><div className="text-[10px] text-indigo-600 font-mono">ID: {d.departmentId}</div></td>
                                <td className="px-6 py-4 text-sm font-bold text-slate-600">{d.headOfDepartment || '-'}</td>
                                <td className="px-6 py-4"><span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-black rounded-lg border border-indigo-100">Target: {d.targetHeadcount}</span></td>
                                <td className="px-6 py-4 text-right"><div className="flex justify-end gap-2"><button onClick={() => handleEditDepartment(d)} className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Pencil className="w-4 h-4"/></button></div></td>
                              </tr>
                            );
                          }; 
                          return (
                            <tr key={doc.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-4 align-top"><div className="font-black text-slate-900">{doc.fullName}</div><div className="text-[10px] text-indigo-700 font-mono tracking-widest">{doc.employeeId}</div></td>
                              <td className="px-6 py-4 align-top"><div className="text-sm font-bold text-slate-700">{doc.department}</div><div className="text-[10px] font-black text-emerald-600 uppercase tracking-tighter">Active Duty</div></td>
                              <td className="px-6 py-4 align-top text-sm font-medium text-slate-500">{doc.gender} • <span className="font-mono">{doc.idCardNumber}</span></td>
                              <td className="px-6 py-4 text-right"><button onClick={() => handleEditEmployee(doc)} className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all shadow-sm border border-indigo-100"><Pencil className="w-4.5 h-4.5" /></button></td>
                            </tr>
                          ); 
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
        
        {/* --- Dialog Rendering Area --- */}
        <EmployeeFormDialog isOpen={isEmployeeModalOpen} onClose={() => setIsEmployeeModalOpen(false)} onSave={handleSaveEmployee} initialData={editingEmployee} />
        <DepartmentFormDialog isOpen={isDepartmentModalOpen} onClose={() => setIsDepartmentModalOpen(false)} onSave={handleSaveDepartment} initialData={editingDepartment} />
        <CompanyLeaveReportDialog isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} employees={documents} />
        <WorkforceDashboardDialog isOpen={isWorkforceModalOpen} onClose={() => setIsWorkforceModalOpen(false)} employees={documents} />
        <AllEmployeeReportDialog isOpen={isAllEmployeeReportOpen} onClose={() => { setIsAllEmployeeReportOpen(false); setInitialDossierId(null); }} initialEmployeeId={initialDossierId} />
        <ConfirmDialog isOpen={isConfirmDialogOpen} title="ยืนยันการลบข้อมูลเชิงถาวร" message="คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลนี้ออกจากระบบ? ข้อมูลที่ถูกลบจะไม่สามารถกู้คืนได้ตามนโยบาย PDPA" onConfirm={executeDelete} onCancel={() => { setIsConfirmDialogOpen(false); setDeleteTargetId(null); }} isProcessing={isDeleting} requiredPin="0005284015" />
        <AddressFormDialog isOpen={isAddressModalOpen} onClose={() => setIsAddressModalOpen(false)} employeeId={addressTarget?.id || ''} employeeName={addressTarget?.name || ''} />
        <EducationFormDialog isOpen={isEducationModalOpen} onClose={() => setIsEducationModalOpen(false)} employeeId={educationTarget?.id || ''} employeeName={educationTarget?.name || ''} />
        <WorkPermissionDialog isOpen={isWorkPermissionModalOpen} onClose={() => setIsWorkPermissionModalOpen(false)} employeeId={workPermissionTarget?.id || ''} employeeName={workPermissionTarget?.name || ''} />
        <WorkProfileDialog isOpen={isWorkProfileModalOpen} onClose={() => setIsWorkProfileModalOpen(false)} employeeId={workProfileTarget?.id || ''} employeeName={workProfileTarget?.name || ''} />
        <LeaveHistoryDialog isOpen={isLeaveHistoryModalOpen} onClose={() => setIsLeaveHistoryModalOpen(false)} employeeId={leaveHistoryTarget?.id || ''} employeeName={leaveHistoryTarget?.name || ''} />
        <WorkCalendarDialog isOpen={isWorkCalendarOpen} onClose={() => setIsWorkCalendarOpen(false)} />
        <LineAiBridgeDialog isOpen={isLineBridgeOpen} onClose={() => setIsLineBridgeOpen(false)} />
        <IdCardGeneratorDialog isOpen={isIdCardGeneratorOpen} onClose={() => setIsIdCardGeneratorOpen(false)} employees={activeEmployeesForCards} departments={departmentList} />
        
        {/* Job & Position Management Dialogs */}
        <JobPositionDashboard isOpen={isJobPositionDashboardOpen} onClose={() => setIsJobPositionDashboardOpen(false)} />
        <WorkPermissionDashboardDialog isOpen={isWorkPermissionDashboardOpen} onClose={() => setIsWorkPermissionDashboardOpen(false)} employees={documents} />
        <DepartmentPositionsDialog isOpen={!!deptPositionsTarget} onClose={() => setDeptPositionsTarget(null)} departmentId={deptPositionsTarget?.id || ''} departmentName={deptPositionsTarget?.name || ''} />
      </div>
    </div>
  );
}
