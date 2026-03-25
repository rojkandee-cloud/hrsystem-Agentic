
import React, { useState, useEffect, useRef } from 'react';
import { X, User, Camera, Calendar, CreditCard, Image as ImageIcon, Edit, Upload, RefreshCcw, Smartphone, Tablet, Mars, Venus, Sparkles, Trash2, CheckCircle, XCircle, Building2, Save, Hash, QrCode, Loader2, Phone, ShieldCheck, Zap, AlertTriangle, UserCheck, Smile } from 'lucide-react';
import QRCode from 'qrcode';
import { fetchCollectionData } from '../services/firebase';
import { DepartmentData } from '../types';
import { checkDocumentQuality, verifyIdentityMatch } from '../services/geminiService';

interface EmployeeFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: string, data: any) => Promise<void>;
  initialData?: any;
}

const INITIAL_FORM_DATA = {
  employeeId: '',
  gender: 'ชาย',
  title: 'นาย',
  fullName: '',
  nickname: '',
  birthDate: '',
  idCardNumber: '',
  department: '',
  phoneNumber: '',
};

const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const FLAG_HAS_IMAGE = "มีรูปภาพ";
const FLAG_NO_IMAGE = "ไม่มีรูปภาพ/ถ่ายใหม่";

export const EmployeeFormDialog: React.FC<EmployeeFormDialogProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [idCardImage, setIdCardImage] = useState<string | null>(null);
  const [employeeImage, setEmployeeImage] = useState<string | null>(null);
  const [departmentOptions, setDepartmentOptions] = useState<string[]>([]);
  const [flagImageA, setFlagImageA] = useState<string>(FLAG_NO_IMAGE);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // AI Verification State
  const [aiVerifying, setAiVerifying] = useState<'id' | 'face' | null>(null);
  const [idQuality, setIdQuality] = useState<{status: 'Pass' | 'Fail' | null, msg: string}>({status: null, msg: ''});
  const [faceMatch, setFaceMatch] = useState<{status: boolean | null, score: number, reasoning: string}>({status: null, score: 0, reasoning: ''});

  // Camera State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [activeCameraField, setActiveCameraField] = useState<'idCard' | 'employee' | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [currentFacingMode, setCurrentFacingMode] = useState<'user' | 'environment'>('user');
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isEditMode = !!initialData;
  const currentYearBE = new Date().getFullYear() + 543;
  const yearOptions = Array.from({ length: 100 }, (_, i) => currentYearBE - i); 
  const dayOptions = Array.from({ length: 31 }, (_, i) => i + 1);

  useEffect(() => {
    if (isOpen) {
      loadDepartments();
      if (initialData) {
        setFormData({
          employeeId: initialData.employeeId || '',
          gender: initialData.gender || 'ชาย',
          title: initialData.title || 'นาย',
          fullName: initialData.fullName || '',
          nickname: initialData.nickname || '',
          birthDate: initialData.birthDateISO || '', 
          idCardNumber: initialData.idCardNumber || '',
          department: initialData.department || '',
          phoneNumber: initialData.phoneNumber || '',
        });
        setIdCardImage(initialData.idCardImage || null);
        setEmployeeImage(initialData.employeeImage || null);
        setFlagImageA(initialData.FlagImage_A || (initialData.employeeImage ? FLAG_HAS_IMAGE : FLAG_NO_IMAGE));
      } else {
        setFormData(INITIAL_FORM_DATA);
        setIdCardImage(null);
        setEmployeeImage(null);
        setFlagImageA(FLAG_NO_IMAGE);
        setIdQuality({status: null, msg: ''});
        setFaceMatch({status: null, score: 0, reasoning: ''});
      }
      setError(null);
      setIsSaving(false);
      const isMobile = /android|iPad|iPhone|iPod/i.test(navigator.userAgent);
      setIsMobileDevice(isMobile);
    }
  }, [isOpen, initialData]);

  const loadDepartments = async () => {
    try {
      const docs = await fetchCollectionData('departments');
      if (docs && docs.length > 0) {
        setDepartmentOptions(docs.map(d => (d as unknown as DepartmentData).name).sort());
      }
    } catch (e) { console.warn(e); }
  };

  const handleAiVerifyId = async () => {
    if (!idCardImage) return;
    setAiVerifying('id');
    try {
      const result = await checkDocumentQuality(idCardImage, 'บัตรประชาชน');
      setIdQuality({
        status: result.quality,
        msg: result.quality === 'Pass' ? 'รูปถ่ายมีคุณภาพดี พร้อมใช้งาน' : result.suggestions.join(', ')
      });
    } catch (e) {
      setIdQuality({status: 'Fail', msg: 'AI ไม่สามารถประมวลผลได้'});
    } finally {
      setAiVerifying(null);
    }
  };

  const handleAiFaceMatch = async () => {
    if (!idCardImage || !employeeImage) {
      alert("กรุณาถ่ายรูปบัตรประชาชนและรูปพนักงานก่อนตรวจสอบ");
      return;
    }
    setAiVerifying('face');
    try {
      const result = await verifyIdentityMatch(employeeImage, idCardImage);
      setFaceMatch({
        status: result.match,
        score: result.confidence,
        reasoning: result.reasoning
      });
    } catch (e) {
      alert("เกิดข้อผิดพลาดในการตรวจสอบใบหน้า");
    } finally {
      setAiVerifying(null);
    }
  };

  const initCameraStream = async (mode: 'user' | 'environment') => {
    if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      setCameraStream(stream);
      setCurrentFacingMode(mode);
    } catch (err) {
      setIsCameraOpen(false);
      setError("ไม่สามารถเข้าถึงกล้องได้");
    }
  };

  const startCamera = async (field: 'idCard' | 'employee') => {
    setActiveCameraField(field);
    setIsCameraOpen(true);
    await initCameraStream((field === 'idCard' && isMobileDevice) ? 'environment' : 'user');
  };

  const stopCamera = () => {
    if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
    setCameraStream(null);
    setIsCameraOpen(false);
  };

  const takePhoto = () => {
    if (videoRef.current && activeCameraField) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      const size = activeCameraField === 'employee' ? 600 : 1000;
      canvas.width = size;
      canvas.height = activeCameraField === 'employee' ? size : Math.floor(size * (video.videoHeight / video.videoWidth));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (currentFacingMode === 'user') { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
        if (activeCameraField === 'employee') {
          const sourceSize = Math.min(video.videoWidth, video.videoHeight);
          ctx.drawImage(video, (video.videoWidth - sourceSize) / 2, (video.videoHeight - sourceSize) / 2, sourceSize, sourceSize, 0, 0, canvas.width, canvas.height);
        } else { ctx.drawImage(video, 0, 0, canvas.width, canvas.height); }
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (activeCameraField === 'idCard') { setIdCardImage(dataUrl); setIdQuality({status: null, msg: ''}); }
        else { setEmployeeImage(dataUrl); setFlagImageA(FLAG_HAS_IMAGE); setFaceMatch({status: null, score: 0, reasoning: ''}); }
      }
      stopCamera();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setter(event.target?.result as string);
        if (setter === setEmployeeImage) setFlagImageA(FLAG_HAS_IMAGE);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDatePartChange = (type: 'day' | 'month' | 'year', value: string) => {
    const current = formData.birthDate ? new Date(formData.birthDate) : new Date(currentYearBE - 543 - 25, 0, 1);
    let d = current.getDate(), m = current.getMonth() + 1, y = current.getFullYear() + 543;
    if (type === 'day') d = parseInt(value);
    if (type === 'month') m = parseInt(value);
    if (type === 'year') y = parseInt(value);
    const dateObj = new Date(y - 543, m - 1, d);
    setFormData(prev => ({ ...prev, birthDate: `${dateObj.getFullYear()}-${(dateObj.getMonth() + 1).toString().padStart(2, '0')}-${dateObj.getDate().toString().padStart(2, '0')}` }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'idCardNumber') {
      const raw = value.replace(/\D/g, '').slice(0, 13);
      let formatted = raw.length > 0 ? raw.slice(0, 1) + (raw.length > 1 ? '-' + raw.slice(1, 5) : '') + (raw.length > 5 ? '-' + raw.slice(5, 10) : '') + (raw.length > 10 ? '-' + raw.slice(10, 12) : '') + (raw.length > 12 ? '-' + raw.slice(12, 13) : '') : '';
      setFormData(prev => ({ ...prev, [name]: formatted }));
    } else if (name === 'phoneNumber') {
      const raw = value.replace(/\D/g, '').slice(0, 10);
      let formatted = raw.length > 0 ? raw.slice(0, 3) + (raw.length > 3 ? '-' + raw.slice(3, 6) : '') + (raw.length > 6 ? '-' + raw.slice(6, 10) : '') : '';
      setFormData(prev => ({ ...prev, [name]: formatted }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (formData.idCardNumber.replace(/\D/g, '').length !== 13) return setError("เลขบัตรประชาชนไม่ครบ 13 หลัก");
    if (formData.employeeId.length !== 4) return setError("รหัสพนักงานต้องมี 4 หลัก");
    setIsSaving(true);
    try {
      const qrCodeData = await QRCode.toDataURL(formData.idCardNumber.replace(/\D/g, ''), { margin: 1, width: 200 });
      const payload = { ...formData, birthDateISO: formData.birthDate, idCardImage, employeeImage, FlagImage_A: flagImageA, qrCode: qrCodeData, updatedAt: new Date().toISOString(), aiVerified: faceMatch.status };
      await onSave(formData.employeeId, payload);
      onClose();
    } catch (err: any) { setError("บันทึกไม่สำเร็จ"); }
    finally { setIsSaving(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-6 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-orange-50/80 backdrop-blur-xl rounded-none md:rounded-3xl shadow-2xl w-full max-w-5xl h-full md:h-[90vh] flex flex-col overflow-hidden animate-scale-in border border-white/40">
        
        <div className="flex items-center justify-between px-6 py-4 border-b border-orange-100/50 bg-white/40 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-600 text-white rounded-xl shadow-lg">
              {isEditMode ? <Edit className="w-6 h-6" /> : <User className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="font-black text-xl text-orange-900 leading-tight">{isEditMode ? 'แก้ไขข้อมูลพนักงาน' : 'ลงทะเบียนพนักงานใหม่'}</h3>
              <p className="text-xs font-bold text-orange-400 uppercase tracking-widest">Enhanced Identity & Document Processing</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-red-50 rounded-full text-slate-400 hover:text-red-500 transition-all"><X className="w-6 h-6" /></button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 md:p-10 bg-transparent space-y-10">
          {error && <div className="p-4 bg-red-50/80 backdrop-blur-md border-l-4 border-red-500 text-red-700 rounded-lg flex items-center gap-3"><XCircle className="w-5 h-5 shrink-0" /><span className="text-sm font-bold">{error}</span></div>}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-8">
              {/* Section 1: ID & Basic */}
              <div className="bg-white/60 backdrop-blur-md p-6 rounded-2xl border border-white/60 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-orange-100/50 pb-3">
                  <div className="flex items-center gap-2"><Hash className="w-5 h-5 text-orange-500" /><h4 className="font-bold text-slate-800">1. ข้อมูลประจำตัวและสังกัด</h4></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider">รหัสพนักงาน (4 หลัก)</label><input type="text" name="employeeId" value={formData.employeeId} onChange={handleInputChange} maxLength={4} className={`w-full p-3 border rounded-xl focus:ring-4 focus:ring-orange-100 font-mono text-lg font-black transition-all ${isEditMode ? 'bg-slate-100/50 text-slate-400 border-slate-200' : 'bg-white border-orange-200 text-orange-700'}`} required readOnly={isEditMode} /></div>
                  <div><label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider">สังกัดแผนก</label><select name="department" value={formData.department} onChange={handleInputChange} className="w-full p-3 border border-orange-200 rounded-xl bg-white text-sm font-bold text-slate-700 appearance-none focus:ring-4 focus:ring-orange-100 outline-none"><option value="">-- เลือกแผนก --</option>{departmentOptions.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div><label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider">คำนำหน้า</label><select name="title" value={formData.title} onChange={handleInputChange} className="w-full p-3 border border-orange-200 rounded-xl bg-white text-sm font-bold text-slate-700 focus:ring-4 focus:ring-orange-100 outline-none"><option value="นาย">นาย</option><option value="นาง">นาง</option><option value="น.ส.">น.ส.</option></select></div>
                  <div className="md:col-span-2"><label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider">ชื่อ-นามสกุล</label><input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} className="w-full p-3 border border-orange-200 rounded-xl bg-white text-sm font-bold text-slate-700 focus:ring-4 focus:ring-orange-100 outline-none" required /></div>
                  <div><label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider flex items-center gap-1"><Smile className="w-3 h-3"/> ชื่อเล่น</label><input type="text" name="nickname" value={formData.nickname} onChange={handleInputChange} placeholder="ชื่อเล่น" className="w-full p-3 border border-orange-200 rounded-xl bg-white text-sm font-bold text-slate-700 focus:ring-4 focus:ring-orange-100 outline-none" /></div>
                </div>
                
                {/* Contact Section within Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                   <div>
                      <label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider flex items-center gap-1"><Phone className="w-3 h-3 text-orange-500"/> เบอร์โทรศัพท์ที่ติดต่อได้</label>
                      <input 
                        type="text" 
                        name="phoneNumber" 
                        value={formData.phoneNumber} 
                        onChange={handleInputChange} 
                        placeholder="0XX-XXX-XXXX"
                        className="w-full p-3 border border-orange-200 rounded-xl bg-white font-mono text-lg font-bold text-slate-700 tracking-wider focus:ring-4 focus:ring-orange-100 outline-none" 
                      />
                   </div>
                   <div className="flex flex-col justify-end">
                      <p className="text-[10px] text-orange-400 font-bold uppercase tracking-tighter leading-relaxed italic">
                        * ข้อมูลเบอร์โทรศัพท์จะถูกนำไปใช้ในกรณีฉุกเฉินและแสดงบนบัตรพนักงานเพื่อความสะดวกในการประสานงาน
                      </p>
                   </div>
                </div>
              </div>

              {/* Section 2: ID Docs with AI Verify */}
              <div className="bg-white/60 backdrop-blur-md p-6 rounded-2xl border border-white/60 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-orange-100/50 pb-3">
                  <div className="flex items-center gap-2"><CreditCard className="w-5 h-5 text-orange-500" /><h4 className="font-bold text-slate-800">2. ข้อมูลบัตรประชาชน</h4></div>
                  {idCardImage && (
                    <button onClick={handleAiVerifyId} disabled={!!aiVerifying} className="flex items-center gap-2 px-3 py-1 bg-orange-50 text-orange-600 rounded-lg text-[10px] font-black uppercase hover:bg-orange-100 transition-all">
                      {aiVerifying === 'id' ? <Loader2 className="w-3 h-3 animate-spin"/> : <Zap className="w-3 h-3"/>} ตรวจสอบคุณภาพรูป
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div><label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider">เลขบัตรประจำตัวประชาชน</label><input type="text" name="idCardNumber" value={formData.idCardNumber} onChange={handleInputChange} className="w-full p-3 border border-orange-200 rounded-xl bg-white font-mono text-lg font-bold text-slate-700 tracking-widest focus:ring-4 focus:ring-orange-100 outline-none" required /></div>
                  <div><label className="block text-xs font-black text-slate-400 uppercase mb-1.5 tracking-wider">วันเกิด (พ.ศ.)</label>
                    <div className="flex gap-2">
                      <select value={formData.birthDate ? new Date(formData.birthDate).getDate() : ''} onChange={(e) => handleDatePartChange('day', e.target.value)} className="flex-1 p-3 border border-orange-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-orange-100 outline-none"><option value="">วัน</option>{dayOptions.map(d => <option key={d} value={d}>{d}</option>)}</select>
                      <select value={formData.birthDate ? new Date(formData.birthDate).getMonth() + 1 : ''} onChange={(e) => handleDatePartChange('month', e.target.value)} className="flex-1 p-3 border border-orange-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-orange-100 outline-none"><option value="">เดือน</option>{THAI_MONTHS.map((m, i) => <option key={i} value={i+1}>{m}</option>)}</select>
                      <select value={formData.birthDate ? new Date(formData.birthDate).getFullYear() + 543 : ''} onChange={(e) => handleDatePartChange('year', e.target.value)} className="flex-1 p-3 border border-orange-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-orange-100 outline-none"><option value="">พ.ศ.</option>{yearOptions.map(y => <option key={y} value={y}>{y}</option>)}</select>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <div className={`w-full h-56 bg-white/40 backdrop-blur-sm border-2 border-dashed rounded-2xl flex items-center justify-center overflow-hidden transition-all ${idQuality.status === 'Pass' ? 'border-green-400' : idQuality.status === 'Fail' ? 'border-red-400' : 'border-orange-200'}`}>
                    {idCardImage ? <img src={idCardImage} className="w-full h-full object-contain" /> : <div className="flex flex-col items-center gap-2 text-orange-300"><CreditCard className="w-12 h-12 opacity-30"/><span className="text-[10px] font-bold uppercase tracking-widest">ยังไม่ได้สแกนบัตร</span></div>}
                  </div>
                  <div className="absolute inset-0 bg-orange-900/40 flex items-center justify-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl backdrop-blur-sm">
                    <button type="button" onClick={() => startCamera('idCard')} className="p-4 bg-white text-orange-600 rounded-full hover:scale-110 shadow-xl"><Camera className="w-6 h-6"/></button>
                    <div className="relative"><button type="button" className="p-4 bg-white text-slate-600 rounded-full hover:scale-110 shadow-xl"><Upload className="w-6 h-6"/></button><input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, setIdCardImage)} className="absolute inset-0 opacity-0 cursor-pointer" /></div>
                  </div>
                </div>
                {idQuality.status && (
                  <div className={`p-3 rounded-xl flex items-start gap-3 border ${idQuality.status === 'Pass' ? 'bg-green-50 border-green-100 text-green-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
                    {idQuality.status === 'Pass' ? <CheckCircle className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
                    <span className="text-xs font-bold leading-relaxed">{idQuality.msg}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-1 space-y-8">
              {/* Profile Image with Face Match */}
              <div className="bg-white/60 backdrop-blur-md p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col items-center">
                <div className="w-full flex items-center justify-between mb-6 border-b border-orange-100/50 pb-3">
                  <div className="flex items-center gap-2"><ImageIcon className="w-5 h-5 text-orange-500" /><h4 className="font-bold text-slate-800">3. รูปพนักงาน</h4></div>
                  <div className={`text-[9px] px-2 py-0.5 rounded-full border font-black uppercase ${flagImageA === FLAG_HAS_IMAGE ? 'bg-green-100 text-green-700' : 'bg-orange-100'}`}>{flagImageA}</div>
                </div>

                <div className="relative group">
                   <div className={`w-64 h-64 rounded-full border-4 border-white shadow-2xl bg-white/40 backdrop-blur-sm overflow-hidden flex items-center justify-center relative transition-all ${faceMatch.status === true ? 'ring-8 ring-green-100' : faceMatch.status === false ? 'ring-8 ring-red-100' : ''}`}>
                      {employeeImage ? <img src={employeeImage} className="w-full h-full object-cover" /> : <User className="w-24 h-24 text-orange-100" />}
                      <div className="absolute inset-0 bg-orange-900/40 flex items-center justify-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                        <button type="button" onClick={() => startCamera('employee')} className="p-4 bg-white text-orange-600 rounded-full hover:scale-110 shadow-xl"><Camera className="w-6 h-6"/></button>
                        <div className="relative"><button type="button" className="p-4 bg-white text-slate-600 rounded-full hover:scale-110 shadow-xl"><Upload className="w-6 h-6"/></button><input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, setEmployeeImage)} className="absolute inset-0 opacity-0 cursor-pointer" /></div>
                      </div>
                   </div>
                   {faceMatch.status !== null && (
                     <div className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase shadow-xl flex items-center gap-2 ${faceMatch.status ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                       {faceMatch.status ? <UserCheck className="w-3 h-3"/> : <AlertTriangle className="w-3 h-3"/>} {faceMatch.status ? `Verified (${faceMatch.score}%)` : 'Match Failed'}
                     </div>
                   )}
                </div>

                {idCardImage && employeeImage && faceMatch.status === null && (
                  <button onClick={handleAiFaceMatch} disabled={!!aiVerifying} className="mt-8 w-full py-3 bg-orange-900 text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-black shadow-lg">
                    {aiVerifying === 'face' ? <Loader2 className="w-4 h-4 animate-spin"/> : <ShieldCheck className="w-4 h-4 text-emerald-400"/>} ยืนยันตัวตนด้วย AI
                  </button>
                )}

                {faceMatch.reasoning && (
                  <div className="mt-4 p-3 bg-white/40 border border-orange-100 rounded-xl text-[10px] text-orange-500 font-bold italic text-center leading-relaxed">
                    " {faceMatch.reasoning} "
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 border-t border-orange-100/50 bg-white/40 sticky bottom-0 z-20 flex flex-col md:flex-row justify-between items-center gap-4">
           <div className="flex items-center gap-2 text-orange-400"><CheckCircle className="w-4 h-4" /><span className="text-[10px] font-bold uppercase tracking-widest">ข้อมูลได้รับการตรวจสอบคุณภาพเบื้องต้นแล้ว</span></div>
           <div className="flex items-center gap-3 w-full md:w-auto">
              <button onClick={onClose} className="flex-1 md:flex-none px-8 py-3.5 text-sm font-black text-slate-500 hover:bg-white/60 rounded-2xl transition-all">ยกเลิก</button>
              <button onClick={handleSubmit} disabled={isSaving || (faceMatch.status === false)} className="flex-1 md:flex-none px-12 py-3.5 text-sm font-black text-white bg-orange-600 hover:bg-orange-700 rounded-2xl shadow-xl shadow-orange-200 transition-all flex items-center justify-center gap-3 disabled:opacity-50">
                {isSaving ? <><Loader2 className="w-5 h-5 animate-spin"/> กำลังบันทึก...</> : <><Save className="w-5 h-5"/> {isEditMode ? 'บันทึกการแก้ไข' : 'ลงทะเบียนข้อมูล'}</>}
              </button>
           </div>
        </div>
      </div>

      {isCameraOpen && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          <div className="flex items-center justify-between p-4 bg-black/50 absolute top-0 left-0 right-0 z-10 text-white">
             <div className="flex items-center gap-3"><Camera className="w-6 h-6 text-orange-400" /><div><div className="text-sm font-black uppercase tracking-wider">{activeCameraField === 'idCard' ? 'ถ่ายภาพบัตรประชาชน' : 'ถ่ายภาพพนักงาน'}</div><div className="text-[10px] text-orange-400">Identity Capture Assistant</div></div></div>
             <button onClick={stopCamera} className="p-3"><X className="w-6 h-6"/></button>
          </div>
          <div className="flex-1 relative flex items-center justify-center bg-slate-900">
             <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover ${currentFacingMode === 'user' ? 'scale-x-[-1]' : ''}`} />
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                {activeCameraField === 'idCard' ? <div className="w-[85%] max-w-[500px] aspect-[1.58/1] border-4 border-orange-500/50 rounded-2xl shadow-[0_0_0_9999px_rgba(15,23,42,0.8)]" /> : <div className="w-[80%] max-w-[400px] aspect-square border-4 border-orange-500 rounded-full shadow-[0_0_0_9999px_rgba(15,23,42,0.8)]" />}
             </div>
          </div>
          <div className="p-10 bg-black flex items-center justify-center pb-24"><button onClick={takePhoto} className="w-24 h-24 rounded-full bg-white border-[12px] border-slate-800 shadow-2xl active:scale-90 transition-transform"><div className="w-full h-full rounded-full border-2 border-slate-100" /></button></div>
        </div>
      )}
    </div>
  );
};
