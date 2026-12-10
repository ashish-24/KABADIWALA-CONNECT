import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ServiceAreaInput from '../components/ServiceAreaInput';
import {
  ArrowLeft,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Handshake,
  Home,
  ScanLine,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/Navbar';
import LanguageSwitcher from '../components/LanguageSwitcher';
import HeroIllustration from '../components/HeroIllustration';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiFetch, getAccountSnapshot, saveAccountSnapshot } from '../lib/api';

const ROLES = [
  {
    id: 'collector',
    title: 'Collector',
    desc: 'Compare prices, request handovers and track earnings.',
    icon: User,
  },
  {
    id: 'recycler',
    title: 'Recycler',
    desc: 'Receive requests, share quotes and manage materials.',
    icon: Building2,
  },
  {
    id: 'household',
    title: 'Household / Business Contributor',
    desc: 'Explore prices and connect with a collector or recycler.',
    icon: Home,
  },
];

const COLLECT_MATERIALS = [
  'Circuit Boards',
  'Copper Cables',
  'Aluminium',
  'Iron & Steel',
  'Motors',
  'Mixed scrap',
];

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const modeParam = searchParams.get('mode');
  const roleParam = searchParams.get('role');
  const initialMode = modeParam === 'login' ? 'login' : 'role';
  const initialRole = roleParam || 'collector';

  // Steps: 'role' | 'register' | 'otp' | 'success' | 'setup' | 'business' | 'login' | 'forgot'
  const [step, setStep] = useState(initialMode);
  const [role, setRole] = useState(initialRole);
  const [loginRoleTab, setLoginRoleTab] = useState('collector');

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [language, setLanguage] = useState('English');
  const [serviceArea, setServiceArea] = useState('Indiranagar, Bengaluru');
  const [regLocMeta, setRegLocMeta] = useState({ city: '', state: '', pincode: '', lat: null, lng: null });
  const [agreed, setAgreed] = useState(true);

  // OTP
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(28);
  const [otpInfo, setOtpInfo] = useState(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpPurpose, setOtpPurpose] = useState('register'); // 'register' | 'login'
  const [loginChallengeToken, setLoginChallengeToken] = useState('');

  // Setup step 3 (collector/household)
  const [selectedMats, setSelectedMats] = useState(['Circuit Boards', 'Copper Cables', 'Aluminium']);
  const [notifQuote, setNotifQuote] = useState(true);
  const [notifPrice, setNotifPrice] = useState(true);
  const [notifTips, setNotifTips] = useState(false);

  // Recycler onboarding
  const [bizName, setBizName] = useState('');
  const [bizArea, setBizArea] = useState('Indiranagar, Bengaluru');
  const [bizLocMeta, setBizLocMeta] = useState({ city: '', state: '', pincode: '', lat: null, lng: null });
  const [authLicense, setAuthLicense] = useState('');
  const [capacityMta, setCapacityMta] = useState('500');
  const [bizMaterials, setBizMaterials] = useState('Circuit Boards, Copper Cables, Aluminium');
  const [bizHours, setBizHours] = useState('Mon–Sat · 09:00–18:00');
  const [bizPickup, setBizPickup] = useState('Pickup & dropoff by agreement');

  // Forgot password
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetChallengeToken, setResetChallengeToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, verifyLoginOtp, register, updateProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (modeParam === 'login') {
      setError('');
      setNotice('');
      setStep('login');
    } else if (modeParam === 'register') {
      setError('');
      setNotice('');
      if (roleParam) setRole(roleParam);
      setStep('role');
    }
  }, [modeParam, roleParam]);

  useEffect(() => {
    const timerActive = step === 'otp' || (step === 'forgot' && Boolean(resetChallengeToken));
    if (!timerActive || resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, resetChallengeToken, resendTimer]);

  const redirectByRole = (r) => {
    if (r === 'admin') navigate('/admin');
    else if (r === 'recycler') navigate('/recycler');
    else navigate('/portal');
  };

  const goToStep = (nextStep, { keepNotice = false } = {}) => {
    setError('');
    if (!keepNotice) setNotice('');
    if (nextStep === 'forgot') {
      if (!recoveryEmail && email && email.includes('@')) {
        setRecoveryEmail(email.trim());
      }
      setResetChallengeToken('');
      setOtp(['', '', '', '', '', '']);
      setNewPass('');
      setConfirmPass('');
    }
    setStep(nextStep);
  };

  const sendOtpToEmail = async (targetEmail, targetName, { checkAvailability = false } = {}) => {
    setError('');
    setSendingOtp(true);
    try {
      const data = await apiFetch('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({
          email: targetEmail.trim(),
          name: targetName.trim(),
          checkAvailability,
          ...(checkAvailability ? { accountSnapshot: getAccountSnapshot(targetEmail) } : {}),
        }),
      });
      setOtpInfo(data);
      setOtp(['', '', '', '', '', '']);
      setResendTimer(28);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setSendingOtp(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!agreed) {
      setError('Please accept the Terms and Privacy Notice to continue.');
      return;
    }
    if (!name.trim() || !email.trim()) {
      setError('Please enter your name and email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      setOtpPurpose('register');
      setLoginChallengeToken('');
      const sent = await sendOtpToEmail(email, name, { checkAvailability: true });
      if (sent) {
        setStep('otp');
      }
    } finally {
      setLoading(false);
    }
  };

  const resendActiveOtp = async () => {
    if (otpPurpose === 'login') {
      setError('');
      setSendingOtp(true);
      try {
        const data = await apiFetch('/auth/resend-login-otp', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            loginChallengeToken,
          }),
        });
        setOtpInfo(data);
        setOtp(['', '', '', '', '', '']);
        setResendTimer(28);
      } catch (err) {
        setError(err.message);
      } finally {
        setSendingOtp(false);
      }
      return;
    }
    await sendOtpToEmail(email, name, { checkAvailability: true });
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const code = otp.join('').replace(/\D/g, '').trim();
    if (code.length !== 6) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }
    setLoading(true);
    try {
      if (otpPurpose === 'login') {
        const user = await verifyLoginOtp({
          email: email.trim(),
          code,
          otpToken: otpInfo?.otpToken,
          loginChallengeToken,
        });
        redirectByRole(user.role);
        return;
      }

      const verifyData = await apiFetch('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          code,
          otpToken: otpInfo?.otpToken,
        }),
      });
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        business_name: role === 'recycler' ? bizName || `${name.trim()} Recycling` : '',
        city: regLocMeta.city || serviceArea.split(',')[0]?.trim() || 'Bengaluru',
        state: regLocMeta.state || '',
        pincode: regLocMeta.pincode || '',
        address: serviceArea,
        lat: regLocMeta.lat ?? null,
        lng: regLocMeta.lng ?? null,
        materials_accepted: selectedMats.join(', '),
        verificationToken: verifyData.verificationToken,
      });
      setStep('success');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyOtpDigits = (startIndex, rawText) => {
    const digits = String(rawText || '').replace(/\D/g, '');
    if (!digits) return;
    const baseIndex = digits.length >= 6 ? 0 : startIndex;
    const next = [...otp];
    for (let offset = 0; offset < digits.length && baseIndex + offset < 6; offset++) {
      next[baseIndex + offset] = digits[offset];
    }
    setOtp(next);
    const focusIndex = Math.min(baseIndex + digits.length, 5);
    document.getElementById(`otp-digit-${focusIndex}`)?.focus();
  };

  const handleFinishSetup = async () => {
    setLoading(true);
    try {
      await updateProfile({
        city: serviceArea.split(',')[0]?.trim() || 'Bengaluru',
        materials_accepted: selectedMats.join(', '),
      });
    } catch {
      // ignore if demo
    } finally {
      setLoading(false);
      redirectByRole(role);
    }
  };

  const handleFinishBusiness = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateProfile({
        business_name: bizName || `${name} Circular Materials`,
        city: bizLocMeta.city || bizArea.split(',')[0]?.trim() || 'Bengaluru',
        state: bizLocMeta.state || '',
        pincode: bizLocMeta.pincode || '560038',
        address: bizArea,
        lat: bizLocMeta.lat ?? null,
        lng: bizLocMeta.lng ?? null,
        auth_license: authLicense.trim() || `SPCB-AUTH-${Math.floor(1000 + Math.random() * 9000)}`,
        capacity_mta: Number(capacityMta) || 500,
        verified_status: 'verified',
        materials_accepted: bizMaterials,
      });
    } catch {
      // ignore
    } finally {
      setLoading(false);
      redirectByRole('recycler');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res?.otpRequired) {
        setOtpPurpose('login');
        setLoginChallengeToken(res.loginChallengeToken || '');
        setOtpInfo(res);
        setOtp(['', '', '', '', '', '']);
        setResendTimer(28);
        setStep('otp');
        return;
      }
      if (res?.user) {
        redirectByRole(res.user.role);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const target = recoveryEmail.trim();
    if (!target || !target.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }
    setSendingOtp(true);
    try {
      const data = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          email: target,
          accountSnapshot: getAccountSnapshot(target),
        }),
      });
      setResetChallengeToken(data.resetChallengeToken || '');
      setOtpInfo(data);
      setOtp(['', '', '', '', '', '']);
      setResendTimer(28);
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResendResetOtp = async () => {
    setError('');
    setSendingOtp(true);
    try {
      const target = recoveryEmail.trim();
      const data = await apiFetch('/auth/resend-reset-otp', {
        method: 'POST',
        body: JSON.stringify({
          email: target,
          resetChallengeToken,
          accountSnapshot: getAccountSnapshot(target),
        }),
      });
      setOtpInfo(data);
      setOtp(['', '', '', '', '', '']);
      setResendTimer(28);
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const target = recoveryEmail.trim();
    const code = otp.join('').replace(/\D/g, '').trim();
    if (code.length !== 6) {
      setError('Please enter all 6 digits of your password reset OTP.');
      return;
    }
    if (newPass.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPass !== confirmPass) {
      setError('New password and confirm password do not match.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: target,
          code,
          newPassword: newPass,
          otpToken: otpInfo?.otpToken,
          resetChallengeToken,
          accountSnapshot: getAccountSnapshot(target),
        }),
      });
      if (data.accountSnapshot) {
        saveAccountSnapshot(target, data.accountSnapshot);
      }
      setEmail(target);
      setPassword('');
      setResetChallengeToken('');
      setNewPass('');
      setConfirmPass('');
      setOtp(['', '', '', '', '', '']);
      setNotice(data.message || 'Password updated! Please sign in with your new password.');
      goToStep('login', { keepNotice: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderOtpGrid = () => (
    <div className="grid grid-cols-6 gap-2.5">
      {otp.map((digit, i) => (
        <input
          key={i}
          id={`otp-digit-${i}`}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          value={digit}
          onFocus={(e) => e.target.select()}
          onPaste={(e) => {
            e.preventDefault();
            applyOtpDigits(i, e.clipboardData.getData('text'));
          }}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '');
            if (!digits) {
              const next = [...otp];
              next[i] = '';
              setOtp(next);
              return;
            }
            if (digits.length === 2 && otp[i]) {
              const typed = digits[0] === otp[i] ? digits[1] : digits[0];
              applyOtpDigits(i, typed);
              return;
            }
            applyOtpDigits(i, digits);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !otp[i] && i > 0) {
              document.getElementById(`otp-digit-${i - 1}`)?.focus();
            } else if (e.key === 'ArrowLeft' && i > 0) {
              e.preventDefault();
              document.getElementById(`otp-digit-${i - 1}`)?.focus();
            } else if (e.key === 'ArrowRight' && i < 5) {
              e.preventDefault();
              document.getElementById(`otp-digit-${i + 1}`)?.focus();
            }
          }}
          className="h-12 text-center text-base font-bold rounded-xl border border-[#E2DFF0] focus:border-[#6C47FF] focus:ring-2 focus:ring-[#6C47FF]/20 focus:outline-none"
        />
      ))}
    </div>
  );

  const toggleMaterial = (mat) => {
    setSelectedMats((prev) =>
      prev.includes(mat) ? prev.filter((m) => m !== mat) : [...prev, mat]
    );
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Lavender Brand Panel (matching all Auth screenshots) */}
      <div className="lg:col-span-5 bg-[#F6F4FF] border-r border-[#ECEAF5] p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <BrandLogo />
          <div className="mt-10">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
              PEOPLE. MATERIALS. POSSIBILITIES.
            </div>
            <h1 className="mt-2 text-3xl font-extrabold text-[#111827] tracking-tight leading-tight">
              {t('auth_left_title')}
            </h1>
            <p className="mt-2 text-sm text-[#4B5563]">
              {t('auth_left_sub')}
            </p>
          </div>
          <div className="mt-8">
            <HeroIllustration compact />
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <div className="text-xs text-[#4B5563]">
            <div className="font-bold text-[#111827]">Turso-backed accounts &amp; demo verification</div>
            <div className="text-[11px] text-[#6B7280] mt-0.5">
              Accounts are persisted in Turso/libSQL. OTP step illustrates contact verification.
            </div>
          </div>
          <div className="pt-3 border-t border-[#E4DFFB] flex items-center justify-between text-[11px] text-[#6B7280]">
            <span>Accessible, people-first recycling</span>
            <Link to="/auth/states" className="text-[#6C47FF] font-semibold hover:underline">
              State specimens
            </Link>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-7 p-6 sm:p-12 flex flex-col justify-center max-w-xl w-full mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C47FF] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to website
          </Link>
          <LanguageSwitcher />
        </div>

        {notice && (
          <div className="mb-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-medium text-[#047857]">
            {notice}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs font-medium text-[#991B1B]">
            {error}
          </div>
        )}

        {/* 1. ROLE SELECTION (Image 9) */}
        {step === 'role' && (
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
              YOUR NEXT CHAPTER STARTS HERE
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#111827]">{t('auth_how_connect')}</h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Choose a workspace that fits what you do. You can review your choice before registration.
            </p>

            <div className="mt-6 space-y-3">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3.5 transition-all ${
                      active
                        ? 'border-[#6C47FF] bg-[#F5F3FF]/60 ring-1 ring-[#6C47FF]'
                        : 'border-[#E2DFF0] hover:bg-[#FAFAFC]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-[#EDE9FE] text-[#6C47FF]' : 'bg-[#F3F4F6] text-[#4B5563]'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#111827]">{r.title}</div>
                        <div className="text-xs text-[#6B7280] mt-0.5">{r.desc}</div>
                      </div>
                    </div>
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? 'border-[#6C47FF]' : 'border-[#D1D5DB]'}`}>
                      {active && <div className="w-2 h-2 rounded-full bg-[#6C47FF]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <button onClick={() => goToStep('register')} className="mt-6 kc-btn-primary !px-6 !py-2.5">
              Continue as {ROLES.find((x) => x.id === role)?.title.split(' ')[0]}
            </button>

            <div className="mt-4 text-xs text-[#6B7280]">
              Already part of the loop?{' '}
              <button onClick={() => goToStep('login')} className="font-semibold text-[#6C47FF] hover:underline">
                Sign In
              </button>
            </div>
          </div>
        )}

        {/* 2. CREATE ACCOUNT (Image 8) */}
        {step === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
                {role.toUpperCase()} · STEP 1 OF 3
              </div>
              <h2 className="mt-1 text-2xl font-extrabold text-[#111827]">Create your {role} account</h2>
              <p className="mt-1 text-xs text-[#6B7280]">A few essentials, then you&apos;re ready to build your profile.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Full name</div>
                <input className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Asha Deshmukh" />
              </div>
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Mobile or email</div>
                <input type="email" className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="asha@example.com" />
              </div>
            </div>

            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Password</div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="w-full text-xs font-medium text-[#111827] focus:outline-none"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Use at least 6 characters"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="text-xs font-semibold text-[#6B7280] inline-flex items-center gap-1">
                  {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Preferred Language</div>
                <select className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none bg-transparent" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Kannada</option>
                  <option>Marathi</option>
                </select>
              </div>
              <ServiceAreaInput
                value={serviceArea}
                onChange={(val) => {
                  setServiceArea(val);
                  setRegLocMeta((prev) => ({ ...prev, lat: null, lng: null }));
                }}
                onSelectLocation={(loc) => setRegLocMeta(loc)}
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#6B7280] cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="rounded text-[#6C47FF]" />
              <span>I agree to the Terms and Privacy Notice and confirm my registration details.</span>
            </label>

            <div className="flex items-center gap-3">
              <button type="button" onClick={() => goToStep('role')} className="kc-btn-outline !text-xs">Back</button>
              <button type="submit" disabled={loading || sendingOtp} className="kc-btn-primary !text-xs">
                {loading || sendingOtp ? 'Sending code…' : 'Create account'}
              </button>
            </div>

            <div className="text-xs text-[#6B7280]">
              Already have an account?{' '}
              <button type="button" onClick={() => goToStep('login')} className="font-semibold text-[#6C47FF] hover:underline">
                Sign In
              </button>
            </div>
          </form>
        )}

        {/* 3. GMAIL OTP VERIFICATION */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
                {otpPurpose === 'login' ? 'SIGN IN · OTP VERIFICATION' : `${role.toUpperCase()} · STEP 2 OF 3`}
              </div>
              <h2 className="mt-1 text-2xl font-extrabold text-[#111827]">
                {otpPurpose === 'login' ? 'Verify your email to sign in' : 'Verify your Gmail'}
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Enter the 6-digit verification code sent to <strong>{email}</strong>.
              </p>
            </div>

            {otpInfo?.mode === 'gmail' && (
              <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
                <div className="text-xs font-bold text-[#047857]">OTP sent to your Gmail</div>
                <p className="text-[11px] text-[#065F46] mt-0.5">
                  Check <strong>{email}</strong> (Inbox or Spam folder) for your 6-digit verification code.
                </p>
              </div>
            )}

            {renderOtpGrid()}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => goToStep(otpPurpose === 'login' ? 'login' : 'register')}
                className="kc-btn-outline !text-xs"
              >
                {otpPurpose === 'login' ? 'Back to Sign In' : 'Change email'}
              </button>
              <button type="submit" disabled={loading || sendingOtp} className="kc-btn-primary !text-xs">
                {loading ? 'Verifying…' : otpPurpose === 'login' ? 'Verify & Sign In' : 'Verify code'}
              </button>
            </div>

            <div className="text-xs text-[#6B7280] flex items-center gap-3">
              <span>Resend available in 00:{String(resendTimer).padStart(2, '0')}</span>
              <button
                type="button"
                disabled={resendTimer > 0 || sendingOtp}
                onClick={resendActiveOtp}
                className="px-3 py-1.5 rounded-lg bg-[#EDE9FE] text-[#6C47FF] font-semibold disabled:opacity-50"
              >
                {sendingOtp ? 'Sending…' : 'Resend code'}
              </button>
            </div>
          </form>
        )}

        {/* 4. VERIFICATION COMPLETE (Image 2) */}
        {step === 'success' && (
          <div className="space-y-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">YOUR NEXT CHAPTER STARTS HERE</div>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#111827]">You&apos;re ready for the next step.</h2>
            </div>

            <div className="kc-card p-6 bg-[#F6F4FF] border-[#E5E2F3] space-y-3">
              <div className="w-9 h-9 rounded-full border border-[#6C47FF] flex items-center justify-center text-[#6C47FF]">
                <Check className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-[#059669]">• Email verified</div>
              <h3 className="text-xl font-extrabold text-[#111827]">Welcome, {name || 'Asha'}.</h3>
              <p className="text-xs text-[#6B7280]">
                Now choose your service area, materials and preferences. You can change these later in Settings.
              </p>
              <button
                onClick={() => goToStep(role === 'recycler' ? 'business' : 'setup')}
                className="kc-btn-primary !text-xs"
              >
                {role === 'recycler' ? 'Set up recycler profile' : role === 'household' ? 'Set up your profile' : 'Set up collector profile'}
              </button>
            </div>

            <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
              <div className="text-xs font-bold text-[#047857]">No approval badge yet</div>
              <p className="text-[11px] text-[#065F46] mt-0.5">
                Account verification is not recycler approval. Approval badges appear only on explicitly approved recycler profiles.
              </p>
            </div>
          </div>
        )}

        {/* 5A. WORKSPACE SETUP STEP 3 (Image 6) */}
        {step === 'setup' && (
          <div className="space-y-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">YOUR NEXT CHAPTER STARTS HERE</div>
              <h2 className="mt-1 text-2xl font-extrabold text-[#111827]">Make the workspace yours.</h2>
              <p className="mt-1 text-xs text-[#6B7280]">Collector setup · 3 of 3 · Editable later in Settings</p>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Preferred Language</div>
                <div className="text-xs font-bold text-[#111827] mt-0.5">{language}</div>
              </div>
              <ServiceAreaInput
                value={serviceArea}
                onChange={setServiceArea}
                boldInput
              />
            </div>

            <div className="kc-card p-4">
              <div className="text-xs font-bold text-[#111827] mb-2.5">Materials you collect</div>
              <div className="flex flex-wrap gap-2">
                {COLLECT_MATERIALS.map((m) => {
                  const on = selectedMats.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMaterial(m)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        on ? 'bg-[#F5F3FF] text-[#6C47FF] border border-[#DDD6FE]' : 'bg-gray-50 text-[#6B7280] border border-gray-200'
                      }`}
                    >
                      {on ? `✓ ${m}` : m}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="kc-card p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#111827]">Stay informed</div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[#4B5563]">Pickup and quote updates</span>
                <input type="checkbox" checked={notifQuote} onChange={(e) => setNotifQuote(e.target.checked)} className="accent-[#6C47FF]" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[#4B5563]">Price change notifications</span>
                <input type="checkbox" checked={notifPrice} onChange={(e) => setNotifPrice(e.target.checked)} className="accent-[#6C47FF]" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[#4B5563]">Rewards and tips</span>
                <input type="checkbox" checked={notifTips} onChange={(e) => setNotifTips(e.target.checked)} className="accent-[#6C47FF]" />
              </label>
            </div>

            <div className="rounded-2xl bg-[#F5F3FF] border border-[#E4DFFB] p-4">
              <div className="text-xs font-bold text-[#111827] mb-3">A quick visual tour</div>
              <div className="grid grid-cols-3 gap-3 text-center text-[11px] font-medium text-[#4B5563]">
                <div className="flex flex-col items-center gap-1"><ScanLine className="w-4 h-4 text-[#6C47FF]" />Identify</div>
                <div className="flex flex-col items-center gap-1"><Calculator className="w-4 h-4 text-[#6C47FF]" />Estimate</div>
                <div className="flex flex-col items-center gap-1"><Handshake className="w-4 h-4 text-[#6C47FF]" />Connect</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setStep('success')} className="kc-btn-outline !text-xs">Back</button>
              <button type="button" disabled={loading} onClick={handleFinishSetup} className="kc-btn-primary !text-xs">
                {loading ? 'Saving…' : 'Go to dashboard'}
              </button>
            </div>
          </div>
        )}

        {/* 5B. RECYCLER ONBOARDING (Image 7) */}
        {step === 'business' && (
          <form onSubmit={handleFinishBusiness} className="space-y-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">YOUR NEXT CHAPTER STARTS HERE</div>
              <h2 className="mt-1 text-2xl font-extrabold text-[#111827]">Tell us about your business.</h2>
              <p className="mt-1 text-xs text-[#6B7280]">Recycler onboarding · Business details and review documents</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Business name</div>
                <input className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" required value={bizName} onChange={(e) => setBizName(e.target.value)} placeholder="Pure Circular Materials" />
              </div>
              <ServiceAreaInput
                label="Business location / Service area"
                value={bizArea}
                onChange={(val) => {
                  setBizArea(val);
                  setBizLocMeta((prev) => ({ ...prev, lat: null, lng: null }));
                }}
                onSelectLocation={(loc) => setBizLocMeta(loc)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">SPCB / CPCB Authorization No.</div>
                <input className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" value={authLicense} onChange={(e) => setAuthLicense(e.target.value)} placeholder="e.g. SPCB/EW/2026/001" />
              </div>
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Authorized Capacity (MTA)</div>
                <input type="number" min="1" className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" value={capacityMta} onChange={(e) => setCapacityMta(e.target.value)} placeholder="500" />
              </div>
            </div>

            <div className="kc-card p-3">
              <div className="text-[10px] text-[#6B7280]">Materials accepted</div>
              <input className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" value={bizMaterials} onChange={(e) => setBizMaterials(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Business hours</div>
                <input className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" value={bizHours} onChange={(e) => setBizHours(e.target.value)} />
              </div>
              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Pickup availability</div>
                <input className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none" value={bizPickup} onChange={(e) => setBizPickup(e.target.value)} />
              </div>
            </div>

            <div className="kc-card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-[#6C47FF]" />
                <div>
                  <div className="text-xs font-bold text-[#111827]">business-document.pdf · Sample</div>
                  <div className="text-[10px] text-[#6B7280]">Protected document placeholder · 1.2 MB · PDF</div>
                </div>
              </div>
              <span className="kc-btn-outline !text-[11px] !py-1.5 !px-3">Replace</span>
            </div>

            <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
              <div className="text-xs font-bold text-[#047857]">Authorized Recycler Profile</div>
              <p className="text-[11px] text-[#065F46] mt-0.5">
                Your business will be listed as an Authorized Recycler on Find Recyclers so nearby collectors and households can discover and send pickup requests.
              </p>
            </div>

            <button type="submit" disabled={loading} className="kc-btn-primary !text-xs">
              {loading ? 'Saving…' : 'Activate Authorized Recycler Profile'}
            </button>
          </form>
        )}

        {/* 6. SIGN IN (Image 5) */}
        {step === 'login' && (
          <div className="space-y-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">YOUR NEXT CHAPTER STARTS HERE</div>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#111827]">{t('auth_welcome_back')}</h2>
              <p className="mt-1 text-xs text-[#6B7280]">Sign in to your role-specific workspace.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {['collector', 'household', 'recycler', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setLoginRoleTab(r)}
                  className={`px-3 py-1.5 rounded-lg font-semibold capitalize ${
                    loginRoleTab === r ? 'bg-[#F5F3FF] text-[#6C47FF] border border-[#DDD6FE]' : 'text-[#6B7280] hover:bg-gray-50'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div className="kc-card p-3 border-[#6C47FF]">
                <div className="text-[10px] text-[#6B7280]">
                  {loginRoleTab === 'admin' ? 'Admin ID Number' : 'Mobile or email'}
                </div>
                <input
                  type={loginRoleTab === 'admin' ? 'text' : 'email'}
                  className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={loginRoleTab === 'admin' ? 'Enter your private Admin ID' : 'you@gmail.com'}
                />
              </div>

              <div className="kc-card p-3">
                <div className="text-[10px] text-[#6B7280]">Password</div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="w-full text-xs font-medium text-[#111827] focus:outline-none"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="text-xs font-semibold text-[#6B7280]">
                    {showPass ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-[#6B7280]">
                  <input type="checkbox" className="rounded" />
                  <span>Remember this device</span>
                </label>
                <button type="button" onClick={() => goToStep('forgot')} className="text-[#6C47FF] font-semibold hover:underline">
                  Forgot password?
                </button>
              </div>

              <button type="submit" disabled={loading} className="kc-btn-primary !px-6 !py-2.5 !text-xs">
                {loading ? 'Sending OTP…' : 'Sign In'}
              </button>
            </form>

            <button type="button" onClick={() => goToStep('role')} className="kc-btn-outline !text-xs">
              New here? Create an account
            </button>
          </div>
        )}

        {/* 7. FORGOT PASSWORD RECOVERY */}
        {step === 'forgot' && (
          <div className="space-y-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
                ACCOUNT RECOVERY · OTP VERIFIED
              </div>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#111827]">
                Reset your password.
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                {resetChallengeToken
                  ? `Enter the 6-digit OTP sent to ${recoveryEmail.trim()} and choose your new password.`
                  : 'Enter your registered email address to receive a 6-digit password reset OTP.'}
              </p>
            </div>

            {!resetChallengeToken ? (
              <form onSubmit={handleForgotSendOtp} className="space-y-4">
                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Registered email</div>
                  <input
                    type="email"
                    required
                    className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="you@gmail.com"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => goToStep('login')} className="kc-btn-outline !text-xs">
                    Back to Sign In
                  </button>
                  <button type="submit" disabled={sendingOtp} className="kc-btn-primary !text-xs">
                    {sendingOtp ? 'Sending OTP…' : 'Send Reset OTP'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                {otpInfo?.mode === 'gmail' && (
                  <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
                    <div className="text-xs font-bold text-[#047857]">Reset OTP sent to your Gmail</div>
                    <p className="text-[11px] text-[#065F46] mt-0.5">
                      Check <strong>{recoveryEmail.trim()}</strong> (Inbox or Spam) for your 6-digit code.
                    </p>
                  </div>
                )}

                {renderOtpGrid()}

                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">New password</div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      className="w-full text-xs font-medium text-[#111827] focus:outline-none"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="Use at least 6 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="text-xs font-semibold text-[#6B7280]"
                    >
                      {showNewPass ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="kc-card p-3">
                  <div className="text-[10px] text-[#6B7280]">Confirm new password</div>
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    className="w-full text-xs font-medium text-[#111827] mt-0.5 focus:outline-none"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Re-enter your new password"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setResetChallengeToken('');
                    }}
                    className="kc-btn-outline !text-xs"
                  >
                    Change email
                  </button>
                  <button type="submit" disabled={loading || sendingOtp} className="kc-btn-primary !text-xs">
                    {loading ? 'Updating…' : 'Save New Password'}
                  </button>
                </div>

                <div className="text-xs text-[#6B7280] flex items-center gap-3">
                  <span>Resend available in 00:{String(resendTimer).padStart(2, '0')}</span>
                  <button
                    type="button"
                    disabled={resendTimer > 0 || sendingOtp}
                    onClick={handleResendResetOtp}
                    className="px-3 py-1.5 rounded-lg bg-[#EDE9FE] text-[#6C47FF] font-semibold disabled:opacity-50"
                  >
                    {sendingOtp ? 'Sending…' : 'Resend code'}
                  </button>
                </div>
              </form>
            )}

            <button type="button" onClick={() => goToStep('login')} className="text-xs font-semibold text-[#6C47FF] hover:underline">
              Return to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
