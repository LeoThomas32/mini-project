import { useState } from 'react';
import { Camera, ArrowRight } from 'lucide-react';
import { QUICK_DEVICES } from '../quickDevices.js';

export default function QuickDeviceStep({ onChoose, onPhoto }) {
  const [other, setOther] = useState('');
  return (
    <section className="card quick-form">
      <h2 className="card-title">Choose your device</h2>
      <p className="card-subtitle">Pick the device you want advice about.</p>
      <div className="quick-device-grid">
        {Object.entries(QUICK_DEVICES).map(([id, [label]]) => (
          <button key={id} type="button" className="radio-card" onClick={() => onChoose(id)}>
            <strong>{label}</strong><ArrowRight size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
      <form className="quick-other" onSubmit={(event) => {
        event.preventDefault();
        if (other.trim()) onChoose(other.trim());
      }}>
        <label>Other device
          <input value={other} maxLength={80} onChange={(event) => setOther(event.target.value)} />
        </label>
        <button className="btn btn-secondary" disabled={!other.trim()}>Continue</button>
      </form>
      <button className="btn btn-secondary" type="button" onClick={onPhoto}><Camera size={18} /> Identify from a photo</button>
    </section>
  );
}
