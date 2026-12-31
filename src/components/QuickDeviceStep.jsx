import { useState } from 'react';
import {
  AirVent, Battery, Camera, CircuitBoard, Component, Cpu, Fan, Keyboard, Laptop, Lightbulb,
  Microwave, Mouse, Printer, Refrigerator, Smartphone, Tv, WashingMachine, createLucideIcon,
} from 'lucide-react';
import { QUICK_DEVICES } from '../quickDevices.js';

const Resistor = createLucideIcon('Resistor', [
  ['path', { d: 'M2 12h4l2-4 3 8 3-8 3 8 2-4h3', key: 'symbol' }],
]);
const Transistor = createLucideIcon('Transistor', [
  ['path', { d: 'M3 12h6m0-6v12m0-8 7-5h5m-12 9 7 5h5m-8-1 3 1v-3', key: 'symbol' }],
]);

const ICONS = {
  'Air-Conditioner': AirVent,
  Battery,
  Keyboard,
  Laptop,
  'Microchip-IC': Cpu,
  Microwave,
  Mobile: Smartphone,
  Mouse,
  PCB: CircuitBoard,
  'Passive-Component': Component,
  Printer,
  Refrigerator,
  Resistor,
  Television: Tv,
  'Washing Machine': WashingMachine,
  'heat-sink': Fan,
  'light bulbs': Lightbulb,
  transistor: Transistor,
};

export default function QuickDeviceStep({ onChoose, showPhoto, onTogglePhoto, photoPicker }) {
  const [name, setName] = useState('');
  return (
    <section className="card quick-form">
      <h2 className="card-title">Choose your device</h2>
      <div className="device-picker-tools">
        <form className="device-name-form" onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) onChoose(name.trim());
        }}>
          <label>Type device name
            <input list="quick-device-names" placeholder="e.g. Smartphone" value={name}
              maxLength={80} onChange={(event) => setName(event.target.value)} />
            <datalist id="quick-device-names">
              {Object.values(QUICK_DEVICES).map(([label]) => <option key={label} value={label} />)}
            </datalist>
          </label>
          <button className="btn btn-secondary" disabled={!name.trim()}>Continue</button>
        </form>
        <button type="button" className="btn btn-secondary" aria-expanded={showPhoto}
          aria-controls="device-photo-picker" onClick={onTogglePhoto}>
          <Camera size={17} /> {showPhoto ? 'Hide photo search' : 'Identify from photo'}
        </button>
      </div>
      <div id="device-photo-picker" hidden={!showPhoto}>{showPhoto && photoPicker}</div>
      <div className="quick-device-grid">
        {Object.entries(QUICK_DEVICES).map(([id, [label]]) => {
          const Icon = ICONS[id];
          return (
            <button key={id} type="button" className="radio-card device-tile" onClick={() => onChoose(id)}>
              <Icon size={44} strokeWidth={1.55} aria-hidden="true" />
              <strong>{label}</strong>
            </button>
          );
        })}
      </div>
    </section>
  );
}
