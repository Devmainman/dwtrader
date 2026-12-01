// Shown when an admin assigns the user a package that still needs paying. Payment happens on
// the same /payment page the Upgrade screen uses.
import { useNavigate } from 'react-router-dom';
import { Crown, Check } from 'lucide-react';
import { useUserAuth } from '../context/UserAuthContext';
import { STATIC_BASE_URL } from '../api/config';
import { Modal, Button, formatMoney } from './products/ui';

const PackageUpgradeModal = ({ show, onClose }) => {
  const { user } = useUserAuth();
  const navigate = useNavigate();
  const pending = user?.pendingPackage;
  if (!show || !pending) return null;

  const icon = pending.icon ? (/^https?:/.test(pending.icon) ? pending.icon : `${STATIC_BASE_URL}${pending.icon}`) : null;
  const pay = () => {
    onClose();
    navigate(`/payment?amount=${encodeURIComponent(pending.amount)}&packageId=${encodeURIComponent(pending._id)}`);
  };

  return (
    <Modal open title="Account upgrade" onClose={onClose}
      footer={<div className="flex gap-2 w-full">
        <Button variant="secondary" className="flex-1 h-11" onClick={onClose}>Later</Button>
        <Button className="flex-1 h-11" onClick={pay}>Pay now</Button>
      </div>}>
      <div className="text-center">
        <span className="w-16 h-16 mx-auto rounded-2xl bg-white/[.05] border border-white/[.08] flex items-center justify-center overflow-hidden">
          {icon ? <img src={icon} alt="" className="w-11 h-11 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <Crown className="w-7 h-7 text-blue-400" />}
        </span>
        <p className="mt-3 text-[13px] text-neutral-400">Your account has been moved to</p>
        <h3 className="text-[19px] font-semibold tracking-[-0.02em]">{pending.name}</h3>
        <p className="mt-2 text-[28px] font-light tracking-[-0.03em] tabular-nums">{formatMoney(pending.amount, pending.currency || user?.currency)}</p>
        <p className="mt-1 text-[12px] text-neutral-500">Complete the payment to activate it.</p>
      </div>
      {pending.benefits?.length > 0 && (
        <ul className="mt-5 space-y-2">
          {pending.benefits.map((b, i) => (
            <li key={i} className="flex gap-2 text-[13px] text-neutral-300"><Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />{b}</li>
          ))}
        </ul>
      )}
    </Modal>
  );
};

export default PackageUpgradeModal;
