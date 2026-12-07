import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, LockKeyhole } from 'lucide-react';
import './seller-enquiry.css';

const contactKeys = new Set(['name', 'phone', 'email', 'line1', 'locality', 'city', 'state', 'postalCode']);
const vehicleKeys = new Set(['registration', 'make', 'model', 'year', 'fuelType', 'transmission', 'odometer', 'expectedPrice']);
const steps = [
  { title: 'Your details', description: 'Tell us where your car is and how we can contact you.' },
  { title: 'Car details', description: 'Share a few details about the vehicle you want to sell.' },
  { title: 'Ownership', description: 'Add any final information and confirm your enquiry.' },
];

export default function SellerEnquiry({ onBack }) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [step, setStep] = useState(0);
  const [locationId, setLocationId] = useState('');
  const [answers, setAnswers] = useState({});
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);
  const [submission, setSubmission] = useState(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/public/sell-locations');
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || 'The form is unavailable right now.');
      setConfig(result);
    } catch (error) {
      setConfig(null);
      setLoadError(error instanceof Error ? error.message : 'The form is unavailable right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const fields = config?.fields || [];
  const locations = config?.locations || [];
  const groups = useMemo(() => [
    fields.filter((field) => contactKeys.has(field.key)),
    fields.filter((field) => vehicleKeys.has(field.key)),
    fields.filter((field) => !contactKeys.has(field.key) && !vehicleKeys.has(field.key)),
  ], [fields]);
  const selectedLocation = locations.find((location) => location.id === locationId);

  const update = (key, value) => {
    setNotice('');
    setAnswers((current) => ({ ...current, [key]: value }));
  };

  const validate = () => {
    if (step === 0 && !locationId) return 'Select your nearest ReVelo location.';
    const invalidField = (groups[step] || []).find((field) => validateField(field, answers[field.key]));
    return invalidField ? validateField(invalidField, answers[invalidField.key]) : '';
  };

  const next = () => {
    const error = validate();
    if (error) return setNotice(error);
    setNotice('');
    setStep((current) => Math.min(2, current + 1));
  };

  const submit = async (event) => {
    event.preventDefault();
    const error = validate();
    if (error) return setNotice(error);
    if (!consent) return setNotice('Please confirm that we may contact you.');

    setSending(true);
    setNotice('');
    try {
      const response = await fetch('/api/public/seller-enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId, answers, consentToContact: true, website }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || 'We could not submit your details. Please try again.');
      setSubmission(result);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'We could not submit your details. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="seller-enquiry" id="sell-form" aria-labelledby="seller-form-title">
      {submission ? (
        <div className="seller-enquiry-card seller-enquiry-success">
          <CheckCircle2 size={36} />
          <p className="seller-enquiry-kicker">ENQUIRY RECEIVED</p>
          <h2 id="seller-form-title">Thanks — we have your details.</h2>
          <p>{submission.message}</p>
          <div className="seller-reference-list">
            <div><span>Seller reference</span><strong>{submission.sellerReference}</strong></div>
            <div><span>Enquiry reference</span><strong>{submission.enquiryReference}</strong></div>
          </div>
          <p>Your selected ReVelo location will review the enquiry and contact you about the next step.</p>
          <button type="button" className="seller-form-secondary" onClick={onBack}>Return to the car marketplace</button>
        </div>
      ) : (
        <>
          <div className="seller-enquiry-intro">
            <p className="seller-enquiry-kicker">SELL YOUR CAR</p>
            <h2 id="seller-form-title">Tell us about your car.</h2>
            <p>Complete three short steps. Your enquiry stays on this ReVelo website, alongside the cars you can browse.</p>
          </div>
          {loading ? (
            <div className="seller-enquiry-state" role="status">Loading the enquiry form…</div>
          ) : loadError ? (
            <div className="seller-enquiry-state is-error" role="alert">
              <p>{loadError}</p>
              <button type="button" className="seller-form-secondary" onClick={loadConfig}>Try again</button>
            </div>
          ) : (
            <>
              <ol className="seller-step-list" aria-label="Enquiry progress">
                {steps.map((item, index) => (
                  <li className={index === step ? 'is-current' : index < step ? 'is-complete' : ''} key={item.title}>
                    <button type="button" disabled={index > step} aria-current={index === step ? 'step' : undefined} onClick={() => { setNotice(''); setStep(index); }}>
                      <span>{index < step ? <Check size={15} /> : index + 1}</span>{item.title}
                    </button>
                  </li>
                ))}
              </ol>
              <form className="seller-enquiry-card" onSubmit={submit} noValidate>
                <div className="seller-form-heading">
                  <p>STEP {step + 1} OF 3</p>
                  <h3>{steps[step].title}</h3>
                  <span>{steps[step].description}</span>
                </div>
                {notice && <p className="seller-form-notice" role="alert">{notice}</p>}
                {step === 0 && (
                  <label className="seller-form-field">
                    <span>Nearest ReVelo location <b>*</b></span>
                    <select value={locationId} onChange={(event) => { setLocationId(event.target.value); setNotice(''); }} required>
                      <option value="">Choose a location</option>
                      {locations.map((location) => <option value={location.id} key={location.id}>{location.label}</option>)}
                    </select>
                    <small>{selectedLocation ? `Your enquiry will be routed to the team serving ${selectedLocation.label}.` : 'Choose the location nearest to you.'}</small>
                    {!locations.length && <small className="is-error">No public location is currently available.</small>}
                  </label>
                )}
                <div className="seller-form-fields">
                  {(groups[step] || []).map((field) => (
                    <SellerField key={field._id || field.key} field={field} value={answers[field.key]} onChange={update} />
                  ))}
                </div>
                {step === 2 && (
                  <div className="seller-form-declaration">
                    <div className="seller-proof-note">
                      <LockKeyhole size={17} />
                      <p>Do not upload RC, Aadhaar, or bank information here. If proof is needed, the team will request it through a secure private process.</p>
                    </div>
                    <label className="seller-consent">
                      <input type="checkbox" checked={consent} onChange={(event) => { setConsent(event.target.checked); setNotice(''); }} />
                      <span>I confirm these details are accurate and agree that ReVelo may contact me.</span>
                    </label>
                  </div>
                )}
                <input className="seller-honeypot" tabIndex="-1" autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} aria-hidden="true" />
                <div className="seller-form-actions">
                  <button type="button" className="seller-form-secondary" onClick={step ? () => { setNotice(''); setStep((current) => current - 1); } : onBack}>
                    <ArrowLeft size={16} /> {step ? 'Back' : 'Back to marketplace'}
                  </button>
                  {step < 2 ? (
                    <button type="button" className="seller-form-primary" onClick={next}>Continue <ArrowRight size={17} /></button>
                  ) : (
                    <button type="submit" className="seller-form-primary" disabled={sending || !locations.length}>
                      {sending ? 'Submitting…' : <>Submit enquiry <ArrowRight size={17} /></>}
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
        </>
      )}
    </section>
  );
}

function SellerField({ field, value, onChange }) {
  const common = {
    required: field.required,
    value: value ?? '',
    onChange: (event) => onChange(field.key, event.target.value),
  };
  const wide = field.key === 'registration' || field.type === 'textarea';
  return (
    <label className={`seller-form-field${wide ? ' is-wide' : ''}`}>
      <span>{field.label} {field.required && <b>*</b>}</span>
      {field.type === 'textarea' ? (
        <textarea {...common} />
      ) : field.type === 'select' ? (
        <select {...common}>
          <option value="">Select an option</option>
          {(field.options || []).map((option) => <option value={option} key={option}>{option}</option>)}
        </select>
      ) : field.type === 'boolean' ? (
        <select required={field.required} value={value === undefined ? '' : String(value)} onChange={(event) => onChange(field.key, event.target.value === '' ? '' : event.target.value === 'true')}>
          <option value="">Select an option</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      ) : (
        <input {...common} type={field.type || 'text'} />
      )}
    </label>
  );
}

function validateField(field, value) {
  const text = String(value ?? '').trim();
  if (field.required && !text) return `${field.label} is required.`;
  if (!text) return '';
  if ((field.key === 'email' || field.type === 'email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) return 'Enter a valid email address.';
  if ((field.type === 'tel' || /phone|mobile/i.test(field.key)) && !isValidPhone(text)) return 'Enter a valid phone number with 7 to 15 digits.';
  if (field.key === 'postalCode' && !/^\d{6}$/.test(text)) return 'Enter a valid 6-digit pincode.';
  if (field.key === 'registration' && !/[a-z0-9]/i.test(text)) return 'Enter a valid car registration number.';
  if (field.type === 'number') {
    const number = Number(text);
    if (!Number.isFinite(number)) return `Enter a valid ${field.label.toLowerCase()}.`;
    if (['odometer', 'expectedPrice'].includes(field.key) && number < 0) return `${field.label} cannot be negative.`;
    if (field.key === 'year' && (!Number.isInteger(number) || number < 1900 || number > new Date().getFullYear() + 1)) return 'Enter a valid vehicle year.';
  }
  if (field.type === 'date' && Number.isNaN(Date.parse(text))) return `Enter a valid ${field.label.toLowerCase()}.`;
  if (field.type === 'select' && !(field.options || []).includes(text)) return `Choose a valid option for ${field.label.toLowerCase()}.`;
  return '';
}

function isValidPhone(value) {
  const digits = String(value).replace(/\D/g, '');
  return /^\+?[0-9\s()-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
}
