
import React, { useState, useMemo } from 'react';
import { X, CreditCard, Printer, Check, Search, User, Building2, QrCode, FileCheck, Save, FileDown, ImageIcon, Loader2, Download, FileType, Filter, UserCheck } from 'lucide-react';
import { FirestoreDoc } from '../types';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface IdCardGeneratorDialogProps {
  isOpen: boolean;
  onClose: () => void;
  employees: FirestoreDoc[];
  departments: string[]; // Added departments prop
}

/**
 * มาตรฐาน CR80 (54mm x 86mm) 
 * ที่ความละเอียด 96 DPI (มาตรฐานเบราว์เซอร์):
 * 1mm = 3.7795px
 * 54mm = 204.1px (ปัดเป็น 204)
 * 86mm = 325.0px (ปัดเป็น 325)
 */
const CARD_WIDTH_PX = 204; 
const CARD_HEIGHT_PX = 325;
const CARD_WIDTH_MM = 54;
const CARD_HEIGHT_MM = 86;

export const IdCardGeneratorDialog: React.FC<IdCardGeneratorDialogProps> = ({ isOpen, onClose, employees, departments }) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState(''); // Added department selection state
  const [isExporting, setIsExporting] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const matchesSearch = 
        emp.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        emp.employeeId?.includes(searchTerm);
      
      const matchesDept = selectedDept === '' || emp.department === selectedDept;
      
      return matchesSearch && matchesDept;
    });
  }, [employees, searchTerm, selectedDept]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredEmployees.length && filteredEmployees.length > 0) {
      setSelectedIds([]);
    } else {
      const newIds = filteredEmployees.map(emp => emp.id);
      setSelectedIds(Array.from(new Set([...selectedIds, ...newIds])));
    }
  };

  const handleExportPDF = () => {
    setIsExporting(true);
    setTimeout(() => {
      window.print();
      setIsExporting(false);
    }, 500);
  };

  const saveCardToLocal = async (empId: string, empName: string) => {
    const cardElement = document.getElementById(`card-render-${empId}`);
    if (!cardElement) return;

    setProcessingId(empId);
    try {
      const cardContainer = cardElement.querySelector('.id-card-container') as HTMLElement;
      if (!cardContainer) throw new Error("Card container not found");

      // จับภาพด้วยเทคนิค Isolated Rendering
      const canvas = await html2canvas(cardContainer, {
        useCORS: true,
        scale: 4, // เพิ่มความละเอียดเป็น 4 เท่าเพื่อความคมชัดสูงสุด
        backgroundColor: '#ffffff',
        width: CARD_WIDTH_PX,
        height: CARD_HEIGHT_PX,
        logging: false,
        onclone: (clonedDoc) => {
          // บังคับให้ Element ในระบบ Clone มีคุณสมบัติที่นิ่งที่สุด
          const clonedCard = clonedDoc.querySelector(`#card-render-${empId} .id-card-container`) as HTMLElement;
          if (clonedCard) {
            clonedCard.style.transform = 'none';
            clonedCard.style.position = 'fixed';
            clonedCard.style.top = '0';
            clonedCard.style.left = '0';
            clonedCard.style.boxShadow = 'none';
            clonedCard.style.borderRadius = '10px'; // รักษาความโค้งมน
          }
        }
      });

      // ใช้ PNG เพื่อหลีกเลี่ยงการบีบอัดจนตัวอักษรเบลอ
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [CARD_WIDTH_MM, CARD_HEIGHT_MM]
      });

      // วางรูปภาพลงใน PDF ให้เต็มพื้นที่พอดี (54x86mm)
      pdf.addImage(imgData, 'PNG', 0, 0, CARD_WIDTH_MM, CARD_HEIGHT_MM, undefined, 'SLOW');

      const fileName = `ID_CARD_${empId}_${empName.replace(/\s+/g, '_')}.pdf`;
      pdf.save(fileName);

      setProcessingId(null);
    } catch (err) {
      console.error("PDF generation failed", err);
      alert("ไม่สามารถบันทึก PDF ได้ เนื่องจากปัญหาการเข้าถึงข้อมูลรูปภาพ");
      setProcessingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md overflow-hidden text-left">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl border border-slate-200 flex flex-col h-[92vh] animate-fade-in-up">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-md">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-xl text-slate-800">ระบบสร้างบัตรพนักงานมาตรฐาน (ID Card Center)</h3>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded uppercase border border-emerald-200 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" /> Active Only
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">CR80 • 54x86mm • Lossless PDF Export</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar */}
          <div className="w-80 border-r border-slate-100 flex flex-col bg-white no-print">
            <div className="p-4 space-y-3">
              {/* Search by Name/ID */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="ค้นหาชื่อหรือรหัส..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                />
              </div>

              {/* Search by Department */}
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select 
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-100 outline-none appearance-none cursor-pointer font-bold text-slate-700"
                >
                   <option value="">-- คัดกรองทุกแผนก --</option>
                   {departments.map(dept => (
                     <option key={dept} value={dept}>{dept}</option>
                   ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </div>

              <div className="p-2 bg-amber-50 rounded-lg border border-amber-100">
                <p className="text-[10px] text-amber-700 font-bold leading-tight">
                  * ระบบแสดงผลเฉพาะพนักงานที่มีสถานะ "ยังทำงานอยู่" เท่านั้น หากไม่พบรายชื่อโปรดตรวจสอบสถานะการจ้างงาน
                </p>
              </div>

              <button 
                onClick={handleSelectAll}
                className="w-full py-1.5 text-[10px] font-bold uppercase tracking-widest text-indigo-600 hover:bg-indigo-50 rounded border border-indigo-100 transition-colors"
              >
                {selectedIds.length === filteredEmployees.length && filteredEmployees.length > 0 ? 'ยกเลิกทั้งหมด' : 'เลือกทั้งหมดในกลุ่มนี้'}
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-1 text-left border-t">
              {filteredEmployees.length === 0 ? (
                <div className="py-10 text-center px-4">
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest italic">ไม่พบข้อมูลพนักงาน</p>
                </div>
              ) : (
                filteredEmployees.map(emp => (
                  <button
                    key={emp.id}
                    onClick={() => toggleSelect(emp.id)}
                    className={`w-full flex items-center gap-3 p-2 rounded-xl transition-all border ${
                      selectedIds.includes(emp.id) 
                        ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                      selectedIds.includes(emp.id) ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-300'
                    }`}>
                      {selectedIds.includes(emp.id) && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div className="w-8 h-8 rounded-full bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
                      {emp.employeeImage ? (
                        <img src={emp.employeeImage} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-full h-full p-1 text-slate-300" />
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-xs font-bold text-slate-800 truncate">{emp.fullName}</div>
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter truncate">{emp.department || 'No Dept'}</div>
                      <div className="text-[10px] font-mono text-indigo-500 font-black tracking-widest">{emp.employeeId}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Main Content: ID Cards Preview */}
          <div className="flex-1 bg-slate-200 p-8 overflow-y-auto flex flex-col items-center">
            {selectedIds.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <FileCheck className="w-16 h-16 mb-4 opacity-20" />
                <p className="font-bold text-center">เลือกพนักงานที่ต้องการบันทึก<br/><span className="text-sm font-normal">ระบบจะแสดงผลและอนุญาตให้บันทึกเป็น PDF</span></p>
              </div>
            ) : (
              <div id="id-card-print-area" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 justify-items-center print:block print:bg-white text-left">
                {selectedIds.map(id => {
                  const emp = employees.find(e => e.id === id);
                  if (!emp) return null;
                  const isProcessing = processingId === emp.employeeId;
                  return (
                    <div key={id} className="flex flex-col items-center gap-4 animate-scale-in">
                      <div id={`card-render-${emp.employeeId}`} className="capture-wrapper">
                        <ProfessionalIdCard data={emp} />
                      </div>
                      <button 
                        onClick={() => saveCardToLocal(emp.employeeId, emp.fullName)}
                        disabled={!!processingId}
                        className="no-print flex items-center gap-2 px-6 py-2.5 bg-rose-600 text-white rounded-full text-xs font-black hover:bg-rose-700 transition-all shadow-xl active:scale-95 disabled:bg-slate-400"
                      >
                        {isProcessing ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <FileType className="w-4 h-4" />
                        )}
                        บันทึกไฟล์ PDF (54x86 mm)
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-white flex justify-between items-center px-8 no-print">
          <div className="flex items-center gap-4">
             <div className="text-sm font-medium text-slate-500">
                จำนวนพนักงานปัจจุบันที่เลือก <span className="text-indigo-600 font-bold">{selectedIds.length}</span> ใบ
             </div>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-6 py-2 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition-all">ยกเลิก</button>
            <button 
              disabled={selectedIds.length === 0 || isExporting}
              onClick={handleExportPDF}
              className="px-8 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 transition-all flex items-center gap-2"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />} 
              สั่งพิมพ์ PDF (A4 Layout)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 
  INTERNAL COMPONENT: Professional ID Card 
  ออกแบบด้วยหน่วยพิกเซล (px) ที่คำนวณมาเพื่อ 96DPI โดยเฉพาะ 
  เพื่อให้ภาพบนหน้าจอกับภาพที่ Capture ออกมาตรงกัน 1:1
*/
const ProfessionalIdCard: React.FC<{ data: any }> = ({ data }) => {
  return (
    <div className="id-card-container relative bg-white rounded-[10px] shadow-2xl overflow-hidden print:shadow-none print:m-4 border border-slate-100"
      style={{
        width: `${CARD_WIDTH_PX}px`,
        height: `${CARD_HEIGHT_PX}px`,
        minWidth: `${CARD_WIDTH_PX}px`,
        minHeight: `${CARD_HEIGHT_PX}px`,
        fontFamily: 'Inter, sans-serif',
        pageBreakInside: 'avoid',
        imageRendering: 'auto',
        boxSizing: 'border-box',
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      {/* ส่วนหัวบัตร (Background Accent) */}
      <div className="absolute top-0 left-0 w-full h-[120px] bg-indigo-950 overflow-hidden z-0">
        <div className="absolute top-[-40px] left-[-40px] w-[170px] h-[170px] bg-indigo-600/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-[-60px] right-[-40px] w-[130px] h-[130px] bg-indigo-500/30 rounded-full blur-2xl"></div>
      </div>

      {/* รูสายคล้อง (Lanyard Slot) */}
      <div className="absolute top-[15px] left-1/2 -translate-x-1/2 w-[52px] h-[13px] bg-white border border-slate-300 rounded-full z-30 flex items-center justify-center shadow-inner">
         <div className="w-[42px] h-[5px] bg-slate-100 rounded-full"></div>
      </div>

      {/* ชื่อบริษัท (Company Branding) */}
      <div className="relative pt-[41px] px-3 flex flex-col items-center z-10 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-1 w-full">
          <div className="w-[14px] h-[14px] bg-white rounded flex items-center justify-center p-0.5 shadow-sm shrink-0">
            <Building2 className="w-full h-full text-indigo-950" />
          </div>
          <span className="text-[7.5px] font-black text-white uppercase tracking-widest whitespace-nowrap overflow-hidden">FIREVIEW CORPORATION</span>
        </div>
        <div className="text-[5.5px] text-indigo-300 font-bold tracking-[0.25em] uppercase">EMPLOYEE IDENTIFICATION</div>
      </div>

      {/* รูปถ่ายพนักงาน (Profile Image) */}
      <div className="relative mt-2 flex justify-center z-20">
        <div className="w-[113px] h-[113px] rounded-full border-[3px] border-white shadow-xl bg-white overflow-hidden flex items-center justify-center">
          {data.employeeImage ? (
            <img src={data.employeeImage} alt="" className="w-full h-full object-cover" crossOrigin="anonymous" />
          ) : (
            <User className="w-16 h-16 text-slate-100" />
          )}
        </div>
      </div>

      {/* ข้อมูลพนักงาน (Employee Data) */}
      <div className="relative px-3 pt-2 flex flex-col items-center text-center z-10">
        <div className="font-black text-slate-900 text-[11px] leading-tight mb-0.5 uppercase tracking-tight truncate w-full">
          {data.fullName}
        </div>
        <div className="text-[8px] font-black text-indigo-600 uppercase tracking-widest mb-2 truncate w-full">
          {data.department || 'GENERAL STAFF'}
        </div>

        {/* รหัสพนักงาน (ID Code) */}
        <div className="w-full flex flex-col items-center justify-center mb-1">
           <div className="w-full h-[0.5px] bg-slate-100 mb-1.5"></div>
           <div className="font-mono font-black text-slate-950 text-[18px] leading-none tracking-[0.35em] drop-shadow-sm">
             {data.employeeId}
           </div>
           <div className="w-full h-[0.5px] bg-slate-100 mt-1.5"></div>
        </div>
      </div>

      {/* ส่วนล่าง (Footer) */}
      <div className="absolute bottom-0 left-0 w-full h-[68px] bg-slate-50 border-t border-slate-100 flex items-center justify-between px-3 pb-1 z-10">
        <div className="flex flex-col items-center">
           <div className="w-[90px] border-b border-dashed border-slate-400 mb-1"></div>
           <span className="text-[5.5px] text-slate-500 font-bold uppercase tracking-tight">HR Manager Signature</span>
           <div className="flex items-center gap-0.5 mt-0.5">
             <Check className="w-2 h-2 text-green-600" />
             <span className="text-[4.5px] text-slate-400 font-black uppercase">AUTHORIZED</span>
           </div>
        </div>
        
        <div className="flex flex-col items-center px-1">
           <span className="text-[4px] text-slate-300 font-bold uppercase">Issued On</span>
           <span className="text-[5.5px] text-slate-600 font-black leading-none">{new Date().toLocaleDateString('th-TH')}</span>
        </div>

        {/* QR Code */}
        <div className="w-[48px] h-[48px] bg-white border border-slate-200 rounded-[3px] p-0.5 shadow-sm flex items-center justify-center overflow-hidden shrink-0">
           {data.qrCode ? (
             <img src={data.qrCode} alt="" className="w-full h-full" style={{ imageRendering: 'pixelated' }} crossOrigin="anonymous" />
           ) : (
             <QrCode className="w-full h-full text-slate-100" />
           )}
        </div>
      </div>

      <div className="absolute bottom-0 left-0 w-full h-1 bg-indigo-900 z-20"></div>
    </div>
  );
};
