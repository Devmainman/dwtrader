import { useState } from 'react';
import { IdCard, BookOpen, Car } from 'lucide-react';
import { uploadIdDocument } from '../../../api/verification';
import UploadImageButton from './UploadImageButton';
import StepShell, { StepError } from './StepShell';

// ID Verification: pick a document type. ID card and driver's license need the front and
// back; a passport needs only the photo page.
const TYPES = [
  { value: 'national_id', label: 'ID card', icon: IdCard, sides: 2 },
  { value: 'driver_license', label: 'Driver’s license', icon: Car, sides: 2 },
  { value: 'passport', label: 'Passport', icon: BookOpen, sides: 1 }
];

export default function IDVerificationStep3({ onBack, onContinue }) {
  const [type, setType] = useState('national_id');
  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const cfg = TYPES.find((t) => t.value === type);
  const twoSided = cfg.sides === 2;
  const ready = front && (!twoSided || back);

  const pick = (v) => { if (v === type) return; setType(v); setFront(null); setBack(null); setError(''); };

  const submit = async () => {
    if (!front) return setError(twoSided ? 'Please upload the front of your document' : 'Please upload your passport photo page');
    if (twoSided && !back) return setError('Please upload the back of your document');
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('documentType', type);
      fd.append('frontImage', front);
      if (twoSided && back) fd.append('backImage', back);
      const res = await uploadIdDocument(fd);
      if (res?.success) onContinue(res.data?.document);
      else setError(res?.message || 'Upload failed. Please try again.');
    } catch (e) {
      setError(e?.message || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <StepShell
      title="ID verification"
      subtitle="Choose the document you want to use."
      tips={['Use a valid, government-issued document.', 'Your full name, date of birth, photo and ID number must be clearly visible.', 'Make sure the whole document is in the picture, with no glare.', 'Your documents are kept private and used only to verify your identity.']}
      actions={<>
        {onBack && <button type="button" onClick={onBack} disabled={loading} className="kyc-btn kyc-btn-ghost">Back</button>}
        <button type="button" onClick={submit} disabled={!ready || loading} className="kyc-btn">{loading ? 'Uploading…' : 'Continue'}</button>
      </>}
    >
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Document type">
        {TYPES.map(({ value, label, icon: Icon }) => {
          const on = value === type;
          return (
            <button key={value} type="button" role="radio" aria-checked={on} data-no-busy onClick={() => pick(value)}
              className={`min-w-0 flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-3 text-[12px] font-medium leading-tight text-center transition ${on ? 'border-blue-500 bg-blue-600/12 text-blue-400' : 'border-white/10 bg-white/[.02] text-neutral-400 hover:border-white/20'}`}>
              <Icon className="w-5 h-5 shrink-0" /><span className="break-words">{label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-[12px] text-neutral-500">{twoSided ? `Upload both sides of your ${type === 'national_id' ? 'ID card' : 'driver’s license'}.` : 'Upload the photo page of your passport.'}</p>
      <div className={`grid gap-4 ${twoSided ? 'sm:grid-cols-2' : ''}`}>
        <UploadImageButton key={`${type}-front`} label={twoSided ? 'Front side' : 'Photo page'} onChange={setFront} preview={front} onRemove={() => setFront(null)} />
        {twoSided && <UploadImageButton key={`${type}-back`} label="Back side" onChange={setBack} preview={back} onRemove={() => setBack(null)} />}
      </div>
      <StepError>{error}</StepError>
    </StepShell>
  );
}
