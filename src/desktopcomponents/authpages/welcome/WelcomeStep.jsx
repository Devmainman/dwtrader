import { useState, useEffect } from 'react';
import { COUNTRIES } from '../../../lib/countries';
import { useNavigate } from 'react-router-dom';
import { useUserAuth } from '../../../context/UserAuthContext';
import { completeProfile } from '../../../api/verification';
import { toast } from '../../../lib/toast';
import { API_BASE_URL } from '../../../api/config';
import StepShell, { StepError } from './StepShell';

export default function WelcomeStep({ onContinue, initialData = {} }) {
  const navigate = useNavigate();
  const { user, token, updateUserProfile, refreshToken } = useUserAuth();

  const [formData, setFormData] = useState({
    firstName: initialData.firstName || user?.firstName || '',
    lastName: initialData.lastName || user?.lastName || '',
    email: user?.email || initialData.email || '',
    phoneNumber: initialData.phoneNumber || user?.phoneNumber || user?.mobile || '',
    country: initialData.country || user?.country || '',
    gender: (initialData.gender || user?.gender || '').toLowerCase(),
    currency: initialData.currency || (user?.balance ? user?.currency : '') || '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const [currencies, setCurrencies] = useState([]);
  const [countries, setCountries] = useState([]);
  const [selectedDialCode, setSelectedDialCode] = useState(() => (COUNTRIES.find((c) => c.code === (initialData.country || user?.country))?.dialCode) || '+1');

  useEffect(() => {
    const fetchCurrencies = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
  
        const res = await fetch(`${API_BASE_URL}/users/currencies`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
  
        const json = await res.json();
        if (json?.data && Array.isArray(json.data)) {
          const sorted = json.data.sort((a, b) => a.code.localeCompare(b.code)); // or use a.title.localeCompare(b.title)
          setCurrencies(sorted);
        } else {
          setCurrencies([]);
        }        
      } catch (err) {
        console.error('Currency fetch error:', err);
        setCurrencies([]);
      }
    };
  
    fetchCurrencies();
  }, []);


  useEffect(() => {
    const isValid = (
      formData.firstName.trim() &&
      formData.lastName.trim() &&
      formData.email.trim() &&
      formData.phoneNumber.trim() &&
      formData.country &&
      formData.gender &&
      formData.currency
    );
    setIsFormValid(isValid);
  }, [formData]);

  // Countries ship with the app (no third-party request that can fail).
  useEffect(() => { setCountries(COUNTRIES); }, []);
  

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ 
      ...prev, 
      [name]: value 
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
  
    // Validate required fields
    const newErrors = {};
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required';
    if (!formData.country) newErrors.country = 'Country is required';
    if (!formData.gender) newErrors.gender = 'Gender is required';
    if (!formData.currency) newErrors.currency = 'Currency is required';
  
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
  
    // Prepare payload with correct field names
    const payload = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phoneNumber: formData.phoneNumber, // Map to backend's expected field name
      country: formData.country,
      gender: formData.gender.toLowerCase(),
      currency: formData.currency
    };
  
    // Debug: Log the payload before sending
    console.log('Submitting payload:', payload);
  
    setLoading(true);
  
    try {
      const response = await completeProfile(payload, token);
      
      if (response?.success) {
        updateUserProfile({
          ...formData,
          mobile: formData.phoneNumber // Update local state
        });
        toast.success('Profile completed successfully!');
        onContinue?.();
      } else {
        // Handle backend validation errors
        const backendErrors = response?.errors || {};
        setErrors(backendErrors);
        toast.error(response?.message || 'Profile update failed');
      }
    } catch (error) {
      console.error('Profile submission error:', error);
      // Enhanced error handling
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          'Failed to save profile. Please try again.';
      setErrors({ general: errorMessage });
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };
  

  const label = (text, node, err) => (
    <label className="block min-w-0">
      <span className="block text-[12px] font-medium text-neutral-400 mb-1.5">{text}</span>
      {node}
      {err && <span className="block text-red-400 text-[12px] mt-1.5">{err}</span>}
    </label>
  );

  return (
    <StepShell
      title="Your profile"
      subtitle="Tell us who you are. Use your name exactly as it appears on your ID."
      actions={
        <button type="submit" form="kyc-profile" disabled={loading || !isFormValid} className="kyc-btn">
          {loading ? 'Saving…' : 'Continue'}
        </button>
      }
    >
      <form id="kyc-profile" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {label('First name', <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} autoComplete="given-name" className={`kyc-field ${errors.firstName ? 'is-error' : ''}`} />, errors.firstName)}
        {label('Last name', <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} autoComplete="family-name" className={`kyc-field ${errors.lastName ? 'is-error' : ''}`} />, errors.lastName)}
        <div className="sm:col-span-2">
          {label('Email', <input type="email" name="email" value={formData.email} disabled className="kyc-field opacity-70" />, errors.email)}
        </div>
        {label('Country', (
          <select name="country" value={formData.country} autoComplete="country"
            onChange={(e) => { const selected = countries.find((c) => c.code === e.target.value); setSelectedDialCode(selected?.dialCode || '+1'); handleChange(e); }}
            className={`kyc-field ${errors.country ? 'is-error' : ''}`}>
            <option value="">Select country</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        ), errors.country)}
        {label('Phone number', (
          <div className={`kyc-field ${errors.phoneNumber || errors.mobile ? 'is-error' : ''}`}>
            <select value={selectedDialCode} onChange={(e) => setSelectedDialCode(e.target.value)} className="kyc-inner w-[72px] shrink-0" aria-label="Country code">
              {!countries.some((c) => c.dialCode === selectedDialCode) && <option value={selectedDialCode}>{selectedDialCode}</option>}
              {countries.map((c) => <option key={c.code} value={c.dialCode}>{c.dialCode}</option>)}
            </select>
            <input type="tel" name="phoneNumber" inputMode="tel" autoComplete="tel-national"
              value={formData.phoneNumber.replace(selectedDialCode, '')}
              onChange={(e) => { const fullNumber = selectedDialCode + e.target.value.replace(/\D/g, ''); setFormData((prev) => ({ ...prev, phoneNumber: fullNumber })); }}
              placeholder="Phone number" className="kyc-inner flex-1 min-w-0" />
          </div>
        ), errors.phoneNumber || errors.mobile)}
        {label('Gender', (
          <select name="gender" value={formData.gender} onChange={handleChange} className={`kyc-field ${errors.gender ? 'is-error' : ''}`}>
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        ), errors.gender)}
        {label('Account currency', (
          <select name="currency" value={formData.currency} onChange={handleChange} className={`kyc-field ${errors.currency ? 'is-error' : ''}`}>
            <option value="">Select currency</option>
            {currencies.map((cur) => <option key={cur.code} value={cur.code}>{cur.code} – {cur.title}</option>)}
          </select>
        ), errors.currency)}
      </form>
      <StepError>{errors.general}</StepError>
    </StepShell>
  );
}
