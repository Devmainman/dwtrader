// Proof of address: a utility bill, bank statement or government letter.
import { useState } from 'react';
import { uploadAddressProof } from '../../../api/verification';
import UploadImageButton from './UploadImageButton';
import StepShell, { StepError } from './StepShell';

const TYPES = [
  ['utility_bill', 'Utility bill'],
  ['bank_statement', 'Bank statement'],
  ['government_letter', 'Government letter']
];

export default function IDVerificationStep1({ onBack, onContinue }) {
  const [document, setDocument] = useState(null);
  const [documentType, setDocumentType] = useState('utility_bill');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!document) {
      setError('Please upload a document');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('document', document);
      formData.append('documentType', documentType);
      const response = await uploadAddressProof(formData);
      if (response.success) {
        onContinue({ documentType, documentUrl: response.data.documentUrl });
      } else {
        setError(response.message || 'Upload failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <StepShell
      title="Proof of address"
      subtitle="Upload a recent document that shows your name and the address you entered."
      tips={['It must be dated within the last 3 months.', 'Your full name and address must be clearly readable.', 'Photos of a screen or cropped documents can’t be accepted.']}
      actions={<>
        {onBack && <button type="button" onClick={onBack} disabled={loading} className="kyc-btn kyc-btn-ghost">Back</button>}
        <button type="button" onClick={handleSubmit} disabled={!document || loading} className="kyc-btn">{loading ? 'Uploading…' : 'Submit'}</button>
      </>}
    >
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Document type">
        {TYPES.map(([value, label]) => {
          const on = value === documentType;
          return (
            <button key={value} type="button" role="radio" aria-checked={on} data-no-busy onClick={() => setDocumentType(value)}
              className={`min-w-0 rounded-2xl border px-2 py-3 text-[12px] font-medium leading-tight transition ${on ? 'border-blue-500 bg-blue-600/12 text-blue-400' : 'border-white/10 bg-white/[.02] text-neutral-400 hover:border-white/20'}`}>
              {label}
            </button>
          );
        })}
      </div>
      <UploadImageButton key={documentType} label="Document" onChange={setDocument} preview={document} onRemove={() => setDocument(null)} />
      <StepError>{error}</StepError>
    </StepShell>
  );
}
