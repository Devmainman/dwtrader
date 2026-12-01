import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useUserAuth } from '../../../context/UserAuthContext';

export default function VerificationCompleteStep({ to = '/dashboard' }) {
  const navigate = useNavigate();
  const { updateUserProfile } = useUserAuth();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    // Mark user as verified
    updateUserProfile({ isVerified: true });

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate(to);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [navigate, updateUserProfile, to]);

  return (
    <div className="w-full max-w-[640px] mx-auto rounded-[24px] bg-[var(--card)] border border-white/[.07] px-6 py-10 text-center">
      <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-5">
        <Check size={30} strokeWidth={2.5} />
      </div>
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-zinc-100">Documents submitted</h2>
      <p className="text-[13px] text-neutral-400 mt-1.5">We’ll review them and update your verification status. You can follow it in Settings.</p>
      <button type="button" onClick={() => navigate(to)} className="kyc-btn mt-6 w-full sm:w-auto sm:px-10">Continue</button>
      <p className="text-[11px] text-neutral-500 mt-3">Continuing automatically in {countdown}s</p>
    </div>
  );
}
