import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, Mail } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function AuthStatesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4FF]">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C47FF]">
              AUTHENTICATION STATE SPECIMENS
            </div>
            <h1 className="mt-2 text-3xl font-extrabold text-[#111827] tracking-tight">
              Clear recovery, without leaking account information.
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Invalid form */}
            <div className="kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Invalid form</div>
              <div className="rounded-xl border border-[#C2410C] p-3 text-xs">
                <div className="text-[10px] text-[#6B7280]">Mobile or email</div>
                <div className="font-medium text-[#111827]">asha@</div>
                <div className="text-[10px] text-[#C2410C] mt-0.5">Enter a valid email address or mobile number.</div>
              </div>
              <div className="rounded-xl border border-[#C2410C] p-3 text-xs">
                <div className="text-[10px] text-[#6B7280]">Password</div>
                <div className="font-medium text-[#111827]">•••• Show</div>
                <div className="text-[10px] text-[#C2410C] mt-0.5">Use at least 12 characters.</div>
              </div>
              <div className="rounded-xl bg-[#FEF2F2] p-3 text-[11px] text-[#991B1B]">
                <div className="font-bold">Check 2 fields</div>
                <div>Focus the first invalid field and preserve entered values.</div>
              </div>
              <button className="kc-btn-primary !text-xs !py-2">Review details</button>
            </div>

            {/* 2. Submitting */}
            <div className="kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Submitting</div>
              <div className="rounded-xl border border-[#E5E7EB] p-3 text-xs">
                <div className="text-[10px] text-[#6B7280]">Mobile or email</div>
                <div className="font-medium text-[#111827]">asha@example.test</div>
              </div>
              <button disabled className="px-4 py-2 rounded-lg bg-[#DDD6FE] text-[#6B7280] text-xs font-semibold">
                Signing in…
              </button>
              <p className="text-[11px] text-[#6B7280]">
                Prevent duplicate submission. Keep fields readable while waiting.
              </p>
            </div>

            {/* 3. Code expired */}
            <div className="kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Code expired</div>
              <div className="text-[11px] font-bold text-[#B91C1C]">• Expired OTP</div>
              <div className="text-lg font-extrabold text-[#111827]">That code has expired.</div>
              <p className="text-[11px] text-[#6B7280]">Request a fresh code. Never reuse a previous code.</p>
              <Link to="/auth" className="kc-btn-primary !text-xs !py-2">Resend code · Demo</Link>
            </div>

            {/* 4. Resend timer */}
            <div className="kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Resend timer</div>
              <div className="text-xs font-bold text-[#6C47FF]">• Wait · 00:28</div>
              <button disabled className="px-4 py-2 rounded-lg bg-[#E5E7EB] text-[#6B7280] text-xs font-semibold">
                Resend code
              </button>
              <p className="text-[11px] text-[#6B7280]">Announce availability once, not every timer tick.</p>
            </div>

            {/* 5. Too many attempts */}
            <div className="kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Too many attempts</div>
              <div className="text-xs font-bold text-[#111827]">• Rate limited</div>
              <p className="text-[11px] text-[#6B7280]">
                Try again in 15 minutes. This duration is a demonstration; a real server controls the limit.
              </p>
              <div className="flex flex-col items-start gap-2">
                <button disabled className="px-4 py-2 rounded-lg bg-[#E5E7EB] text-[#6B7280] text-xs font-semibold">Try again later</button>
                <Link to="/safety" className="kc-btn-outline !text-xs !py-1.5">Get help</Link>
              </div>
            </div>

            {/* 6. Unable to sign in */}
            <div className="kc-card p-6 space-y-3">
              <div className="text-sm font-bold text-[#111827]">Unable to sign in</div>
              <div className="rounded-xl bg-[#FEF2F2] p-3 text-[11px] text-[#991B1B]">
                <div className="font-bold">Details not accepted</div>
                <div>Check your credentials or use password recovery. Do not reveal which field was incorrect.</div>
              </div>
              <Link to="/auth?mode=login" className="kc-btn-outline !text-xs !py-2">Recover account</Link>
            </div>

            {/* 7. Session expired */}
            <div className="kc-card p-6 space-y-3">
              <Lock className="w-4 h-4 text-[#6C47FF]" />
              <div className="text-sm font-bold text-[#111827]">Session expired</div>
              <p className="text-[11px] text-[#6B7280]">
                Your session has ended. Save only safe draft data, then sign in again before submitting.
              </p>
              <Link to="/auth?mode=login" className="kc-btn-outline !text-xs !py-2">Sign In</Link>
            </div>

            {/* 8. Recovery request received */}
            <div className="kc-card p-6 space-y-3">
              <Mail className="w-4 h-4 text-[#6C47FF]" />
              <div className="text-sm font-bold text-[#111827]">Recovery request received</div>
              <p className="text-[11px] text-[#6B7280]">
                If the account exists, instructions would be sent. No messages are sent in this demo.
              </p>
              <Link to="/auth?mode=login" className="kc-btn-outline !text-xs !py-2">Back to Sign In</Link>
            </div>

            {/* 9. Verification complete */}
            <div className="kc-card p-6 space-y-3">
              <CheckCircle2 className="w-4 h-4 text-[#6C47FF]" />
              <div className="text-sm font-bold text-[#111827]">Verification complete · Demo</div>
              <p className="text-[11px] text-[#6B7280]">
                Contact verification does not approve a recycler business. Continue to profile setup.
              </p>
              <Link to="/auth" className="kc-btn-outline !text-xs !py-2">Continue setup</Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
