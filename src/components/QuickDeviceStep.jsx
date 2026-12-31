import {
  AirVent, Battery, CircuitBoard, Component, Cpu, Fan, Keyboard, Laptop, Lightbulb,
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

export default function QuickDeviceStep({ onChoose }) {
  return (
    <section className="card quick-form">
      <h2 className="card-title">Choose your device</h2>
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
