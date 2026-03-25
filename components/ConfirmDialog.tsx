import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Lock } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isProcessing: boolean;
  requiredPin?: string; // Optional prop for security PIN
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ 
  isOpen, 
  title, 
  message, 
  confirmLabel = "Confirm", 
  cancelLabel = "Cancel", 
  onConfirm, 
  onCancel,
  isProcessing,
  requiredPin
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError(false);
      // Auto focus
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  const handleConfirmClick = () => {
    if (requiredPin) {
      if (pin === requiredPin) {
        onConfirm();
      } else {
        setError(true);
        setPin(''); // Clear input on error
        setTimeout(() => inputRef.current?.focus(), 100);
      }
    } else {
      onConfirm();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleConfirmClick();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm border border-slate-200 overflow-hidden animate-scale-in">
        
        <div className="p-6 flex flex-col items-center text-center">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${requiredPin ? 'bg-slate-100' : 'bg-red-100'}`}>
            {requiredPin ? (
               <Lock className="w-6 h-6 text-slate-600" />
            ) : (
               <AlertTriangle className="w-6 h-6 text-red-600" />
            )}
          </div>
          
          <h3 className="text-lg font-bold text-slate-900 mb-2">{title}</h3>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            {message}
          </p>

          {requiredPin && (
            <div className="w-full mb-6">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Security PIN Required
              </label>
              <input
                ref={inputRef}
                type="password"
                value={pin}
                onChange={(e) => { setPin(e.target.value); setError(false); }}
                onKeyDown={handleKeyDown}
                placeholder="Enter PIN to delete"
                className={`w-full text-center p-3 border rounded-lg focus:outline-none focus:ring-2 font-mono text-lg tracking-widest transition-all ${
                  error 
                  ? 'border-red-300 bg-red-50 focus:ring-red-200 text-red-600 placeholder-red-300' 
                  : 'border-slate-300 focus:ring-slate-200 text-slate-800'
                }`}
                autoFocus
                autoComplete="off"
              />
              {error && (
                <p className="text-xs text-red-500 font-semibold mt-2 animate-pulse">
                  Incorrect PIN. Access Denied.
                </p>
              )}
            </div>
          )}

          <div className="flex gap-3 w-full">
            <button
              onClick={onCancel}
              disabled={isProcessing}
              className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              onClick={handleConfirmClick}
              disabled={isProcessing || (!!requiredPin && pin.length === 0)}
              className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg shadow-md shadow-red-200 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};