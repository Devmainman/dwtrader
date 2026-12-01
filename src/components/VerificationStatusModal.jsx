// Asks the user to confirm their email and/or phone when the admin requested it.
import { MailCheck, Smartphone } from 'lucide-react';
import { Modal, Button } from './products/ui';

const VerificationStatusModal = ({ show, onClose, emailRequested, phoneRequested }) => {
  if (!show) return null;
  return (
    <Modal open title="Action required" onClose={onClose} footer={<Button className="w-full h-11" onClick={onClose}>Got it</Button>}>
      <div className="space-y-3">
        {emailRequested && (
          <div className="flex gap-3 rounded-2xl bg-white/[.03] border border-white/[.06] p-3.5">
            <MailCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <p className="text-[13px] text-neutral-300"><span className="font-semibold text-zinc-100">Verify your email address.</span> Check your inbox for the link, or contact support if it hasn’t arrived.</p>
          </div>
        )}
        {phoneRequested && (
          <div className="flex gap-3 rounded-2xl bg-white/[.03] border border-white/[.06] p-3.5">
            <Smartphone className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <p className="text-[13px] text-neutral-300"><span className="font-semibold text-zinc-100">Verify your phone number.</span> You’ll receive a code, or be asked to confirm it shortly.</p>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default VerificationStatusModal;
