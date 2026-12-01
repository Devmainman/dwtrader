import { useState } from 'react';
import StepShell, { StepError } from './StepShell';
import { saveAddress } from '../../../api/verification';
import { COUNTRIES } from '../../../lib/countries';

export default function AddressVerificationStep({ onBack, onContinue }) {
  const [formData, setFormData] = useState({
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async () => {
    const newErrors = {};
    if (!formData.street) newErrors.street = 'Street address is required';
    if (!formData.city) newErrors.city = 'City is required';
    if (!formData.country) newErrors.country = 'Country is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await saveAddress(formData);
      if (response.success) {
        onContinue(formData);
      } else {
        setErrors(response.errors || { general: response.message || 'Failed to save address' });
      }
    } catch (error) {
      setErrors({
        general: error.response?.data?.message ||
          error.message ||
          'Address verification failed'
      });
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, placeholder, auto) => (
    <label className="block min-w-0">
      <span className="block text-[12px] font-medium text-neutral-400 mb-1.5">{label}</span>
      <input type="text" name={name} value={formData[name]} onChange={handleChange} placeholder={placeholder} autoComplete={auto}
        className={`kyc-field ${errors[name] ? 'is-error' : ''}`} />
      {errors[name] && <span className="block text-red-400 text-[12px] mt-1.5">{errors[name]}</span>}
    </label>
  );

  return (
    <StepShell
      title="Your address"
      subtitle="Enter the address where you live. Next, you’ll upload a document that shows it."
      tips={['Use the address shown on your bill or bank statement.', 'P.O. boxes are not accepted.', 'Your details are kept private and used only for verification.']}
      actions={<>
        {onBack && <button type="button" onClick={onBack} disabled={loading} className="kyc-btn kyc-btn-ghost">Back</button>}
        <button type="button" onClick={handleSubmit} disabled={loading} className="kyc-btn">{loading ? 'Saving…' : 'Continue'}</button>
      </>}
    >
      {field('street', 'Street address', 'House number and street', 'street-address')}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field('city', 'City', 'City', 'address-level2')}
        {field('state', 'State / Province', 'Optional', 'address-level1')}
        {field('postalCode', 'Postal / ZIP code', 'Optional', 'postal-code')}
        <label className="block min-w-0">
          <span className="block text-[12px] font-medium text-neutral-400 mb-1.5">Country</span>
          <select name="country" value={formData.country} onChange={handleChange} className={`kyc-field ${errors.country ? 'is-error' : ''}`}>
            <option value="">Select country</option>
            {COUNTRIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
          </select>
          {errors.country && <span className="block text-red-400 text-[12px] mt-1.5">{errors.country}</span>}
        </label>
      </div>
      <StepError>{errors.general}</StepError>
    </StepShell>
  );
}
