const issue = (id, label, pattern) => ({ id, label, pattern });

export const QUICK_DEVICES = {
  'Air-Conditioner': ['Air conditioner', [
    issue('poor_cooling', 'Little or no cooling', /not cooling|no cooling|blows? warm|not cold/i),
    issue('water_leak', 'Water leaking from the unit', /leak|drip/i),
    issue('unusual_noise', 'Unusual noise or vibration', /noise|vibrat|rattl/i),
    issue('no_power', 'Will not start', /(?:won.t|will not|does not) (?:start|turn on)/i),
  ]],
  Battery: ['Battery', [
    issue('swollen_battery', 'Swollen, bulging, or leaking', /swell|swollen|bulg|leak|puff/i),
    issue('short_battery_life', 'No longer holds a charge', /charge|drain/i),
    issue('liquid_or_burn', 'Overheats or looks scorched', /overheat|scorch|burn|smok/i),
  ]],
  Keyboard: ['Keyboard', [
    issue('touch_or_input_broken', 'Keys stick, repeat, or do not register', /key|typ/i),
    issue('camera_audio_wifi', 'Cable or wireless connection drops', /cable|connect|pair/i),
    issue('liquid_spill', 'Liquid spilled on it', /spill|water damage/i),
  ]],
  Laptop: ['Laptop', [
    issue('no_power', 'Will not start', /(?:won.t|will not|does not) (?:start|turn on|boot)|no power/i),
    issue('cracked_screen', 'Screen is cracked', /crack|shatter/i),
    issue('short_battery_life', 'Battery drains quickly', /battery.*(?:drain|die|empty)|short battery/i),
    issue('slow_performance', 'Runs slowly or freezes', /slow|freez|lag/i),
    issue('keyboard_hinge_damage', 'Broken hinge or missing keys', /hinge|missing key/i),
  ]],
  'Microchip-IC': ['Microchip / IC', [
    issue('component_lead_damage', 'Pins are bent or broken', /pins?|bent/i),
    issue('component_failed', 'Chip failed a known-good test', /failed|bad chip|tested/i),
    issue('liquid_or_burn', 'Package is burnt or cracked', /burn|crack|scorch/i),
  ]],
  Microwave: ['Microwave', [
    issue('heating_failure', 'Runs but food stays cold', /cold|not heat|no heat/i),
    issue('seal_damage', 'Door will not latch', /door|latch/i),
    issue('liquid_or_burn', 'Sparks, smoke, or a burning smell', /spark|smok|burn/i),
    issue('no_power', 'No power or display', /no power|no display|won.t start/i),
  ]],
  Mobile: ['Smartphone', [
    issue('cracked_screen', 'Screen is cracked', /crack|shatter/i),
    issue('short_battery_life', 'Battery dies quickly', /battery.*(?:drain|die|empty)|short battery/i),
    issue('charging_port', 'Will not charge or charging cuts out', /charg/i),
    issue('touch_or_input_broken', 'Touchscreen does not respond', /touch|unresponsive/i),
    issue('no_power', 'Will not turn on', /(?:won.t|will not|does not) (?:start|turn on)|no power/i),
  ]],
  Mouse: ['Mouse', [
    issue('touch_or_input_broken', 'Click or scroll wheel fails', /click|scroll|wheel/i),
    issue('tracking_fault', 'Pointer jumps or does not track', /pointer|track|cursor/i),
    issue('camera_audio_wifi', 'Mouse disconnects or will not pair', /disconnect|pair/i),
  ]],
  PCB: ['Circuit board (PCB)', [
    issue('liquid_or_burn', 'Scorched areas or corrosion', /scorch|burn|corro/i),
    issue('board_connection', 'Loose connector or damaged solder joint', /connector|solder|joint/i),
    issue('component_failed', 'Broken traces or pads', /trace|pad/i),
  ]],
  'Passive-Component': ['Passive component', [
    issue('component_lead_damage', 'Lead is detached or broken', /lead|terminal/i),
    issue('component_failed', 'Measured value is outside tolerance', /measur|tolerance|value/i),
    issue('liquid_or_burn', 'Body is split, leaking, or scorched', /split|leak|scorch|burn/i),
  ]],
  Printer: ['Printer', [
    issue('paper_feed', 'Paper jams or fails to feed', /jam|paper.*feed/i),
    issue('print_quality', 'Prints are faded, streaked, or blank', /faded|streak|blank|print quality/i),
    issue('camera_audio_wifi', 'Computer cannot connect to it', /connect|wireless|wifi/i),
    issue('no_power', 'Will not power on', /no power|won.t (?:start|power on)/i),
  ]],
  Refrigerator: ['Refrigerator', [
    issue('poor_cooling', 'Food is not staying cold', /not cold|warm|not cooling/i),
    issue('seal_damage', 'Door does not seal', /seal|gasket|door/i),
    issue('water_leak', 'Water pooling or leaking', /pool|leak/i),
    issue('unusual_noise', 'Unusual motor noise', /noise|buzz|rattl/i),
  ]],
  Resistor: ['Resistor', [
    issue('component_failed', 'Measures open or outside its rated resistance', /open|resistance|ohm|measur/i),
    issue('component_lead_damage', 'Lead is broken or missing', /lead|terminal/i),
    issue('liquid_or_burn', 'Body is charred or discolored', /char|burn|discolor/i),
  ]],
  Television: ['Television', [
    issue('no_signal', 'Sound works but there is no picture', /no picture|black screen|no signal/i),
    issue('picture_fault', 'Picture flickers or has lines', /flicker|lines|picture/i),
    issue('camera_audio_wifi', 'No sound or an input stopped working', /sound|input|hdmi/i),
    issue('no_power', 'Will not turn on', /no power|won.t turn on/i),
  ]],
  'Washing Machine': ['Washing machine', [
    issue('cycle_failure', 'Will not drain or spin', /drain|spin/i),
    issue('water_leak', 'Leaks during a wash', /leak/i),
    issue('unusual_noise', 'Shakes or makes unusual noise', /shake|noise|vibrat/i),
    issue('touch_or_input_broken', 'Cycle controls do not respond', /control|button/i),
  ]],
  'heat-sink': ['Heat sink', [
    issue('heatsink_contact', 'Loose mount or dried thermal paste', /loose|mount|paste/i),
    issue('heatsink_dust', 'Fins blocked by dust', /dust|clog|block/i),
    issue('component_failed', 'Base is warped or fins are damaged', /warp|broken fin|damaged fin/i),
  ]],
  'light bulbs': ['Light bulb', [
    issue('component_failed', 'Does not light in a working fixture', /won.t light|no light|does not light|dead/i),
    issue('bulb_flicker', 'Flickers or dims unexpectedly', /flicker|dim/i),
    issue('liquid_or_burn', 'Glass or base is cracked or scorched', /crack|scorch|burn/i),
  ]],
  transistor: ['Transistor', [
    issue('component_failed', 'Tests shorted, open, or will not switch', /short|open|switch|test/i),
    issue('component_lead_damage', 'Lead is bent or broken', /lead|bent/i),
    issue('liquid_or_burn', 'Package is visibly burnt or cracked', /burn|crack|scorch/i),
  ]],
};

const OTHER_ISSUES = [
  issue('no_power', 'Will not turn on', /no power|won.t turn on/i),
  issue('touch_or_input_broken', 'Controls or inputs do not work', /control|input|button/i),
  issue('casing_damage', 'Visible damage to the case', /case|scratch|dent/i),
  issue('liquid_or_burn', 'Leaks, sparks, or looks scorched', /leak|spark|burn|scorch/i),
];

export function quickDevice(category) {
  const normalized = String(category ?? '').trim().toLowerCase().replace(/[-_]+/g, ' ');
  const alias = { ac: 'air conditioner', 'a/c': 'air conditioner', tv: 'television', phone: 'smartphone',
    bulbs: 'light bulb', pcb: 'circuit board (pcb)', 'heat sink': 'heat sink', 'washing machine': 'washing machine' };
  const match = Object.entries(QUICK_DEVICES).find(([id, [label]]) =>
    [id.toLowerCase().replace(/-/g, ' '), label.toLowerCase()].includes(alias[normalized] ?? normalized));
  return match ?? [category || 'Other electronics', [category || 'Other electronics', OTHER_ISSUES]];
}
