
import React, { useState, useEffect, useRef } from 'react';

interface LoginModalProps {
  onClose: () => void;
  onLogin: (password: string) => boolean;
  recoveryEmail: string;
  officialEmail?: string;
}

type AuthMode = 'LOGIN' | 'FORGOT' | 'OTP' | 'RESET' | 'SUCCESS';

const LoginModal: React.FC<LoginModalProps> = ({ onClose, onLogin, recoveryEmail, officialEmail }) => {
  const [mode, setMode] = useState<AuthMode>('LOGIN');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isSending, setIsSending] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const addLog = (msg: string) => {
    setTerminalLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const maskEmail = (email: string) => {
    const [localPart, domain = ''] = email.split('@');
    if (!localPart) return email;
    const visibleStart = localPart.slice(0, 2);
    const maskedLocal = `${visibleStart}${'*'.repeat(Math.max(2, localPart.length - 2))}`;
    return domain ? `${maskedLocal}@${domain}` : maskedLocal;
  };

  const resetRecoveryState = () => {
    setOtp(['', '', '', '', '', '']);
    setNewPassword('');
    setConfirmPassword('');
    setIsSending(false);
    setShowTerminal(false);
    setTerminalLogs([]);
    setGeneratedOtp('');
    setError(false);
    setErrorMsg('');
  };

  const normalizedRecoveryEmail = recoveryEmail.toLowerCase().trim();
  const normalizedOfficialEmail = (officialEmail || '').toLowerCase().trim();
  const acceptedRecoveryEmails = Array.from(
    new Set([normalizedRecoveryEmail, normalizedOfficialEmail].filter(Boolean))
  );

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onLogin(password)) {
      setError(false);
    } else {
      setError(true);
      setErrorMsg('Invalid Identity Key');
      setPassword('');
    }
  };

  useEffect(() => {
    if (mode === 'LOGIN') {
      resetRecoveryState();
      setEmailInput('');
    }
  }, [mode]);

  const validateIdentity = async () => {
    if (!emailInput.trim()) {
      setError(true);
      setErrorMsg('Recovery email is required');
      return;
    }

    if (!acceptedRecoveryEmails.includes(emailInput.toLowerCase().trim())) {
      setError(true);
      setErrorMsg('That recovery email does not match the saved admin email');
      return;
    }

    await initiateForgotFlow();
  };

  const initiateForgotFlow = () => {
    setIsSending(true);
    setError(false);
    setErrorMsg('');
    setShowTerminal(true);
    setTerminalLogs(["RECOVERY_REQUEST_ACCEPTED", "VERIFYING_REGISTERED_EMAIL"]);
    setOtp(['', '', '', '', '', '']);
    const masked = maskEmail(recoveryEmail);
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));

    setGeneratedOtp(otpCode);
    addLog("LOCAL_RECOVERY: NO_EMAIL_CONNECTION_REQUIRED");
    addLog(`DELIVERY: RESET_CODE_READY_FOR ${masked}`);
    addLog(`OTP_READY: ${otpCode}`);
    addLog("WAITING_FOR_OTP_CONFIRMATION");
    setMode('OTP');
    setIsSending(false);
  };

  const handleOtpChange = (index: number, value: string) => {
    if (isNaN(Number(value))) return;
    const newOtpDigits = [...otp];
    newOtpDigits[index] = value.substring(value.length - 1);
    setOtp(newOtpDigits);

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const verifyOtp = () => {
    const entered = otp.join('');
    if (entered.length !== 6) {
      setError(true);
      setErrorMsg('Enter the full 6-digit reset code');
      return;
    }

    setIsSending(true);

    if (!generatedOtp || entered !== generatedOtp) {
      addLog("VERIFY: RESET_CODE_REJECTED");
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
      setError(true);
      setErrorMsg('Incorrect reset code');
      setIsSending(false);
      return;
    }

    addLog("VERIFY: RESET_CODE_CONFIRMED");
    setMode('RESET');
    setError(false);
    setErrorMsg('');
    setIsSending(false);
  };

  const handleFinalReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError(true);
      setErrorMsg('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(true);
      setErrorMsg('Passwords do not match');
      return;
    }

    localStorage.setItem('pp_admin_key', newPassword);
    setMode('SUCCESS');
    addLog("COMMIT: ADMIN_PASSWORD_UPDATED");
    
    setTimeout(() => {
      onLogin(newPassword);
    }, 2500);
  };

  const steps = [
    { id: 'FORGOT', label: 'Identity' },
    { id: 'OTP', label: 'Verify' },
    { id: 'RESET', label: 'Reset' }
  ];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center px-4 bg-black/95 backdrop-blur-md transition-all duration-500">
      <div className="w-full max-w-md glass p-10 rounded-[3rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)] relative overflow-hidden border border-white/10">
        
        <div className={`absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl transition-all duration-1000 ${mode === 'OTP' ? 'bg-blue-500/30' : 'bg-emerald-500/10'}`}></div>

        <div className="relative z-10">
          <button onClick={onClose} className="absolute -top-4 -right-4 p-3 text-gray-500 hover:text-white transition-colors bg-white/5 rounded-full border border-white/5">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>

          {['FORGOT', 'OTP', 'RESET'].includes(mode) && (
            <div className="flex justify-center gap-4 mb-10">
              {steps.map((step, i) => (
                <div key={step.id} className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full transition-all duration-500 ${mode === step.id ? 'bg-blue-500 scale-125 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : i < steps.findIndex(s => s.id === mode) ? 'bg-emerald-500' : 'bg-white/10'}`}></div>
                  <span className={`text-[8px] font-black uppercase tracking-widest ${mode === step.id ? 'text-white' : 'text-gray-600'}`}>{step.label}</span>
                </div>
              ))}
            </div>
          )}

          {mode === 'LOGIN' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-10">
                <div className="w-20 h-20 bg-blue-600 rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 shadow-2xl">
                  <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                </div>
                <h2 className="text-3xl font-heading font-bold mb-2 tracking-tight">Access Analytics</h2>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Administrator Portal</p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-1">Identity Key</label>
                  <div className="relative">
                    <input autoFocus type={showPassword ? "text" : "password"} value={password} onChange={(e) => {setPassword(e.target.value); setError(false);}} placeholder="••••••••" className={`w-full bg-white/[0.03] border ${error ? 'border-red-500/50' : 'border-white/10'} rounded-2xl px-6 py-5 pr-14 focus:outline-none focus:ring-1 focus:ring-blue-500 text-white font-mono`} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors">
                      {showPassword ? (
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.29 3.29m0 0a10.05 10.05 0 015.71-1.29c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0l-3.29-3.29" /></svg>
                      ) : (
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      )}
                    </button>
                  </div>
                  {error && <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest mt-2 ml-1">{errorMsg}</p>}
                </div>
                <button type="submit" className="w-full py-5 bg-white text-black font-black text-[11px] uppercase tracking-[0.5em] rounded-2xl hover:bg-blue-600 hover:text-white transition-all shadow-2xl">Authenticate</button>
                <div className="text-center"><button type="button" onClick={() => { resetRecoveryState(); setMode('FORGOT'); }} className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-600 hover:text-blue-500 transition-colors">Forgot Password?</button></div>
              </form>
            </div>
          )}

          {mode === 'FORGOT' && (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <div className="text-center mb-10">
                <h2 className="text-3xl font-heading font-bold mb-2 tracking-tight">Password Recovery</h2>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Enter the registered recovery email</p>
              </div>
              <div className="space-y-6">
                <div className="space-y-3">
                   <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-1">Recovery Email</label>
                   <input 
                     autoFocus 
                     type="email" 
                     value={emailInput} 
                     onChange={(e) => {setEmailInput(e.target.value); setError(false);}} 
                     placeholder="identity@registry.com" 
                     className={`w-full bg-white/[0.03] border ${error ? 'border-red-500/50' : 'border-white/10'} rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono text-sm`} 
                   />
                   {error && <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest mt-2 ml-1">{errorMsg}</p>}
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  We will verify the email and generate a one-time reset code for this device session.
                </p>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Expected email: {maskEmail(acceptedRecoveryEmails[0] || recoveryEmail)}
                </p>
                
                <button 
                  type="button"
                  onClick={validateIdentity} 
                  disabled={isSending} 
                  className="w-full py-5 bg-blue-600 text-white font-black text-[11px] uppercase tracking-[0.5em] rounded-2xl hover:bg-blue-500 transition-all flex items-center justify-center gap-4 shadow-xl"
                >
                  {isSending ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>Sending code...</> : 'Send Reset Code'}
                </button>
                
                <button type="button" onClick={() => setMode('LOGIN')} className="w-full mt-4 text-[9px] font-black uppercase tracking-[0.3em] text-gray-600 hover:text-white transition-colors">Back to Login</button>
              </div>
            </div>
          )}

          {mode === 'OTP' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="text-center mb-10">
                <h2 className="text-3xl font-heading font-bold mb-2 tracking-tight">Verify Reset Code</h2>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Enter the 6-digit code sent to {maskEmail(recoveryEmail)}</p>
              </div>
              <div className="flex justify-between gap-2 mb-10">
                {otp.map((digit, i) => (
                  <input key={i} ref={el => { otpRefs.current[i] = el; }} type="text" maxLength={1} value={digit} onChange={(e) => handleOtpChange(i, e.target.value)} onKeyDown={(e) => handleOtpKeyDown(i, e)} className="w-full aspect-square bg-white/[0.03] border border-white/10 rounded-xl text-center text-xl font-bold text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all" />
                ))}
              </div>
              {error && <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest text-center mb-6">{errorMsg}</p>}
              <div className="space-y-4">
                <button type="button" onClick={verifyOtp} disabled={isSending} className="w-full py-5 bg-emerald-600 text-white font-black text-[11px] uppercase tracking-[0.5em] rounded-2xl hover:bg-emerald-500 transition-all shadow-2xl disabled:opacity-50">{isSending ? 'Verifying...' : 'Verify Code'}</button>
                <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-[0.3em]">
                  <button type="button" onClick={initiateForgotFlow} disabled={isSending} className="text-gray-600 hover:text-white transition-colors disabled:opacity-40">Resend Code</button>
                  <button type="button" onClick={() => setShowTerminal(!showTerminal)} className="text-blue-500/50 hover:text-blue-500 transition-colors">Debug Console</button>
                </div>
              </div>
            </div>
          )}

          {mode === 'RESET' && (
            <div className="animate-in fade-in zoom-in-95 duration-500">
              <div className="text-center mb-10">
                <h2 className="text-3xl font-heading font-bold mb-2 tracking-tight">Create New Password</h2>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Update your admin login password</p>
              </div>
              <form onSubmit={handleFinalReset} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">New Password</label>
                  <input type="password" value={newPassword} onChange={(e) => {setNewPassword(e.target.value); setError(false);}} className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 text-white font-mono" placeholder="••••••••" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">Confirm Password</label>
                  <input type="password" value={confirmPassword} onChange={(e) => {setConfirmPassword(e.target.value); setError(false);}} className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 text-white font-mono" placeholder="••••••••" />
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">Use at least 8 characters so the admin account is harder to guess on shared devices.</p>
                {error && <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest mt-2">{errorMsg}</p>}
                <button type="submit" className="w-full py-5 bg-white text-black font-black text-[11px] uppercase tracking-[0.5em] rounded-2xl hover:bg-emerald-600 hover:text-white transition-all shadow-2xl">Save New Password</button>
              </form>
            </div>
          )}

          {mode === 'SUCCESS' && (
            <div className="text-center py-10 animate-in fade-in zoom-in duration-700">
               <div className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-[0_0_50px_rgba(16,185,129,0.4)]">
                 <svg className="h-12 w-12 text-white animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
               </div>
               <h2 className="text-3xl font-heading font-bold mb-4 tracking-tight">Protocol Success</h2>
               <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-[0.4em]">Establishing New Session...</p>
            </div>
          )}
        </div>

        {showTerminal && (
          <div className="mt-8 pt-6 border-t border-white/10 animate-in slide-in-from-bottom-4">
            <div className="bg-black/60 rounded-3xl p-6 border border-emerald-500/20 font-mono text-[10px] overflow-hidden relative">
              <div className="space-y-2 mb-4 max-h-[100px] overflow-y-auto custom-scrollbar text-gray-500">
                {terminalLogs.map((log, i) => (
                  <p key={i} className={`${log.includes('OTP_READY') ? 'text-blue-400 font-black' : ''}`}>{log}</p>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginModal;
