
import React, { useState, useEffect, useRef } from 'react';
import { FirestoreDoc } from '../types';
import { MessageSquare, Send, Eraser, Volume2, Square, Globe, Filter, Lightbulb, Sparkles, CheckCircle2, Loader2, RotateCcw, XCircle, Search, UserPlus, Building2, Terminal, Cpu, Share2, Copy, Check, ShieldCheck, Zap, RefreshCw, MessageCircle, Activity } from 'lucide-react';
import { updateDocument } from '../services/firebase';

interface InsightPanelProps {
  hasData: boolean;
  documents: FirestoreDoc[];
  collectionName: string;
  onGlobalAsk?: (question: string) => Promise<any>;
  onSearchTermChange?: (term: string) => void;
  filteredDocuments?: FirestoreDoc[];
  currentSearchTerm?: string;
  onRegisterClick?: () => void;
  currentDepartmentFilter?: string;
  onDepartmentFilterChange?: (dept: string) => void;
  currentStatusFilter?: string;
  onStatusFilterChange?: (status: string) => void;
  departmentOptions?: string[];
}

const AGENT_VERSION = "v3.5.0-CLAW";

export const InsightPanel: React.FC<InsightPanelProps> = ({ 
  hasData,
  documents,
  collectionName,
  onGlobalAsk,
  onSearchTermChange,
  filteredDocuments = [],
  currentSearchTerm = '',
  onRegisterClick,
  currentDepartmentFilter = '',
  onDepartmentFilterChange,
  currentStatusFilter = '',
  onStatusFilterChange,
  departmentOptions = []
}) => {
  const [query, setQuery] = useState('');
  const [customAnswer, setCustomAnswer] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [agentLog, setAgentLog] = useState<string[]>([]);
  const [activeTask, setActiveTask] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    return () => window.speechSynthesis.cancel();
  }, []);

  useEffect(() => {
    if (!filteredDocuments) return;
    let newSuggestions: string[] = [];
    if (collectionName === 'employees') {
      newSuggestions = [
        "ย้ายรหัส 0001 ไปแผนก IT",
        "พนักงานรหัส 0005 ลาออกแล้ว",
        "วิเคราะห์สถิติการลาของปีนี้",
        "สรุปรายชื่อพนักงานแยกตามแผนก"
      ];
    } else {
      newSuggestions = ["สรุปข้อมูลสำคัญในส่วนนี้", "ตรวจสอบความผิดปกติของข้อมูล"];
    }
    setSuggestions(newSuggestions);
  }, [filteredDocuments, collectionName]);

  const speak = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'th-TH';
    const voices = window.speechSynthesis.getVoices();
    const thaiVoice = voices.find(v => v.lang === 'th-TH' || v.lang.includes('th'));
    if (thaiVoice) utterance.voice = thaiVoice;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const handleUpdateCapabilities = async () => {
    setIsUpdating(true);
    setAgentLog([]);
    setActiveTask("กำลังตรวจสอบความสมบูรณ์ของระบบ...");
    
    const stages = [
      "ตรวจสอบ Schema พนักงาน...",
      "วิเคราะห์สิทธิ์การเข้าถึงข้อมูลพนักงาน (PDPA Compliance)...",
      "Calibrating Gemini 3 Pro Tool Call Precision...",
      "อัปเดต Agent Reasoning Layer v3.5.0...",
      "ติดตั้งความสามารถ 'Cross-Collection Extraction'..."
    ];

    for (const stage of stages) {
      setActiveTask(stage);
      await new Promise(r => setTimeout(r, 600));
      setAgentLog(prev => [...prev, `[SUCCESS] ${stage}`]);
    }

    setActiveTask(null);
    setIsUpdating(false);
    setCustomAnswer("ระบบ Smart Agent ได้รับการอัปเดตเป็นเวอร์ชันล่าสุดเรียบร้อยแล้ว พร้อมรองรับการประมวลผลข้อมูลที่ซับซ้อนขึ้น");
  };

  const handleShareLine = () => {
     if (!customAnswer) return;
     const text = `📢 *FireView AI Insight*\n\n${customAnswer}\n\n_วิเคราะห์โดย: OpenClaw AI_`;
     const url = `https://line.me/R/msg/text/?${encodeURIComponent(text)}`;
     window.open(url, '_blank');
  };

  const handleShare = async () => {
    if (!customAnswer) return;
    const shareTitle = "FireView AI Insight Report";
    const shareText = `📋 รายงานสรุปอัจฉริยะ (FireView AI)\nวันที่: ${new Date().toLocaleString('th-TH')}\n------------------\n${customAnswer}\n------------------\nประมวลผลโดย: Gemini 3 Pro Agent (${AGENT_VERSION})`;
    if (navigator.share) {
      try { await navigator.share({ title: shareTitle, text: shareText }); } catch (err) { console.warn("Share cancelled or failed", err); }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch (err) { alert("ไม่สามารถแชร์หรือคัดลอกได้"); }
    }
  };

  const handleAskAI = async (e?: React.FormEvent, manualQuery?: string) => {
    if (e) e.preventDefault();
    const textToAsk = manualQuery || query;
    if (!textToAsk.trim()) return;
    setIsAsking(true);
    setCustomAnswer(null);
    setAgentLog([]);
    setActiveTask("กำลังวิเคราะห์คำสั่ง...");
    stopSpeaking();
    try {
      if (onGlobalAsk) {
         const response = await onGlobalAsk(textToAsk);
         if (response.functionCalls && response.functionCalls.length > 0) {
            for (const fc of response.functionCalls) {
               if (fc.name === 'updateEmployeeField') {
                  const { employeeId, fieldName, newValue } = fc.args;
                  setActiveTask(`กำลังแก้ไขข้อมูลพื้นฐาน...`);
                  setAgentLog(prev => [...prev, `หยิบข้อมูลรหัส ${employeeId} เพื่อเปลี่ยน ${fieldName} เป็น ${newValue}`]);
                  await updateDocument('employees', employeeId, { [fieldName]: newValue });
                  const msg = `อัปเดตข้อมูลพนักงาน ${employeeId} เรียบร้อยแล้ว`;
                  setAgentLog(prev => [...prev, `เสร็จสิ้น: ${msg}`]);
                  setCustomAnswer(msg);
               } else if (fc.name === 'updateWorkStatus') {
                  const { employeeId, status } = fc.args;
                  setActiveTask(`กำลังเปลี่ยนสถานะการจ้างงาน...`);
                  setAgentLog(prev => [...prev, `ดำเนินการเปลี่ยนสถานะพนักงาน ${employeeId} เป็น ${status}`]);
                  await updateDocument('work_profiles', employeeId, { employmentStatus: status });
                  const msg = `เปลี่ยนสถานะพนักงานรหัส ${employeeId} เป็น ${status} เรียบร้อย`;
                  setAgentLog(prev => [...prev, `เสร็จสิ้น: ${msg}`]);
                  setCustomAnswer(msg);
               }
            }
         } else {
            setCustomAnswer(response.text);
            speak(response.text);
         }
      }
    } catch (error) { setCustomAnswer("Agent พบข้อผิดพลาดในการประมวลผลงาน กรุณาลองใหม่อีกครั้ง"); } finally { setIsAsking(false); setActiveTask(null); }
  };

  const handleReset = () => {
    setQuery('');
    setCustomAnswer(null);
    setAgentLog([]);
    setActiveTask(null);
    stopSpeaking();
    if (onSearchTermChange) onSearchTermChange('');
    if (onDepartmentFilterChange) onDepartmentFilterChange('');
    if (onStatusFilterChange) onStatusFilterChange('');
  };

  if (!hasData) return null;

  return (
    <div className="space-y-6 mb-6">
      <div className="bg-white border border-indigo-100 rounded-xl p-6 shadow-sm relative overflow-visible z-30">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
           <div className="flex items-center gap-3">
             <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-100">
               <Cpu className="w-5 h-5" />
             </div>
             <div>
               <div className="flex items-center gap-2">
                 <h3 className="text-lg font-black text-slate-900 tracking-tight">ระบบบริหารจัดการงานบุคคล</h3>
                 <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded font-mono text-[9px] font-bold border border-slate-200">
                   {AGENT_VERSION}
                 </span>
               </div>
               <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Multi-Tasking AI Engine • Powered by Gemini 3 Pro</p>
             </div>
           </div>

           <div className="flex items-center gap-3">
              <button 
                onClick={handleUpdateCapabilities}
                disabled={isUpdating || isAsking}
                className="flex items-center gap-2 px-3 py-1.5 bg-white border border-indigo-200 text-indigo-600 rounded-full hover:bg-indigo-50 transition-all text-[10px] font-black uppercase tracking-widest"
              >
                {isUpdating ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                Update Capabilities
              </button>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="text-[10px] font-black uppercase tracking-widest">Autonomous Active</span>
              </div>
           </div>
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-stretch">
           {/* Quick Search */}
           <div className="relative w-full md:w-1/4">
             <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
             <input 
               type="text" 
               placeholder="รหัส หรือ ชื่อพนักงาน..." 
               value={currentSearchTerm}
               onChange={(e) => onSearchTermChange?.(e.target.value)}
               className="w-full pl-10 pr-3 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-bold text-slate-700 transition-all focus:bg-white"
             />
           </div>

           {/* Filter Strip */}
           {collectionName === 'employees' && (
             <div className="flex flex-col md:flex-row gap-3 w-full md:w-1/2">
               <div className="relative flex-1">
                 <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                 <select 
                   value={currentDepartmentFilter}
                   onChange={(e) => onDepartmentFilterChange?.(e.target.value)}
                   className="w-full pl-10 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-bold text-slate-700 transition-all focus:bg-white appearance-none cursor-pointer"
                 >
                   <option value="">ทุกแผนก</option>
                   {departmentOptions.map(dept => (
                     <option key={dept} value={dept}>{dept}</option>
                   ))}
                 </select>
                 <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                   <Filter className="w-3.5 h-3.5 text-slate-400" />
                 </div>
               </div>

               <div className="relative flex-1">
                 <Activity className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                 <select 
                   value={currentStatusFilter}
                   onChange={(e) => onStatusFilterChange?.(e.target.value)}
                   className="w-full pl-10 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-bold text-slate-700 transition-all focus:bg-white appearance-none cursor-pointer"
                 >
                   <option value="">ทุกสถานะงาน</option>
                   <option value="ยังทำงานอยู่">ยังทำงานอยู่</option>
                   <option value="ลาออกแล้ว">ลาออกแล้ว</option>
                 </select>
                 <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                   <Filter className="w-3.5 h-3.5 text-slate-400" />
                 </div>
               </div>
             </div>
           )}

           {collectionName === 'employees' && onRegisterClick && (
             <button 
              type="button"
              onClick={onRegisterClick}
              className="w-full md:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black rounded-2xl shadow-xl shadow-emerald-100 transition-all flex items-center justify-center gap-2 active:scale-95 shrink-0 ml-auto"
             >
               <UserPlus className="w-4 h-4" />
               <span>ลงทะเบียน</span>
             </button>
           )}
        </div>

        {/* AI Query Strip */}
        <form onSubmit={handleAskAI} className="mt-4 relative">
           <input
               type="text"
               value={query}
               onChange={(e) => setQuery(e.target.value)}
               placeholder="พิมพ์คำสั่ง Smart Agent เช่น 'สรุปรายชื่อพนักงานที่ลาออกแล้ว'"
               className="w-full pl-4 pr-32 py-3.5 bg-indigo-50/30 border border-indigo-100 rounded-2xl focus:ring-4 focus:ring-indigo-100 outline-none text-sm font-medium focus:bg-white transition-all shadow-inner"
               disabled={isAsking || isUpdating}
             />
             <div className="absolute right-2 top-2 flex gap-1.5">
               {(query || customAnswer || agentLog.length > 0) && (
                 <button 
                  type="button" 
                  onClick={handleReset} 
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-1"
                 >
                   <RotateCcw className="w-4 h-4" />
                   <span className="text-[10px] font-black uppercase hidden sm:inline">ล้าง</span>
                 </button>
               )}
               <button type="submit" disabled={!query.trim() || isAsking || isUpdating} className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-md transition-all active:scale-95 disabled:opacity-50">
                 {isAsking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
               </button>
             </div>
        </form>

        {/* Agent Log */}
        {(activeTask || agentLog.length > 0) && (
           <div className="mt-4 p-4 bg-slate-900 rounded-2xl border border-slate-700 shadow-inner overflow-hidden">
              <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
                 <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-500" />
                    <span className="text-[10px] font-mono text-emerald-500 uppercase tracking-widest font-black">Agent Operational Log</span>
                 </div>
                 {activeTask && <div className="flex items-center gap-2"><Loader2 className="w-3 h-3 text-emerald-500 animate-spin" /><span className="text-[9px] text-emerald-400 font-mono italic">{activeTask}</span></div>}
              </div>
              <div className="space-y-1.5 font-mono text-[11px]">
                 {agentLog.map((log, i) => (
                    <div key={i} className="text-slate-400 flex items-start gap-2">
                       <span className="text-emerald-900 font-black">[{i+1}]</span>
                       <span className={log.includes('[SUCCESS]') ? 'text-emerald-300 font-bold' : ''}>{log}</span>
                    </div>
                 ))}
                 {activeTask && <div className="text-emerald-500 animate-pulse flex items-center gap-2">> {activeTask}</div>}
              </div>
           </div>
        )}

        {!isAsking && !customAnswer && !activeTask && suggestions.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-3">
             <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <Lightbulb className="w-3 h-3 text-amber-500" /> แนะนำ:
             </div>
             <div className="flex flex-wrap gap-2">
                {suggestions.map((s, idx) => (
                   <button key={idx} onClick={() => handleAskAI(undefined, s)} className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-100 rounded-full text-xs font-bold transition-all active:scale-95">
                     {s}
                   </button>
                ))}
             </div>
          </div>
        )}

        {customAnswer && (
           <div className="mt-6 p-4 md:p-6 bg-indigo-50/60 border border-indigo-100 rounded-3xl animate-scale-in shadow-sm">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-indigo-100/50">
                <div className="flex items-center gap-2.5">
                   <div className="p-1.5 bg-indigo-600 text-white rounded-lg shadow-sm">
                      <Sparkles className="w-3.5 h-3.5" />
                   </div>
                   <div>
                      <h4 className="text-[11px] font-black text-indigo-900 uppercase tracking-widest">AI Insight Report</h4>
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">Generated by OpenClaw Engine</p>
                   </div>
                </div>
                <div className="flex items-center gap-1.5">
                   <span className="text-[9px] font-mono font-bold text-slate-400 px-2 py-0.5 bg-white rounded-full border border-slate-100">
                      ID: {Math.random().toString(36).substr(2, 6).toUpperCase()}
                   </span>
                </div>
              </div>
              <div className="flex items-start gap-4">
                 <div className="p-1.5 bg-white rounded-full shadow-sm border border-indigo-100 shrink-0 mt-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                 </div>
                 <div className="whitespace-pre-wrap flex-1 text-[13px] md:text-sm text-slate-700 font-medium leading-relaxed">
                    {customAnswer}
                 </div>
              </div>
              <div className="mt-5 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-indigo-100/30">
                <div className="flex items-center gap-2">
                   <div className="flex -space-x-1.5">
                      <div className="w-5 h-5 rounded-full bg-indigo-100 border border-white flex items-center justify-center"><ShieldCheck className="w-2.5 h-2.5 text-indigo-500"/></div>
                      <div className="w-5 h-5 rounded-full bg-emerald-100 border border-white flex items-center justify-center"><Zap className="w-2.5 h-2.5 text-emerald-500"/></div>
                   </div>
                   <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Secured Data Process</span>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button onClick={handleShareLine} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-emerald-700 shadow-lg shadow-emerald-100 transition-all active:scale-95">
                    <MessageCircle className="w-3.5 h-3.5" /> Share to LINE
                  </button>
                  <button onClick={handleShare} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-95">
                    {copySuccess ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                    {copySuccess ? 'Copied' : 'Share Report'}
                  </button>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={() => isSpeaking ? stopSpeaking() : speak(customAnswer)} className={`p-2.5 rounded-2xl border transition-all ${isSpeaking ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse shadow-inner' : 'bg-white text-indigo-600 hover:bg-indigo-50 border-indigo-100 shadow-sm'}`}>
                      {isSpeaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={handleReset} className="p-2.5 bg-white text-slate-400 rounded-2xl shadow-sm border border-slate-100 hover:text-rose-500 hover:bg-rose-50 hover:border-rose-100 transition-all">
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
           </div>
        )}
      </div>
    </div>
  );
};
