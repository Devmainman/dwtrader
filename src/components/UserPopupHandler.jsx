import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useUserAuth } from '../context/UserAuthContext';
import axios from 'axios';
import { API_BASE_URL } from '../api/config';
import { toast } from '../lib/toast';
import { X } from 'lucide-react';

export default function UserPopupHandler({ onActiveChange }) {
  const { token, fetchWithAuth } = useUserAuth();
  const [assignments, setAssignments] = useState([]);
  const [currentAssignment, setCurrentAssignment] = useState(null);
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [paymentProof, setPaymentProof] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [copiedFields, setCopiedFields] = useState({});
  
  // Track completed assignments to prevent duplicates
  const [completedAssignments, setCompletedAssignments] = useState(new Set());
  // Popups the user closed (non-blocking only): hidden until the next visit.
  const skipped = useRef(new Set());

  // Assignment mapping function
  const mapAssignments = useCallback((popups) => {
    return popups.map(popup => ({
      _id: popup._id,
      type: `popup_${popup.type}`,
      status: popup.status,
      itemId: {
        _id: popup.itemId,
        title: popup.title,
        description: popup.description,
        ...(popup.type === 'invoice' && { amount: popup.amount, currency: popup.currency }),
        ...(popup.type === 'form' && { fields: popup.fields }),
        ...(popup.type === 'message' && { filePath: popup.filePath, acknowledged: popup.acknowledged }),
      },
      title: popup.title,
      blockProgress: popup.blockProgress,
    }));
  }, []);

  // Centralized assignment loader
  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      if (!token) return;
      
      const popupResponse = await fetchWithAuth('/users/popups/active');
      if (popupResponse.data.success) {
        if (popupResponse.data.popups?.length > 0) {
          // Filter out completed assignments
          const activeAssignments = popupResponse.data.popups
            .filter(popup => !completedAssignments.has(popup._id) && !(skipped.current.has(popup._id) && !popup.blockProgress));
          
          const mappedAssignments = mapAssignments(activeAssignments);
          setAssignments(mappedAssignments);
          setCurrentAssignment(mappedAssignments[0] || null);
          
          if (mappedAssignments[0]?.type === 'popup_form') {
            initializeFormData(mappedAssignments[0].itemId);
          }
        } else {
          setAssignments([]);
          setCurrentAssignment(null);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
      toast.error(err.response?.data?.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [token, fetchWithAuth, mapAssignments, completedAssignments]);

  // Initial fetch and when completedAssignments changes
  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  // Fetch payment methods when invoice assignment appears
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const response = await fetchWithAuth('/payments/methods');
        if (response.data.success) {
          const methods = Array.isArray(response.data.data) 
            ? response.data.data 
            : [];
          setPaymentMethods(methods);
        } else {
          console.warn('Payment methods response not successful:', response.data);
          setPaymentMethods([]);
        }
      } catch (err) {
        console.error('Failed to load payment methods:', err);
        toast.error('Failed to load payment methods');
        setPaymentMethods([]);
      }
    };

    if (currentAssignment?.type === 'popup_invoice') {
      fetchPaymentMethods();
    }
  }, [currentAssignment, fetchWithAuth]);

  // Reset payment selection when assignment changes
  useEffect(() => {
    if (currentAssignment?.type !== 'popup_invoice') {
      setSelectedPaymentMethod('');
      setPaymentProof(null);
      setCopiedFields({});
    }
  }, [currentAssignment]);

  // Initialize form data
  const initializeFormData = (form) => {
    const initialData = {};
    form?.fields?.forEach(field => {
      initialData[field.name] = field.defaultValue || '';
    });
    setFormData(initialData);
    setFormErrors({});
  };

  // Copy to clipboard function
  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedFields(prev => ({ ...prev, [fieldName]: true }));
    setTimeout(() => setCopiedFields(prev => ({ ...prev, [fieldName]: false }), 2000));
  };

  // Handle form field changes
  const handleFormChange = (fieldName, value) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }));
    setFormErrors(prev => ({ ...prev, [fieldName]: undefined }));
  };

  // Validate form
  const validateForm = (form) => {
    const errors = {};
    let isValid = true;

    form.fields.forEach(field => {
      const value = formData[field.name];
      
      // Check required fields
      if (field.required) {
        if (field.type === 'file') {
          if (!value || !(value instanceof File)) {
            errors[field.name] = 'File is required';
            isValid = false;
          } else if (value.size === 0) {
            errors[field.name] = 'File cannot be empty';
            isValid = false;
          }
        } else if (!value || value.toString().trim() === '') {
          errors[field.name] = 'This field is required';
            isValid = false;
        }
      }

      // Validate field types
      if (value && value.toString().trim() !== '') {
        if (field.type === 'email' && !/^\S+@\S+\.\S+$/.test(value)) {
          errors[field.name] = 'Invalid email';
          isValid = false;
        } else if (field.type === 'number' && isNaN(value)) {
          errors[field.name] = 'Must be a number';
          isValid = false;
        } else if (field.validation?.pattern && !new RegExp(field.validation.pattern).test(value)) {
          errors[field.name] = 'Invalid format';
          isValid = false;
        }
      }
    });

    setFormErrors(errors);
    return isValid;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !currentAssignment) return;
  
    setSubmitting(true);
    setError(null);
  
    try {
      // Create a simple object instead of FormData
      const payload = {
        assignmentId: currentAssignment._id,
        ...formData
      };
  
      // Create actual FormData only if we have files
      let formDataToSend;
      const hasFiles = Object.values(formData).some(value => value instanceof File);
      
      if (hasFiles) {
        formDataToSend = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (value instanceof File) {
            formDataToSend.append(key, value);
          } else {
            formDataToSend.append(key, value.toString());
          }
        });
      }
  
      const response = await axios.post(
        `${API_BASE_URL}/users/popup-forms/${currentAssignment.itemId._id}/submit`,
        hasFiles ? formDataToSend : payload,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': hasFiles ? 'multipart/form-data' : 'application/json'
          },
          timeout: 30000,
        }
      );
  
      if (response.data.success) {
        toast.success('Submitted successfully');
        // Immediately update UI state
      setAssignments(prev => {
        const updated = prev.filter(a => a._id !== currentAssignment._id);
        // Set next assignment if available
        setCurrentAssignment(updated[0] || null); 
        return updated;
      });
      
      // Mark as completed to prevent reload
      setCompletedAssignments(prev => new Set(prev).add(currentAssignment._id));
    }
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle invoice payment
  const handleInvoicePayment = async (e) => {
    e.preventDefault();
    if (submitting || !currentAssignment || !selectedPaymentMethod || !paymentProof) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (!allowedTypes.includes(paymentProof.type)) {
      setError('Payment proof must be a JPEG, PNG, or PDF');
      toast.error('Invalid file type');
      return;
    }
    if (paymentProof.size > maxSize) {
      setError('Payment proof must be under 5MB');
      toast.error('File too large');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const invoice = currentAssignment.itemId;
      const formData = new FormData();
      formData.append('paymentMethodId', selectedPaymentMethod);
      formData.append('assignmentId', currentAssignment._id);
      formData.append('paymentProof', paymentProof);

      const response = await axios.post(
        `${API_BASE_URL}/users/popup-invoices/${invoice._id}/pay`,
        formData,
        { 
          headers: { 
            Authorization: `Bearer ${token}`, 
            'Content-Type': 'multipart/form-data' 
          },
          timeout: 30000
        }
      );

      if (response.data.success) {
        toast.success('Payment submitted successfully');
        // Mark assignment as completed
        setCompletedAssignments(prev => new Set(prev).add(currentAssignment._id));
      }
    } catch (err) {
      // Handle duplicate submission on backend
      if (err.response?.status === 400 && err.response.data.message.includes('already')) {
        toast.warning('This invoice was already processed');
        setCompletedAssignments(prev => new Set(prev).add(currentAssignment._id));
      } else {
        setError(err.response?.data?.message || 'Payment submission failed');
        toast.error('Payment submission failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Handle message acknowledgment
  const handleMessageAck = async () => {
    if (submitting || !currentAssignment) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/users/popup-messages/${currentAssignment._id}/acknowledge`,
        {},
        { 
          headers: { Authorization: `Bearer ${token}` },
          timeout: 30000
        }
      );
      
      if (response.data.success) {
        toast.success('Message acknowledged');
        // Mark assignment as completed
        setCompletedAssignments(prev => new Set(prev).add(currentAssignment._id));
        
        // FIX: Immediately update UI to prevent duplicate popups
        setAssignments(prev => prev.filter(a => a._id !== currentAssignment._id));
        setCurrentAssignment(prev => {
          const nextAssignments = assignments.filter(a => a._id !== currentAssignment._id);
          return nextAssignments[0] || null;
        });
      }
    } catch (err) {
      // Handle duplicate acknowledgment
      if (err.response?.status === 400 && err.response.data.message.includes('already acknowledged')) {
        toast.warning('Message already acknowledged');
        setCompletedAssignments(prev => new Set(prev).add(currentAssignment._id));
        
        // FIX: Immediately update UI to prevent duplicate popups
        setAssignments(prev => prev.filter(a => a._id !== currentAssignment._id));
        setCurrentAssignment(prev => {
          const nextAssignments = assignments.filter(a => a._id !== currentAssignment._id);
          return nextAssignments[0] || null;
        });
      } else {
        setError(err.response?.data?.message || 'Failed to acknowledge message');
        toast.error('Message acknowledgment failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Tell the app when a popup is on screen, so other dialogs wait their turn instead of stacking.
  const showing = !loading && assignments.length > 0 && !!currentAssignment;
  useEffect(() => { onActiveChange?.(showing); }, [showing, onActiveChange]);

  // ---------- rendering (same look as the rest of the app) ----------
  const fieldCls = 'w-full min-h-[46px] rounded-2xl bg-white/[.04] border border-white/10 px-3.5 text-[14px] text-zinc-100 placeholder:text-neutral-500 outline-none focus:border-blue-500/60 focus:ring-4 focus:ring-blue-500/10 transition';
  const Label = ({ field }) => (
    <span className="block text-[12px] font-medium text-neutral-400 mb-1.5">{field.label}{field.required && <span className="text-red-400"> *</span>}</span>
  );
  const Err = ({ name }) => (formErrors[name] ? <span className="block text-[12px] text-red-400 mt-1.5">{formErrors[name]}</span> : null);
  const primaryBtn = 'w-full h-12 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-[14px] font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2';

  const renderFormField = (field) => {
    const fieldName = field.name;
    switch (field.type.toLowerCase()) {
      case 'textarea':
        return (
          <label key={fieldName} className="block">
            <Label field={field} />
            <textarea value={formData[fieldName] || ''} onChange={(e) => handleFormChange(fieldName, e.target.value)} className={`${fieldCls} py-3 min-h-[110px]`}
              placeholder={field.placeholder} required={field.required} readOnly={field.readonly} rows={4} />
            <Err name={fieldName} />
          </label>
        );
      case 'select':
        return (
          <label key={fieldName} className="block">
            <Label field={field} />
            <select value={formData[fieldName] || ''} onChange={(e) => handleFormChange(fieldName, e.target.value)} className={fieldCls} required={field.required} disabled={field.readonly}>
              <option value="">{field.placeholder || 'Select an option'}</option>
              {field.options?.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
            <Err name={fieldName} />
          </label>
        );
      case 'checkbox':
        return (
          <div key={fieldName}>
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={formData[fieldName] || false} onChange={(e) => handleFormChange(fieldName, e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-blue-600" required={field.required} disabled={field.readonly} />
              <span className="text-[13px] text-zinc-100">{field.label}{field.required && <span className="text-red-400"> *</span>}</span>
            </label>
            <Err name={fieldName} />
          </div>
        );
      case 'radio':
        return (
          <fieldset key={fieldName}>
            <Label field={field} />
            <div className="space-y-2">
              {field.options?.map((opt) => (
                <label key={opt.value} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.02] px-3.5 py-3 cursor-pointer">
                  <input type="radio" name={fieldName} value={opt.value} checked={formData[fieldName] === opt.value}
                    onChange={(e) => handleFormChange(fieldName, e.target.value)} className="w-4 h-4 accent-blue-600" required={field.required} disabled={field.readonly} />
                  <span className="text-[13px] text-zinc-100">{opt.label}</span>
                </label>
              ))}
            </div>
            <Err name={fieldName} />
          </fieldset>
        );
      case 'file':
        return (
          <label key={fieldName} className="block">
            <Label field={field} />
            <input type="file" onChange={(e) => handleFormChange(fieldName, e.target.files[0])} required={field.required} disabled={field.readonly}
              className="block w-full text-[13px] text-neutral-400 file:mr-3 file:h-10 file:px-4 file:rounded-full file:border-0 file:bg-white/[.08] file:text-zinc-100 file:text-[12px] file:font-semibold" />
            <Err name={fieldName} />
          </label>
        );
      default:
        return (
          <label key={fieldName} className="block">
            <Label field={field} />
            <input type={field.type} value={formData[fieldName] || ''} onChange={(e) => handleFormChange(fieldName, e.target.value)} className={fieldCls}
              placeholder={field.placeholder} required={field.required} readOnly={field.readonly} />
            <Err name={fieldName} />
          </label>
        );
    }
  };

  // Nothing is shown while tasks load: the app stays usable instead of a full-screen overlay.
  if (loading || !assignments.length || !currentAssignment) return null;

  const isBlocking = currentAssignment?.blockProgress;
  // Non-blocking popups can be put aside for now; they come back on the next visit.
  const skip = () => {
    skipped.current.add(currentAssignment._id);
    const rest = assignments.filter((a) => a._id !== currentAssignment._id);
    setAssignments(rest);
    setCurrentAssignment(rest[0] || null);
    if (rest[0]?.type === 'popup_form') initializeFormData(rest[0].itemId);
    setError(null);
  };

  const renderPaymentMethods = () => {
    const selectedMethod = paymentMethods.find((method) => method.methodId === selectedPaymentMethod);
    return (
      <div>
        <p className="text-[12px] font-medium text-neutral-400 mb-1.5">Payment method</p>
        {!paymentMethods.length ? (
          <p className="rounded-2xl border border-white/10 px-3.5 py-3 text-[12px] text-neutral-400">No payment methods are available right now. Contact support.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {paymentMethods.map((method) => {
              const on = selectedPaymentMethod === method.methodId;
              return (
                <button key={method._id} type="button" onClick={() => setSelectedPaymentMethod(method.methodId)}
                  className={`min-w-0 flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-[12px] font-medium transition ${on ? 'border-blue-500 bg-blue-600/12 text-blue-400' : 'border-white/10 bg-white/[.02] text-zinc-100 hover:border-white/20'}`}>
                  {method.icon && (method.icon.startsWith('/') || method.icon.startsWith('http'))
                    ? <img src={method.icon} alt="" className="w-6 h-6 object-contain shrink-0" />
                    : method.icon ? <span className="text-[10px] shrink-0">{method.icon}</span> : null}
                  <span className="truncate">{method.title}</span>
                </button>
              );
            })}
          </div>
        )}
        {selectedMethod && (
          <div className="mt-3 rounded-2xl border border-white/10 bg-white/[.02] divide-y divide-white/[.06]">
            {selectedMethod.details?.map((detail, index) => {
              const fieldKey = `${selectedMethod._id}-${index}`;
              return (
                <div key={index} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] text-neutral-500">{detail.name}</p>
                    <p className="text-[13px] text-zinc-100 break-all">{detail.value}</p>
                  </div>
                  <button type="button" onClick={() => copyToClipboard(detail.value, fieldKey)} className="shrink-0 text-[12px] font-semibold text-blue-400 hover:text-blue-300">
                    {copiedFields[fieldKey] ? 'Copied' : 'Copy'}
                  </button>
                </div>
              );
            })}
            {selectedMethod.minAmount && selectedMethod.maxAmount && (
              <p className="px-3.5 py-2.5 text-[11px] text-neutral-500">Min {selectedMethod.minAmount} · Max {selectedMethod.maxAmount} {currentAssignment.itemId?.currency}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] sm:p-4">
      <div role="dialog" aria-modal="true" aria-label={currentAssignment.title}
        className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[24px] bg-[var(--dash-panel,var(--card))] border border-white/10 text-zinc-100 shadow-2xl">
        <div className="sticky top-0 z-10 bg-[var(--dash-panel,var(--card))] px-5 pt-5 pb-3 border-b border-white/[.06]">
          <span className="sm:hidden block mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" aria-hidden />
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[17px] font-semibold tracking-[-0.01em]">{currentAssignment.title}</h3>
            {!isBlocking && (
              <button type="button" onClick={skip} aria-label="Close" className="shrink-0 -mr-1 -mt-1 w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-zinc-100 hover:bg-white/[.06]">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {isBlocking && <p className="text-[12px] text-amber-300 mt-1">Please complete this to continue using your account.</p>}
        </div>
        <div className="px-5 py-4 space-y-4">
          {error && <p role="alert" className="rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2 text-[12px] text-red-400">{error}</p>}

          {currentAssignment.type === 'popup_form' && (
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {currentAssignment.itemId?.description && <p className="text-[13px] text-neutral-400 whitespace-pre-line">{currentAssignment.itemId.description}</p>}
              {currentAssignment.itemId?.fields.map(renderFormField)}
              <button type="submit" disabled={submitting} className={primaryBtn}>{submitting ? 'Submitting…' : 'Submit'}</button>
            </form>
          )}

          {currentAssignment.type === 'popup_invoice' && (
            <form onSubmit={handleInvoicePayment} className="space-y-4">
              {currentAssignment.itemId?.description && <p className="text-[13px] text-neutral-400 whitespace-pre-line">{currentAssignment.itemId.description}</p>}
              <div className="rounded-2xl bg-white/[.03] border border-white/[.06] px-4 py-3 flex items-center justify-between">
                <span className="text-[12px] text-neutral-400">Amount due</span>
                <span className="text-[18px] font-semibold tabular-nums">{currentAssignment.itemId?.amount} {currentAssignment.itemId?.currency}</span>
              </div>
              {renderPaymentMethods()}
              <label className="block">
                <span className="block text-[12px] font-medium text-neutral-400 mb-1.5">Payment proof</span>
                <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={(e) => setPaymentProof(e.target.files[0])} required
                  className="block w-full text-[13px] text-neutral-400 file:mr-3 file:h-10 file:px-4 file:rounded-full file:border-0 file:bg-white/[.08] file:text-zinc-100 file:text-[12px] file:font-semibold" />
                <span className="block text-[11px] text-neutral-500 mt-1.5">JPEG, PNG or PDF, up to 5 MB.</span>
              </label>
              <button type="submit" disabled={submitting || !selectedPaymentMethod || !paymentProof} className={primaryBtn}>{submitting ? 'Submitting…' : 'Pay now'}</button>
            </form>
          )}

          {currentAssignment.type === 'popup_message' && (
            <div className="space-y-4">
              {currentAssignment.itemId?.description && <p className="text-[13px] text-neutral-300 whitespace-pre-line">{currentAssignment.itemId.description}</p>}
              {currentAssignment.itemId?.filePath && (
                <a href={currentAssignment.itemId.filePath} target="_blank" rel="noreferrer" className="inline-flex text-[13px] font-semibold text-blue-400 hover:text-blue-300">View attachment</a>
              )}
              <button type="button" onClick={handleMessageAck} disabled={submitting} className={primaryBtn}>{submitting ? 'Please wait…' : 'Got it'}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
