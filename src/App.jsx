import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarDays, CarFront, Check, ChevronDown, ChevronRight, CircleHelp, Fuel, Gauge, Heart, MapPin, Menu, RefreshCw, Search, ShieldCheck, SlidersHorizontal, Sparkles, Star, Trash2, X } from 'lucide-react';
import { getTrackedBuyerEnquiry, getVehicle, getVehicles, sendEnquiry } from './api.js';
import SellerEnquiry from './SellerEnquiry.jsx';

const formatPrice = (value) => value == null ? 'Price on request' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
const years = Array.from({ length: 12 }, (_, index) => String(new Date().getFullYear() - index));
const priceRanges = [{ label: 'Any budget', value: '' }, { label: 'Under ₹5 lakh', value: '500000' }, { label: 'Under ₹10 lakh', value: '1000000' }, { label: 'Under ₹20 lakh', value: '2000000' }];
const carPhotos = [
  { src: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=85', alt: 'Sports car on a scenic road' },
  { src: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=85', alt: 'Dark car photographed outdoors' },
  { src: 'https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1200&q=85', alt: 'Blue car parked on a road' },
  { src: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=85', alt: 'Red car in a city setting' },
];
const browseSections = [
  { id: 'model', label: 'Browse by Model', heading: 'Popular models', items: [{ label: 'Maruti Wagon R', filters: { search: 'Wagon R' } }, { label: 'Maruti Baleno', filters: { search: 'Baleno' } }, { label: 'Hyundai Creta', filters: { search: 'Creta' } }, { label: 'Tata Nexon', filters: { search: 'Nexon' } }, { label: 'Honda City', filters: { search: 'City' } }, { label: 'Hyundai i20', filters: { search: 'i20' } }] },
  { id: 'make', label: 'Browse by Make', heading: 'Popular makes', items: ['Maruti Suzuki', 'Hyundai', 'Tata', 'Honda', 'Mahindra', 'Toyota'].map((make) => ({ label: make, filters: { make } })) },
  { id: 'price', label: 'Browse by Price', heading: 'Cars by budget', items: [{ label: 'Under ₹5 lakh', filters: { maxPrice: '500000' } }, { label: 'Under ₹10 lakh', filters: { maxPrice: '1000000' } }, { label: 'Under ₹20 lakh', filters: { maxPrice: '2000000' } }, { label: 'View all prices', filters: {} }] },
  { id: 'body', label: 'Browse by Body Type', heading: 'Popular models by body style', items: [{ label: 'Wagon R · Hatchback', filters: { search: 'Wagon R' } }, { label: 'Honda City · Sedan', filters: { search: 'City' } }, { label: 'Hyundai Creta · SUV', filters: { search: 'Creta' } }, { label: 'Tata Nexon · SUV', filters: { search: 'Nexon' } }, { label: 'Maruti Ertiga · MUV', filters: { search: 'Ertiga' } }] },
  { id: 'fuel', label: 'Browse by Fuel Type', heading: 'Choose a fuel type', items: ['Petrol', 'Diesel', 'CNG', 'Electric'].map((fuelType) => ({ label: fuelType, filters: { fuelType } })) },
  { id: 'transmission', label: 'Browse by Transmission', heading: 'Choose a transmission', items: ['Manual', 'Automatic', 'AMT'].map((transmission) => ({ label: transmission, filters: { transmission } })) },
  { id: 'city', label: 'Browse by City', heading: 'Cars near you', items: ['Vellore', 'Chennai', 'Bengaluru', 'Hyderabad', 'Mumbai', 'New Delhi'].map((city) => ({ label: city, filters: { city } })) },
];

function CarVisual({ car, className = '', imageIndex = 0 }) {
  const photo = carPhotos[Math.abs(imageIndex) % carPhotos.length];
  const hasActualImage = Boolean(car.imageUrl && !car.isDemo);
  return (
    <div className={`car-visual ${className}`}>
      <img
        src={car.imageUrl || photo.src}
        alt={hasActualImage ? car.imageAlt || `${car.make || ''} ${car.model || ''} vehicle`.trim() : 'Illustrative Unsplash photo, not the actual vehicle.'}
        loading="lazy"
      />
      {!hasActualImage && <span className="illustrative-photo-label">Illustrative photo</span>}
    </div>
  );
}

function DemoListingNotice({ compact = false }) {
  return (
    <div className={`demo-listing-notice ${compact ? 'is-compact' : ''}`} role="note">
      <CircleHelp size={18}/>
      <p><strong>Local demo inventory</strong> Sample vehicles, prices, and photos are for testing only—not real cars for sale.</p>
    </div>
  );
}

function SavedCarsPanel({ savedIds, trackedEnquiries, storageError, onRemoveSaved, onForgetEnquiry, onSelectVehicle, onClose }) {
  const [tab, setTab] = useState('saved');
  const [savedState, setSavedState] = useState({ loading: true, cars: [], error: '' });
  const [enquiryState, setEnquiryState] = useState({ loading: true, items: [] });
  const [refreshCount, setRefreshCount] = useState(0);
  const savedKey = savedIds.join('|');

  useEffect(() => {
    let active = true;
    const ids = savedKey ? savedKey.split('|') : [];
    if (!ids.length) {
      setSavedState({ loading: false, cars: [], error: '' });
      return () => { active = false; };
    }

    setSavedState({ loading: true, cars: [], error: '' });
    Promise.allSettled(ids.map((id) => getVehicle(id))).then((results) => {
      if (!active) return;
      const cars = results.flatMap((result) => result.status === 'fulfilled' && result.value?.vehicle ? [result.value.vehicle] : []);
      const unavailableCount = results.length - cars.length;
      setSavedState({
        loading: false,
        cars,
        error: unavailableCount ? `${unavailableCount} saved listing${unavailableCount === 1 ? ' is' : 's are'} no longer available.` : '',
      });
    });

    return () => { active = false; };
  }, [savedKey]);

  useEffect(() => {
    let active = true;
    if (!trackedEnquiries.length) {
      setEnquiryState({ loading: false, items: [] });
      return () => { active = false; };
    }

    setEnquiryState((current) => ({ ...current, loading: true }));
    Promise.allSettled(trackedEnquiries.map((item) => getTrackedBuyerEnquiry(item.trackingToken))).then((results) => {
      if (!active) return;
      const items = results.map((result, index) => {
        const enquiry = result.status === 'fulfilled' ? result.value?.enquiry : null;
        return {
          ...trackedEnquiries[index],
          enquiry,
          error: enquiry ? '' : 'Unable to refresh this enquiry right now.',
        };
      });
      setEnquiryState({ loading: false, items });
    });

    return () => { active = false; };
  }, [trackedEnquiries, refreshCount]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return (
    <div className="saved-panel-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside className="saved-cars-panel" role="dialog" aria-modal="true" aria-labelledby="saved-panel-title">
        <div className="saved-panel-heading">
          <div>
            <p className="section-kicker">YOUR REVELO</p>
            <h2 id="saved-panel-title">Saved cars & enquiries</h2>
          </div>
          <button type="button" className="saved-panel-close" onClick={onClose} aria-label="Close saved cars and enquiries"><X size={20}/></button>
        </div>
        <div className="saved-panel-tabs" role="tablist" aria-label="Saved cars and enquiry activity">
          <button type="button" role="tab" aria-selected={tab === 'saved'} className={tab === 'saved' ? 'is-active' : ''} onClick={() => setTab('saved')}>Saved cars <span>{savedIds.length}</span></button>
          <button type="button" role="tab" aria-selected={tab === 'enquiries'} className={tab === 'enquiries' ? 'is-active' : ''} onClick={() => setTab('enquiries')}>My enquiries <span>{trackedEnquiries.length}</span></button>
        </div>
        {storageError && <p className="saved-panel-alert" role="alert">{storageError}</p>}
        {tab === 'saved' ? (
          <div className="saved-panel-content" role="tabpanel">
            {savedState.loading ? <p className="saved-panel-message" role="status">Loading your saved cars…</p>
              : !savedIds.length ? <div className="saved-panel-empty"><Heart size={25}/><h3>No saved cars yet</h3><p>Use the heart on a listing to keep a car here for later.</p></div>
                : <>
                  {savedState.error && <p className="saved-panel-alert" role="status">{savedState.error}</p>}
                  {!savedState.cars.length ? <p className="saved-panel-message">Your saved cars are currently unavailable.</p>
                    : <div className="saved-vehicle-list">{savedState.cars.map((car, index) => (
                      <article className="saved-vehicle-row" key={car.id}>
                        <CarVisual car={car} imageIndex={index} className="saved-vehicle-image"/>
                        <div className="saved-vehicle-info">
                          <p>{car.isDemo ? 'LOCAL SAMPLE · NOT FOR SALE' : `${car.year || 'PRE-OWNED'} LISTING`}</p>
                          <h3>{[car.make, car.model, car.variant].filter(Boolean).join(' ') || 'Available car'}</h3>
                          <strong>{formatPrice(car.price)}</strong>
                          <div className="saved-vehicle-actions">
                            <button type="button" onClick={() => { onClose(); onSelectVehicle(car.id); }}>View details</button>
                            <button type="button" onClick={() => onRemoveSaved(car.id)} aria-label={`Remove ${car.make || ''} ${car.model || ''} from saved cars`}>Remove</button>
                          </div>
                        </div>
                      </article>
                    ))}</div>}
                </>}
          </div>
        ) : (
          <div className="saved-panel-content" role="tabpanel">
            <p className="saved-panel-note">Refresh to see the latest dealership status. Tracking access is kept in this browser; no vehicle checkout or delivery tracking is active.</p>
            <button type="button" className="saved-panel-refresh" onClick={() => setRefreshCount((count) => count + 1)} disabled={enquiryState.loading}>
              <RefreshCw size={15}/> {enquiryState.loading ? 'Refreshing…' : 'Refresh status'}
            </button>
            {enquiryState.loading && !enquiryState.items.length ? <p className="saved-panel-message" role="status">Loading your enquiries…</p>
              : !trackedEnquiries.length ? <div className="saved-panel-empty"><CarFront size={25}/><h3>No enquiries yet</h3><p>Enquiries you send about a car will appear here with their reference and current status.</p></div>
                : <div className="tracked-enquiry-list">{enquiryState.items.map((item) => {
                  const enquiry = item.enquiry;
                  const status = enquiry?.status;
                  const statusLabel = { Open: 'Received', Contacted: 'Dealer contacted', 'On Hold': 'Follow-up pending', Rejected: 'Not proceeding', Closed: 'Closed' }[status] || status || 'Status unavailable';
                  const dateValue = enquiry?.updatedAt || enquiry?.receivedAt || item.createdAt;
                  const dateLabel = dateValue && !Number.isNaN(new Date(dateValue).getTime())
                    ? new Date(dateValue).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
                    : '';
                  const vehicleTitle = [enquiry?.vehicle?.make, enquiry?.vehicle?.model, enquiry?.vehicle?.variant].filter(Boolean).join(' ') || item.vehicleTitle;
                  return (
                    <article className="tracked-enquiry-card" key={item.reference}>
                      <div><p className="tracked-enquiry-kicker">ENQUIRY {item.reference}</p><h3>{vehicleTitle || 'Vehicle enquiry'}</h3></div>
                      <span className={`tracked-enquiry-status${item.error ? ' is-error' : ''}`}>{item.error ? 'Update unavailable' : statusLabel}</span>
                      {dateLabel && <small>Updated {dateLabel}</small>}
                      {item.error && <p className="tracked-enquiry-error" role="status">{item.error}</p>}
                      <button type="button" className="tracked-enquiry-remove" onClick={() => onForgetEnquiry(item.reference)}><Trash2 size={14}/> Remove tracking</button>
                    </article>
                  );
                })}</div>}
          </div>
        )}
      </aside>
    </div>
  );
}

function Header({ savedCount, savedIds, trackedEnquiries, storageError, onRemoveSaved, onForgetEnquiry, onSelectVehicle, onSell, onBrowse, onBrowseShortcut }) {
  const [buyMenuOpen, setBuyMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedPanelOpen, setSavedPanelOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('model');
  const buyMenuRef = useRef(null);
  const section = browseSections.find((item) => item.id === activeSection) || browseSections[0];
  useEffect(() => {
    const closeMenus = (event) => {
      if (event.key === 'Escape') {
        setBuyMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const closeBuyMenuOutside = (event) => {
      if (!buyMenuRef.current?.contains(event.target)) setBuyMenuOpen(false);
    };
    document.addEventListener('keydown', closeMenus);
    document.addEventListener('pointerdown', closeBuyMenuOutside);
    return () => {
      document.removeEventListener('keydown', closeMenus);
      document.removeEventListener('pointerdown', closeBuyMenuOutside);
    };
  }, []);
  const browseLink = (event) => {
    if (onBrowse) {
      event.preventDefault();
      onBrowse();
    }
  };
  const sellLink = (event) => {
    if (onSell) {
      event.preventDefault();
      onSell();
    }
  };
  const toggleBuyMenu = () => {
    onBrowse?.();
    setBuyMenuOpen((open) => !open);
  };
  const openLocationMenu = () => {
    onBrowse?.();
    setActiveSection('city');
    if (window.matchMedia('(max-width: 760px)').matches) setMobileMenuOpen(true);
    else setBuyMenuOpen(true);
  };
  return (
    <>
      <header className="market-header">
        <div className="market-shell market-nav">
          <a className="market-brand" href="#top" aria-label="ReVelo home"><span className="brand-mark">R</span><span>ReVelo<span>Cars</span></span></a>
          <button className="market-location" type="button" onClick={openLocationMenu}><MapPin size={17}/> India <ChevronDown size={16}/></button>
          <nav className="market-links" aria-label="Main navigation">
            <div className="buy-menu-anchor" ref={buyMenuRef}>
              <button className={`buy-menu-trigger ${buyMenuOpen ? 'is-open' : ''}`} type="button" aria-expanded={buyMenuOpen} aria-haspopup="true" aria-controls="buy-cars-menu" onClick={toggleBuyMenu}>Buy used car <ChevronDown size={17}/></button>
              {buyMenuOpen && <div className="mega-menu" id="buy-cars-menu" role="region" aria-label="Browse used cars">
                <div className="mega-menu-categories">
                  <div className="mega-menu-location"><strong>Browse used cars in India</strong><span>Choose how you want to explore</span></div>
                  {browseSections.map((item) => <button className={item.id === activeSection ? 'is-active' : ''} type="button" key={item.id} onMouseEnter={() => setActiveSection(item.id)} onClick={() => setActiveSection(item.id)}>{item.label}<ChevronRight size={17}/></button>)}
                </div>
                <div className="mega-menu-content">
                  <div className="mega-menu-heading"><h2>{section.heading}</h2><span>ReVelo used cars</span></div>
                  <div className="mega-menu-items">{section.items.map((item) => <button type="button" key={item.label} onClick={() => { onBrowseShortcut(item.filters); setBuyMenuOpen(false); }}>{item.label}<ArrowRight size={15}/></button>)}</div>
                </div>
              </div>}
            </div>
            <a href="#sell" onClick={sellLink}>Sell your car</a>
            <a href="#how-it-works" onClick={browseLink}>How it works</a>
            <a href="#help" onClick={browseLink}>Help</a>
          </nav>
          <div className="market-actions">
            <a className="header-help" href="mailto:help@revelo.in"><CircleHelp size={17}/> Contact</a>
            <button className="shortlist-button" type="button" aria-label={`Open saved cars and enquiries (${savedCount} saved)`} onClick={() => setSavedPanelOpen(true)}><Heart size={18}/><span>{savedCount}</span></button>
            <button className="menu-button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen}>{mobileMenuOpen ? <X/> : <Menu/>}</button>
          </div>
        </div>
        {mobileMenuOpen && <nav className="mobile-links" aria-label="Mobile navigation">
          <button type="button" onClick={() => { setActiveSection('model'); onBrowseShortcut({}); setMobileMenuOpen(false); }}>Browse used cars</button>
          <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it works</a>
          <a href="#sell" onClick={(event) => { setMobileMenuOpen(false); sellLink(event); }}>Sell your car</a>
          <a href="#help" onClick={() => setMobileMenuOpen(false)}>Help</a>
        </nav>}
      </header>
      {savedPanelOpen && <SavedCarsPanel
        savedIds={savedIds}
        trackedEnquiries={trackedEnquiries}
        storageError={storageError}
        onRemoveSaved={onRemoveSaved}
        onForgetEnquiry={onForgetEnquiry}
        onSelectVehicle={onSelectVehicle}
        onClose={() => setSavedPanelOpen(false)}
      />}
    </>
  );
}

function SearchPanel({ filters, onChange, onSearch }) {
  return (
    <form className="search-panel" role="search" onSubmit={(event) => { event.preventDefault(); onSearch(); }}>
      <label className="search-main">
        <Search size={20}/>
        <input aria-label="Search cars" value={filters.search} onChange={(event) => onChange({ search: event.target.value })} placeholder="Search by make or model"/>
      </label>
      <button className="search-submit" type="submit" aria-label="Search cars"><Search size={18}/></button>
    </form>
  );
}

function FilterPanel({ filters, onChange, reset, compact = false }) {
  return <aside className={`filter-panel ${compact ? 'filter-panel-mobile' : ''}`}><div className="filter-title"><div><p>REFINE RESULTS</p><h2>Find your fit</h2></div><button onClick={reset}>Clear all</button></div><label>Budget<select value={filters.maxPrice} onChange={(event) => onChange({ maxPrice: event.target.value })}>{priceRanges.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>Make<select value={filters.make} onChange={(event) => onChange({ make: event.target.value })}><option value="">All makes</option>{['Maruti Suzuki', 'Hyundai', 'Honda', 'Tata', 'Mahindra', 'Toyota', 'BMW', 'Mercedes-Benz', 'Audi'].map((item) => <option key={item}>{item}</option>)}</select></label><label>Model year<select value={filters.minYear} onChange={(event) => onChange({ minYear: event.target.value })}><option value="">Any year</option>{years.map((year) => <option key={year}>{year}</option>)}</select></label><label>Fuel type<select value={filters.fuelType} onChange={(event) => onChange({ fuelType: event.target.value })}><option value="">Any fuel</option><option>Petrol</option><option>Diesel</option><option>Electric</option><option>CNG</option></select></label><label>Transmission<select value={filters.transmission} onChange={(event) => onChange({ transmission: event.target.value })}><option value="">Any transmission</option><option>Manual</option><option>Automatic</option><option>AMT</option></select></label><div className="quality-promise"><ShieldCheck size={19}/><p><strong>Every car is checked before it is listed.</strong> Get the details, then talk to the dealership team.</p></div></aside>;
}

function CarCard({ car, saved, onSave, onSelect, imageIndex }) {
  const title = [car.make, car.model, car.variant].filter(Boolean).join(' ');
  return <article className="vehicle-card"><div className="vehicle-card-media"><CarVisual car={car} imageIndex={imageIndex}/><button className={`heart ${saved ? 'is-saved' : ''}`} onClick={() => onSave(car.id)} aria-label="Save vehicle"><Heart size={19} fill={saved ? 'currentColor' : 'none'}/></button>{car.isDemo ? <span className="checked-label demo-vehicle-label">LOCAL DEMO · NOT FOR SALE</span> : <span className="checked-label"><BadgeCheck size={14}/> Dealer checked</span>}</div><div className="vehicle-card-body"><p className="vehicle-year">{car.year || 'Verified pre-owned'}</p><h3>{title || 'Available vehicle'}</h3><div className="vehicle-specs"><span><Gauge size={15}/>{car.odometer ? `${Number(car.odometer).toLocaleString()} km` : 'Mileage verified'}</span><span><Fuel size={15}/>{car.fuelType || 'Fuel details on request'}</span><span><SettingsIcon/>{car.transmission || 'Transmission verified'}</span></div><div className="card-bottom"><div><strong>{formatPrice(car.price)}</strong><small>{car.isDemo ? 'Sample price only' : 'View price details'}</small></div><button onClick={() => onSelect(car.id)}>{car.isDemo ? 'View sample' : 'View car'} <ArrowRight size={16}/></button></div></div></article>;
}

function SettingsIcon() { return <span className="settings-dot" aria-hidden="true"/>; }

function DetailView({ car, onBack, onEnquirySubmitted }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [state, setState] = useState({ pending: false, sent: false, error: '', reference: '', trackingToken: '' });
  const title = [car.make, car.model, car.variant].filter(Boolean).join(' ');
  const submit = async (event) => {
    event.preventDefault();
    setState({ pending: true, sent: false, error: '', reference: '', trackingToken: '' });
    try {
      const result = await sendEnquiry({ vehicleId: car.id, ...form });
      const trackingSaved = onEnquirySubmitted(result, car);
      setState({
        pending: false,
        sent: true,
        error: trackingSaved ? '' : 'The enquiry was sent, but its tracking details could not be saved in this browser.',
        reference: result.reference,
        trackingToken: trackingSaved ? '' : result.trackingToken,
      });
    } catch (error) {
      setState({ pending: false, sent: false, error: error.message, reference: '', trackingToken: '' });
    }
  };
  return (
    <main className="detail-page market-shell">
      <button className="back-button" onClick={onBack}><ArrowLeft size={18}/> Back to cars</button>
      {car.isDemo && <DemoListingNotice compact/>}
      <div className="detail-layout">
        <section>
          <div className="detail-image">
            <CarVisual car={car}/>
            {!car.isDemo && <span className="detail-verified"><BadgeCheck size={16}/> Dealer verified listing</span>}
          </div>
          <div className="detail-description">
            <p className="section-kicker">{car.isDemo ? 'SAMPLE LISTING' : 'ABOUT THIS CAR'}</p>
            <h2>{title || 'Available pre-owned vehicle'}</h2>
            <p>{car.summary || 'This vehicle has completed final quality checks and is listed by an authorised ReVelo dealership. Contact the team for inspection, condition report, and purchase support.'}</p>
          </div>
          <div className="detail-grid">{[['Year', car.year, CalendarDays], ['Kilometres', car.odometer ? `${Number(car.odometer).toLocaleString()} km` : 'On request', Gauge], ['Fuel', car.fuelType || 'On request', Fuel], ['Transmission', car.transmission || 'On request', SettingsIcon]].map(([label, value, Icon]) => <div key={label}><Icon size={18}/><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section>
        <aside className="detail-buybox">
          <p className="section-kicker">{car.isDemo ? 'SAMPLE PRICE' : 'LISTING PRICE'}</p>
          <h1>{formatPrice(car.price)}</h1>
          <p className="detail-price-note">{car.isDemo ? 'This sample price is for local testing only.' : 'Speak with the dealer team for a full condition report and next steps.'}</p>
          {car.isDemo ? <p className="demo-enquiry-disabled">Buyer enquiries are disabled for local demo listings.</p> : <>
            <div className="buybox-trust"><span><Check size={16}/> Final quality check completed</span><span><Check size={16}/> Transparent dealer enquiry</span><span><Check size={16}/> Test-drive assistance available</span></div>
            {state.sent ? (
              <div className="enquiry-success">
                <BadgeCheck size={24}/>
                <strong>Enquiry sent</strong>
                <p>Reference: <b>{state.reference}</b>. Check “My enquiries” under Saved cars for dealership status updates.</p>
                {state.error && <p className="form-error" role="alert">{state.error} {state.trackingToken && <code>{state.trackingToken}</code>}</p>}
              </div>
            ) : <form onSubmit={submit} className="enquiry-form"><h2>Interested in this car?</h2><input required placeholder="Your name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/><input required placeholder="Mobile number" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })}/><input type="email" placeholder="Email address (optional)" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })}/><textarea placeholder="A preferred time to call? (optional)" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })}/>{state.error && <p className="form-error">{state.error}</p>}<button disabled={state.pending}>{state.pending ? 'Sending…' : 'Request a callback'} <ArrowRight size={17}/></button></form>}
          </>}
        </aside>
      </div>
    </main>
  );
}

export default function App() {
  const [filters, setFilters] = useState({ search: '', make: '', fuelType: '', transmission: '', minYear: '', maxPrice: '', city: '' });
  const [applied, setApplied] = useState(filters);
  const [cars, setCars] = useState([]);
  const [meta, setMeta] = useState({ loading: true, error: '', total: 0 });
  const [saved, setSaved] = useState(() => new Set(JSON.parse(localStorage.getItem('revelo-saved-cars') || '[]')));
  const [trackedEnquiries, setTrackedEnquiries] = useState(() => JSON.parse(localStorage.getItem('revelo-tracked-buyer-enquiries') || '[]'));
  const [activityStorageError, setActivityStorageError] = useState('');
  const [selected, setSelected] = useState(null);
  const [sellerStarted, setSellerStarted] = useState(() => window.location.hash === '#sell');
  const [mobileFilters, setMobileFilters] = useState(false);
  useEffect(() => {
    document.title = sellerStarted ? 'Sell your car | ReVelo' : 'ReVelo Cars — Pre-owned cars, clearly priced';
  }, [sellerStarted]);
  const changeFilters = (values) => setFilters((current) => ({ ...current, ...values }));
  const reset = () => { const fresh = { search: '', make: '', fuelType: '', transmission: '', minYear: '', maxPrice: '', city: '' }; setFilters(fresh); setApplied(fresh); };
  useEffect(() => { let active = true; setMeta((current) => ({ ...current, loading: true, error: '' })); getVehicles({ ...applied, limit: 24 }).then((data) => { if (active) { setCars(data.items || []); setMeta({ loading: false, error: '', total: data.total || 0 }); } }).catch((error) => active && setMeta({ loading: false, error: error.message, total: 0 })); return () => { active = false; }; }, [applied]);
  useEffect(() => {
    const syncSellerView = () => setSellerStarted(window.location.hash === '#sell');
    window.addEventListener('popstate', syncSellerView);
    window.addEventListener('hashchange', syncSellerView);
    return () => {
      window.removeEventListener('popstate', syncSellerView);
      window.removeEventListener('hashchange', syncSellerView);
    };
  }, []);
  useEffect(() => {
    if (sellerStarted) window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (window.location.hash === '#browse') document.getElementById('browse')?.scrollIntoView();
  }, [sellerStarted]);
  const select = async (id) => { setSelected({ loading: true }); try { const response = await getVehicle(id); setSelected(response.vehicle); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (error) { setSelected({ error: error.message }); } };
  const toggleSaved = (id) => {
    const next = new Set(saved);
    next.has(id) ? next.delete(id) : next.add(id);
    try {
      localStorage.setItem('revelo-saved-cars', JSON.stringify([...next]));
      setSaved(next);
      setActivityStorageError('');
    } catch {
      setActivityStorageError('Saved cars could not be stored in this browser.');
    }
  };
  const rememberEnquiry = (response, car) => {
    if (!response.reference || !response.trackingToken) {
      setActivityStorageError('The enquiry was sent without a valid tracking code. Save the reference shown on screen.');
      return false;
    }
    const entry = {
      reference: response.reference,
      trackingToken: response.trackingToken,
      vehicleTitle: [car.make, car.model, car.variant].filter(Boolean).join(' '),
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...trackedEnquiries.filter((item) => item.reference !== entry.reference)];
    try {
      localStorage.setItem('revelo-tracked-buyer-enquiries', JSON.stringify(next));
      setTrackedEnquiries(next);
      setActivityStorageError('');
      return true;
    } catch {
      setActivityStorageError('Tracking could not be saved in this browser.');
      return false;
    }
  };
  const forgetEnquiry = (reference) => {
    const next = trackedEnquiries.filter((item) => item.reference !== reference);
    try {
      localStorage.setItem('revelo-tracked-buyer-enquiries', JSON.stringify(next));
      setTrackedEnquiries(next);
      setActivityStorageError('');
    } catch {
      setActivityStorageError('This enquiry could not be removed from browser storage.');
    }
  };
  const openSellerForm = () => {
    setSelected(null);
    window.history.pushState(null, '', '#sell');
    setSellerStarted(true);
  };
  const returnToMarketplace = () => {
    window.history.pushState(null, '', '#browse');
    setSellerStarted(false);
  };
  const applyBrowseShortcut = (criteria = {}) => {
    const next = { search: '', make: '', fuelType: '', transmission: '', minYear: '', maxPrice: '', city: '', ...criteria };
    setFilters(next);
    setApplied(next);
    setSelected(null);
    setSellerStarted(false);
    window.history.pushState(null, '', '#browse');
    window.setTimeout(() => document.getElementById('browse')?.scrollIntoView({ behavior: 'smooth' }), 0);
  };
  const savedIds = [...saved];
  if (sellerStarted) return <div id="top"><Header savedCount={saved.size} savedIds={savedIds} trackedEnquiries={trackedEnquiries} storageError={activityStorageError} onRemoveSaved={toggleSaved} onForgetEnquiry={forgetEnquiry} onSelectVehicle={select} onSell={() => document.getElementById('sell-form')?.scrollIntoView({ behavior: 'smooth' })} onBrowse={returnToMarketplace} onBrowseShortcut={applyBrowseShortcut}/><SellerEnquiry onBack={returnToMarketplace}/><footer id="help"><div className="market-shell footer-grid"><div><a className="market-brand" href="#top"><span className="brand-mark">R</span><span>revelo</span><em>cars</em></a><p>Pre-owned cars, connected to a better ownership journey.</p></div><div><strong>Explore</strong><a href="#browse" onClick={(event) => { event.preventDefault(); returnToMarketplace(); }}>Buy cars</a></div><div><strong>Support</strong><a href="mailto:help@revelo.in">Contact support</a></div></div></footer></div>;
  if (selected) {
    return (
      <>
        <Header
          savedCount={saved.size}
          savedIds={savedIds}
          trackedEnquiries={trackedEnquiries}
          storageError={activityStorageError}
          onRemoveSaved={toggleSaved}
          onForgetEnquiry={forgetEnquiry}
          onSelectVehicle={select}
          onSell={openSellerForm}
          onBrowseShortcut={applyBrowseShortcut}
          onBrowse={() => {
            setSelected(null);
            window.history.pushState(null, '', '#browse');
          }}
        />
        {selected.loading
          ? <p className="page-status">Loading vehicle…</p>
          : selected.error
            ? <main className="page-status"><p>{selected.error}</p><button onClick={() => setSelected(null)}>Return to cars</button></main>
            : <DetailView car={selected} onBack={() => setSelected(null)} onEnquirySubmitted={rememberEnquiry}/>}
      </>
    );
  }
  const chooseMake = (make) => {
    const next = { ...filters, make };
    setFilters(next);
    setApplied(next);
    document.getElementById('browse')?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <div id="top">
      <Header savedCount={saved.size} savedIds={savedIds} trackedEnquiries={trackedEnquiries} storageError={activityStorageError} onRemoveSaved={toggleSaved} onForgetEnquiry={forgetEnquiry} onSelectVehicle={select} onSell={openSellerForm} onBrowseShortcut={applyBrowseShortcut}/>
      <main>
        <section className="market-hero">
          <div className="market-shell hero-grid">
            <div>
              <p className="hero-kicker"><Sparkles size={15}/> THE REVELO MARKETPLACE</p>
              <h1>Buy and sell cars<br/><em>with confidence.</em></h1>
              <p className="hero-copy">Explore quality-checked cars from ReVelo dealerships, or start a guided enquiry to sell your car.</p>
              <div className="hero-trust"><span><BadgeCheck/> Final quality checked</span><span><Star/> Dealer-supported buying</span></div>
              <div className="hero-actions"><a href="#browse">Browse cars <ArrowRight size={17}/></a><button type="button" onClick={openSellerForm}>Sell your car <ArrowRight size={17}/></button></div>
            </div>
            <div className="hero-vehicle"><img src={carPhotos[0].src} alt={carPhotos[0].alt} loading="eager"/><div className="hero-glow"/><p>Every listing begins after the workshop is complete.</p></div>
          </div>
        </section>
        <section className="popular-makes market-shell" aria-label="Browse popular car makes">
          <div><p className="section-kicker">SHOP BY MAKE</p><h2>Start with a favourite.</h2></div>
          <div className="popular-makes-list">
            {['All cars', 'Maruti Suzuki', 'Hyundai', 'Honda', 'Tata', 'Mahindra', 'Toyota', 'BMW'].map((make) => (
              <button type="button" className={filters.make === (make === 'All cars' ? '' : make) ? 'is-active' : ''} key={make} onClick={() => chooseMake(make === 'All cars' ? '' : make)}>
                <CarFront size={20}/>{make}
              </button>
            ))}
          </div>
        </section>
        <section id="browse" className="market-shell browse-section">
          <div className="browse-heading">
            <div><p className="section-kicker">AVAILABLE NOW</p><h2>Find the car that fits your life.</h2><p>Browse sale-ready cars from dealer inventory.</p></div>
            <div className="result-count">{meta.loading ? 'Loading…' : cars.length && cars.every((car) => car.isDemo) ? `${meta.total} demo listings` : `${meta.total} cars available`}</div>
          </div>
          <SearchPanel filters={filters} onChange={changeFilters} onSearch={() => setApplied(filters)}/>
          <div className="market-grid">
            <FilterPanel filters={filters} onChange={changeFilters} reset={reset}/>
            <div>
              <div className="browse-toolbar">
                <button className="mobile-filter-button" onClick={() => setMobileFilters(true)}><SlidersHorizontal size={17}/> Filters</button>
                <span>Showing sale-ready cars only</span>
                <button className="sort-button">Newest listings <ChevronDown size={16}/></button>
              </div>
              {cars.some((car) => car.isDemo) && <DemoListingNotice/>}
              {meta.error ? <div className="catalog-state"><CircleHelp/><h3>We could not load cars</h3><p>{meta.error}</p><button onClick={() => setApplied({ ...applied })}>Try again</button></div>
                : meta.loading ? <div className="vehicle-grid">{[1, 2, 3, 4, 5, 6].map((item) => <div className="loading-card" key={item}/>)}</div>
                  : cars.length ? <div className="vehicle-grid">{cars.map((car, index) => <CarCard car={car} imageIndex={index} key={car.id} saved={saved.has(car.id)} onSave={toggleSaved} onSelect={select}/>)}</div>
                    : <div className="catalog-state"><img className="catalog-state-image" src={carPhotos[1].src} alt={carPhotos[1].alt} loading="lazy"/><h3>No matching cars right now</h3><p>Try clearing a filter or return soon for fresh dealership inventory.</p><button onClick={reset}>Clear filters</button></div>}
            </div>
          </div>
        </section>
        <section id="how-it-works" className="market-process">
          <div className="market-shell"><p className="section-kicker">HOW REVELO WORKS</p><h2>Clear steps. No guesswork.</h2>
            <div className="process-grid">
              <article><span>01</span><h3>Find a car</h3><p>Search sale-ready dealer inventory using the details that matter to you.</p></article>
              <article><span>02</span><h3>Review with confidence</h3><p>Check the listing details, price and quality-complete status before you enquire.</p></article>
              <article><span>03</span><h3>Speak to the right team</h3><p>Send an enquiry and connect directly with the dealership handling the car.</p></article>
            </div>
          </div>
        </section>
        <section id="sell" className="market-shell trade-section">
          <div><p className="section-kicker">SELLING A CAR?</p><h2>Start your own ReVelo journey.</h2><p>Tell us the basics, arrange inspection support and receive a transparent dealer offer.</p><button type="button" onClick={openSellerForm}>Sell your car <ArrowRight size={18}/></button></div>
          <div className="trade-visual"><MapPin/><span>Local dealership support<br/><strong>from enquiry to handover</strong></span></div>
        </section>
      </main>
      <footer id="help"><div className="market-shell footer-grid">
        <div><a className="market-brand" href="#top"><span className="brand-mark">R</span><span>revelo</span><em>cars</em></a><p>Pre-owned cars, connected to a better ownership journey.</p></div>
        <div><strong>Explore</strong><a href="#browse">Buy cars</a><a href="#how-it-works">How it works</a><a href="#sell" onClick={(event) => { event.preventDefault(); openSellerForm(); }}>Sell your car</a></div>
        <div><strong>Support</strong><a href="mailto:help@revelo.in">Contact support</a><a href="#top">Privacy & terms</a></div>
      </div></footer>
      {mobileFilters && <div className="filter-modal"><button className="modal-backdrop" aria-label="Close filters" onClick={() => setMobileFilters(false)}/><div className="mobile-filter-sheet"><button className="close-sheet" onClick={() => setMobileFilters(false)}><X/></button><FilterPanel filters={filters} onChange={changeFilters} reset={reset} compact/><button className="apply-filter" onClick={() => { setApplied(filters); setMobileFilters(false); }}>Show matching cars</button></div></div>}
    </div>
  );
}
