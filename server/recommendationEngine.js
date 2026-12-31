import { quickAssessmentAnswers } from './quickAssessment.js';
import { assessLifecycle } from './lifecycleAssessment.js';

/**
 * Transparent multi-factor decision engine that combines offline image analysis
 * predictions with user follow-up answers to evaluate five lifecycle options:
 * repair, reuse, resell, donate, and recycle.
 */

export const OPTION_META = {
  repair: {
    id: 'repair',
    title: 'Repair',
    tagline: 'Fix the issue and extend the device’s primary lifespan',
  },
  reuse: {
    id: 'reuse',
    title: 'Reuse / Repurpose',
    tagline: 'Keep using it as-is or assign it a dedicated secondary role',
  },
  resell: {
    id: 'resell',
    title: 'Resell',
    tagline: 'Recover monetary value via a local buyer, marketplace, or trade-in',
  },
  donate: {
    id: 'donate',
    title: 'Donate',
    tagline: 'Pass a working device to a student, charity, or community program',
  },
  recycle: {
    id: 'recycle',
    title: 'Recycle',
    tagline: 'Responsibly recover materials through certified e-waste handling',
  },
};

const TIER_THRESHOLDS = [
  { min: 70, label: 'Best Fit', level: 'high' },
  { min: 48, label: 'Worth Considering', level: 'medium' },
  { min: 25, label: 'Possible with Caveats', level: 'low' },
  { min: -Infinity, label: 'Not Recommended', level: 'poor' },
];

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function getTier(score) {
  return TIER_THRESHOLDS.find((t) => score >= t.min);
}

/**
 * Evaluates all five options and builds clear, traceable explanations linking
 * image findings and user-provided answers.
 */
const NOTE_DAMAGE_RULES = [
  ['cracked_screen', /\b(?:(?:cracked|shattered) (?:screen|display|glass)|(?:screen|display|glass) (?:is )?(?:cracked|shattered))\b/i, 'cracked screen'],
  ['display_defect', /\b(?:dead pixels?|(?:horizontal|vertical) lines?)\b/i, 'display defects'],
  ['casing_damage', /\b(?:scratches|scuffs|dents|scratched (?:case|casing|lid))\b/i, 'cosmetic damage'],
  ['keyboard_hinge_damage', /\b(?:broken hinge|missing keys)\b/i, 'hinge or keyboard damage'],
  ['swollen_battery', /\b(?:(?:swollen|bulging) battery|battery (?:is )?(?:swollen|bulging))\b/i, 'possible battery swelling'],
  ['liquid_or_burn', /\b(?:water damage|liquid spill|burn marks|corrosion)\b/i, 'liquid or burn damage'],
];

export function evaluateRecommendations({ imageAnalysis, answers }) {
  if (answers.quickAssessment) {
    answers = quickAssessmentAnswers(answers, imageAnalysis?.deviceClass || answers.confirmedDeviceClass);
  }
  const deviceType = answers.confirmedDeviceType || imageAnalysis?.deviceType || 'unknown';
  const trainedClass =
    answers.confirmedDeviceClass || imageAnalysis?.deviceClass || imageAnalysis?.trainedPrediction?.deviceClass || null;
  const damageIds = new Set(answers.confirmedDamages ?? imageAnalysis?.detectedDamages?.map((d) => d.id) ?? []);

  const powersOn = answers.powersOn || 'yes_normal';
  const batteryLife = answers.batteryLife || 'unknown';
  const deviceAge = answers.deviceAge || 'unknown';
  const observedProblems = new Set(answers.observedProblems || []);
  const ownerNotes = typeof answers.ownerNotes === 'string' ? answers.ownerNotes.trim() : '';
  const noteClauses = ownerNotes.split(/[.!?;\n]+|\bbut\b/i).filter(
    (clause) => !/\b(?:no|not|never|without|fixed|repaired|replaced|unsure)\b|n['’]t/i.test(clause)
  );
  const noteFindings = [];
  for (const [id, pattern, label] of NOTE_DAMAGE_RULES) {
    if (noteClauses.some((clause) => pattern.test(clause))) {
      damageIds.delete('no_visible_damage');
      damageIds.add(id);
      noteFindings.push(label);
    }
  }

  const hasCrackedScreen = damageIds.has('cracked_screen');
  const hasDisplayDefect = damageIds.has('display_defect');
  const hasCasingDamage = damageIds.has('casing_damage');
  const hasKeyboardHingeDamage = damageIds.has('keyboard_hinge_damage');
  const hasSwollenBattery = damageIds.has('swollen_battery') || batteryLife === 'dead_or_swollen';
  const hasLiquidOrBurn =
    damageIds.has('liquid_or_burn') || observedProblems.has('liquid_spill');

  const assessmentSource = imageAnalysis?.manuallyIdentified ? 'Your Answers' : 'Image Analysis';
  const isNoPower = powersOn === 'no_power';
  const isLightsNoDisplay = powersOn === 'lights_no_display';
  const isGlitchy = powersOn === 'yes_glitchy';
  const powersCleanly = powersOn === 'yes_normal';

  const isVeryOld = deviceAge === 'over_6';
  const isOlder = deviceAge === '4_to_6';
  const isRecent = deviceAge === 'under_2';
  const isMidAge = deviceAge === '2_to_4';

  // Accumulate scores and human-readable reasons per option
  const buckets = {
    repair: { score: 45, reasons: [], nextSteps: [] },
    reuse: { score: 45, reasons: [], nextSteps: [] },
    resell: { score: 45, reasons: [], nextSteps: [] },
    donate: { score: 45, reasons: [], nextSteps: [] },
    recycle: { score: 25, reasons: [], nextSteps: [] },
  };

  const add = (option, delta, source, text) => {
    buckets[option].score += delta;
    if (text) {
      buckets[option].reasons.push({
        source, // 'Image Analysis' | 'Your Answers' | 'Combined Assessment'
        impact: delta > 0 ? 'supports' : delta < 0 ? 'cautions' : 'neutral',
        text,
      });
    }
  };

  // --- 0. Trained Classifier Class Context (for non-laptop/smartphone electronics) ---
  const componentOrDisposableClasses = new Set([
    'Battery',
    'PCB',
    'Microchip-IC',
    'Passive-Component',
    'Resistor',
    'transistor',
    'heat-sink',
    'light bulbs',
  ]);
  if (deviceType === 'other_electronic' && trainedClass) {
    if (trainedClass === 'Battery') {
      add('recycle', 55, assessmentSource, 'A standalone battery can go to a dedicated battery collection point.');
      add('donate', -45, 'Image Analysis', 'Standalone used batteries are generally not accepted by device donation programs.');
      add('resell', -35, 'Image Analysis', 'Used loose batteries have minimal safe resale value.');
    } else if (componentOrDisposableClasses.has(trainedClass)) {
      const workingPart = answers.quickAssessment && powersCleanly;
      add('recycle', workingPart ? 5 : 40, assessmentSource,
        `A failed ${trainedClass} can be sent to electronics recycling.`);
      if (workingPart) add('reuse', 30, assessmentSource, 'A working part can be kept as a spare for compatible equipment.');
      add('reuse', 10, 'Image Analysis', `Working "${trainedClass}" parts can sometimes be salvaged for DIY electronics projects.`);
      add('donate', -35, 'Image Analysis', `Individual components like "${trainedClass}" are usually not accepted by standard charity device drives.`);
    } else {
      add('reuse', 5, imageAnalysis?.manuallyIdentified ? 'Your Answers' : 'Image Analysis',
        `Device category recorded as "${trainedClass}".`);
    }
  }

  // --- 1. Reported Damage Factors ---
  if ((damageIds.size === 0 && answers.confirmedDamages == null) || (damageIds.size === 1 && damageIds.has('no_visible_damage'))) {
    add('resell', 20, 'Your Answers', 'You reported no visible exterior damage, which preserves buyer value.');
    add('donate', 15, 'Your Answers', 'Clean physical condition makes the device suitable for donation.');
    add('reuse', 10, 'Your Answers', 'Intact exterior supports continued everyday or secondary use.');
    add('repair', -10, 'Your Answers', 'No visible exterior damage reduces the need for cosmetic or structural repair.');
  }

  if (hasCrackedScreen) {
    add('repair', 24, 'Your Answers', 'A cracked screen is a common, well-standardized repair if the rest of the device works.');
    add('resell', -28, 'Your Answers', 'Visible screen cracks significantly lower resale value unless sold as-is for parts.');
    add('donate', -24, 'Your Answers', 'Most donation programs do not accept devices with shattered or unsafe glass.');
    add('reuse', -5, 'Your Answers', 'Screen damage is inconvenient for primary use, though still usable in stationary/casted setups.');
  }

  if (hasDisplayDefect) {
    add('repair', 16, 'Your Answers', 'Visible display lines or dark spots typically point to a replaceable screen panel or flex cable.');
    add('resell', -20, 'Your Answers', 'Display defects sharply reduce resale demand outside parts buyers.');
    add('donate', -22, 'Your Answers', 'Charities generally require a clearly readable screen.');
    add('reuse', deviceType === 'laptop' ? 5 : -12, 'Your Answers', deviceType === 'laptop'
      ? 'Even with a faulty built-in display, a laptop can still be reused with an external monitor.'
      : 'Display artifacts make a smartphone difficult to use without an external display or screen repair.');
  }

  if (hasCasingDamage) {
    add('resell', -10, 'Your Answers', 'Scratches, scuffs, or dents reduce cosmetic resale grade.');
    add('reuse', 8, 'Your Answers', 'Cosmetic wear rarely stops a device from serving reliably as a backup or dedicated tool.');
    add('donate', -4, 'Your Answers', 'Minor cosmetic wear is usually fine for donation if everything functions safely.');
  }

  if (hasKeyboardHingeDamage && deviceType === 'laptop') {
    add('repair', 14, 'Your Answers', 'Missing keys or a loose hinge can often be repaired or worked around with an external keyboard.');
    add('resell', -18, 'Your Answers', 'Hinge or keyboard damage lowers buyer confidence and resale pricing.');
    add('donate', -18, 'Your Answers', 'Structural hinge or keyboard damage usually disqualifies a laptop from donation.');
    add('reuse', 10, 'Your Answers', 'A laptop with keyboard or hinge wear works well as a stationary desk setup with an external keyboard.');
  }

  if (hasSwollenBattery) {
    add('recycle', 50, 'Your Answers', 'Potential battery swelling is a safety risk — certified hazardous/e-waste recycling or immediate battery removal is strongly advised.');
    add('resell', -60, 'Your Answers', 'Devices with swollen batteries should not be sold or shipped due to fire and rupture risk.');
    add('donate', -60, 'Your Answers', 'Donation centers cannot safely accept devices with swollen or failing batteries.');
    add('reuse', -50, 'Your Answers', 'Continuing to charge or use a swollen battery is unsafe until the battery is replaced.');
    add('repair', isRecent || isMidAge ? 10 : -15, 'Combined Assessment', isRecent || isMidAge
      ? 'A technician can replace a swollen battery safely if the device is recent enough to justify the cost.'
      : 'On an older device, replacing a swollen battery may cost more than the device is worth compared to safe recycling.');
  }

  if (hasLiquidOrBurn) {
    add('recycle', 25, 'Combined Assessment', 'Liquid spills or burn/scorch signs often cause progressive internal corrosion.');
    add('resell', -30, 'Combined Assessment', 'Liquid or heat damage makes long-term reliability unpredictable for buyers.');
    add('donate', -35, 'Combined Assessment', 'Charities avoid liquid-damaged electronics due to reliability and safety concerns.');
    add('repair', -12, 'Combined Assessment', 'Liquid or thermal damage repair can be costly and uncertain without board-level inspection.');
  }

  // --- 2. Power & Boot Status ---
  if (powersCleanly) {
    add('reuse', 25, 'Your Answers', 'The device powers on and boots normally, making immediate reuse straightforward.');
    add('resell', 22, 'Your Answers', 'A working, bootable device commands much higher resale interest.');
    add('donate', 25, 'Your Answers', 'Reliable power-on and boot behavior meets the core requirement for most donation programs.');
    add('recycle', -15, 'Your Answers', 'Because the device still powers on normally, extending its life first avoids premature e-waste.');
  } else if (isGlitchy) {
    add('repair', 18, 'Your Answers', 'Powering on with glitches or errors suggests a fixable software, storage, or component fault.');
    add('reuse', -8, 'Your Answers', 'Intermittent glitches may limit reliability until diagnosed or reset.');
    add('resell', -18, 'Your Answers', 'Unstable operation limits resale to discounted "as-is" or repairable listings.');
    add('donate', -25, 'Your Answers', 'Donation recipients need dependable hardware without frequent crashes.');
  } else if (isLightsNoDisplay) {
    add('repair', 16, 'Your Answers', 'Power lights or fans without a display often indicate a display cable, RAM, or screen fault worth checking.');
    add('reuse', deviceType === 'laptop' ? 5 : -25, 'Your Answers', deviceType === 'laptop'
      ? 'If the laptop outputs video to an external monitor, it can still be reused as a desktop machine.'
      : 'No display output blocks normal smartphone reuse without repair.');
    add('resell', -28, 'Your Answers', 'A device with no display output can typically only be sold for parts.');
    add('donate', -40, 'Your Answers', 'Devices without working display output are not suitable for donation.');
    add('recycle', 22, 'Your Answers', 'If repair quotes exceed the device’s value, recycling is the cleanest path.');
  } else if (isNoPower) {
    add('recycle', 38, 'Your Answers', 'A device that will not turn on at all is a prime candidate for responsible recycling unless a simple power/battery fix brings it back.');
    add('repair', isRecent || isMidAge ? 8 : -18, 'Your Answers', isRecent || isMidAge
      ? 'No-power faults on newer hardware can sometimes be a failed charger, battery, or power IC worth getting quoted.'
      : 'No-power faults on older hardware frequently point to motherboard failure that costs more than replacement.');
    add('reuse', -45, 'Your Answers', 'Cannot be reused while it fails to power on.');
    add('resell', -35, 'Your Answers', 'Non-working devices only attract low-value "for parts" buyers.');
    add('donate', -50, 'Your Answers', 'Charities and schools cannot use devices that do not power on.');
  }

  // --- 3. Battery Health ---
  if (batteryLife === 'good') {
    add('resell', 12, 'Your Answers', 'Healthy battery life boosts resale appeal.');
    add('donate', 12, 'Your Answers', 'Good battery endurance makes the device immediately practical for a new recipient.');
    add('reuse', 10, 'Your Answers', 'Strong battery life preserves portability for everyday reuse.');
  } else if (batteryLife === 'moderate') {
    add('reuse', 6, 'Your Answers', 'Moderate battery life is still plenty for home, study, or light backup tasks.');
    add('resell', 4, 'Your Answers', 'Typical age-related battery wear is acceptable to budget buyers if disclosed.');
  } else if (batteryLife === 'poor') {
    add('repair', 14, 'Your Answers', 'Short battery runtime is usually resolved affordably with a single battery replacement.');
    add('resell', -10, 'Your Answers', 'Weak battery life lowers resale offers unless replaced or priced accordingly.');
    add('reuse', 5, 'Your Answers', 'Short battery life works fine for plugged-in or stationary secondary uses.');
  } else if (batteryLife === 'plugged_only') {
    add('repair', 18, 'Your Answers', 'Working only on wall power points cleanly to a worn-out battery rather than dead core electronics.');
    add('reuse', deviceType === 'laptop' ? 14 : -8, 'Your Answers', deviceType === 'laptop'
      ? 'A laptop that runs reliably on AC power is ideal for reuse as a stationary desk, kitchen, or media computer.'
      : 'A phone tied to a charger can still serve as a fixed desk clock, smart-home controller, or webcam.');
    add('resell', -20, 'Your Answers', 'Needing constant AC power severely reduces mobile buyer appeal.');
    add('donate', -20, 'Your Answers', 'Most donation programs expect portable devices to hold a charge.');
  }

  // --- 4. Owner-Reported Functional Issues ---
  const deviceFaults = {
    poor_cooling: 'Poor cooling reduces the usefulness of the appliance.',
    water_leak: 'A leak needs inspection before the appliance can be reused or passed on.',
    unusual_noise: 'Unusual noise or vibration can indicate a fault that needs inspection.',
    seal_damage: 'A faulty door seal or latch affects normal operation.',
    cycle_failure: 'A drain or spin fault prevents a normal wash cycle.',
    heating_failure: 'The appliance cannot perform its normal heating function.',
    paper_feed: 'A paper-feed fault prevents reliable printing.',
    print_quality: 'Print quality needs to be assessed before resale or donation.',
    no_signal: 'An input or display fault prevents normal use.',
    picture_fault: 'A picture fault reduces the usefulness of the display.',
    tracking_fault: 'Unreliable pointer tracking prevents normal use.',
    board_connection: 'A loose or damaged connection on the board is worth inspecting.',
    heatsink_contact: 'Poor mounting or thermal contact can prevent the heat sink from doing its job.',
    heatsink_dust: 'Clear airflow through the fins before putting the heat sink back into service.',
    bulb_flicker: 'Persistent flicker needs a check of fixture and bulb compatibility.',
  };
  const reportedFaults = Object.keys(deviceFaults).filter((id) => observedProblems.has(id));
  if (reportedFaults.length) {
    add('repair', 20, 'Your Answers', deviceFaults[reportedFaults[0]]);
    add('reuse', -18, 'Your Answers', 'The reported fault reduces suitability for continued use as-is.');
    add('resell', -18, 'Your Answers', 'Disclose the reported fault when valuing this device.');
    add('donate', -24, 'Your Answers', 'The device needs inspection before it is suitable for donation.');
  }

  if (observedProblems.has('none') || (!answers.quickAssessment && observedProblems.size === 0)) {
    if (!hasCrackedScreen && !hasDisplayDefect && !hasKeyboardHingeDamage && !hasSwollenBattery) {
      add('resell', 10, 'Your Answers', 'No functional problems reported beyond minor wear.');
      add('donate', 10, 'Your Answers', 'Absence of operational issues makes donation viable.');
    }
    add('reuse', 10, 'Your Answers', 'No reported functional issues supports smooth continued use.');
  }
  if (observedProblems.has('slow_performance') || observedProblems.has('storage_full')) {
    add('reuse', 12, 'Your Answers', 'Slowdowns or full storage can often be fixed for free via a factory reset, cleanup, or lightweight OS.');
    add('repair', 6, 'Your Answers', deviceType === 'laptop'
      ? 'Adding RAM or swapping to an SSD can dramatically revive a sluggish laptop.'
      : 'Clearing storage or resetting software often restores responsiveness without hardware parts.');
    add('recycle', -5, 'Your Answers', 'Sluggish software alone is usually fixable without retiring the hardware.');
  }
  if (observedProblems.has('charging_port')) {
    add('repair', 18, 'Your Answers', 'A loose or failing charging port is often an inexpensive clean-and-replace repair.');
    add('resell', -12, 'Your Answers', 'Charging port trouble lowers buyer confidence unless repaired first.');
  }
  if (observedProblems.has('touch_or_input_broken')) {
    add('repair', 15, 'Your Answers', 'Unresponsive touch, trackpad, or keyboard issues are localized hardware repairs.');
    add('donate', -15, 'Your Answers', 'Broken primary input makes the device difficult for a recipient to use out of the box.');
    add('reuse', deviceType === 'laptop' ? 6 : -10, 'Your Answers', deviceType === 'laptop'
      ? 'External USB/Bluetooth keyboard and mouse easily bypass a faulty built-in keyboard or trackpad.'
      : 'An unresponsive touchscreen severely restricts smartphone reuse.');
  }
  if (observedProblems.has('overheating') || observedProblems.has('random_shutdowns')) {
    add('repair', 14, 'Your Answers', 'Overheating or unexpected shutdowns may be resolved by fan/vent cleaning, thermal paste, or battery service.');
    add('donate', -15, 'Your Answers', 'Unpredictable shutdowns make the device unreliable for donation.');
    add('resell', -14, 'Your Answers', 'Thermal or stability issues must be fixed or clearly disclosed before reselling.');
  }
  if (observedProblems.has('camera_audio_wifi')) {
    add('reuse', 8, 'Your Answers', 'Secondary flaws like a broken camera or speaker still allow many focused reuse roles.');
    add('resell', -10, 'Your Answers', 'Faulty Wi-Fi, audio, or camera reduces resale value.');
  }

  // --- 5. Device Age Context ---
  if (isRecent) {
    add('repair', 20, 'Your Answers', 'Because the device is under 2 years old, repair usually preserves strong remaining value.');
    add('resell', 20, 'Your Answers', 'Recent devices retain substantial resale demand.');
    add('donate', 10, 'Your Answers', 'Recent hardware stays useful for years if handed to another user.');
    add('recycle', -20, 'Your Answers', 'Recycling a device under 2 years old should be a last resort unless severely damaged.');
  } else if (isMidAge) {
    add('repair', 10, 'Your Answers', 'At 2–4 years old, moderate repairs (like a battery or screen) often still pay off.');
    add('resell', 10, 'Your Answers', 'Devices 2–4 years old still have active secondhand demand.');
    add('donate', 12, 'Your Answers', 'A 2–4 year old device is well suited for students or community organizations.');
  } else if (isOlder) {
    add('reuse', 12, 'Your Answers', 'At 4–6 years old, repurposing avoids repair/upgrade depreciation.');
    add('resell', -8, 'Your Answers', 'Resale value drops noticeably after 4–6 years.');
    add('repair', -6, 'Your Answers', 'Only low-cost repairs (e.g., battery or SSD) usually make financial sense at 4–6 years.');
    add('recycle', 10, 'Your Answers', 'If major parts fail at 4–6 years, recycling becomes more practical.');
  } else if (isVeryOld) {
    add('recycle', 24, 'Your Answers', 'At 6+ years old, hardware wear and discontinued security updates make recycling more attractive if broken.');
    add('repair', -22, 'Your Answers', 'Professional repairs on 6+ year old devices frequently exceed replacement value.');
    add('resell', -22, 'Your Answers', 'Very old devices usually bring minimal resale value.');
    add('donate', -12, 'Your Answers', 'Many donation programs have age cutoffs (often 5–6 years) due to OS update support.');
    add('reuse', 10, 'Your Answers', 'Older working hardware can still serve offline or lightweight Linux/media roles.');
  }

  // --- 6. Build tailored Next Steps & Safety Warnings ---
  const safetyAlerts = [];
  if (hasSwollenBattery) {
    safetyAlerts.push(
      'Potential swollen battery indicated: Do not puncture, press, charge unattended, or ship in regular mail. Store away from heat and take it to a certified technician or hazardous battery recycler.'
    );
  }
  if (hasLiquidOrBurn) {
    safetyAlerts.push(
      'Liquid or heat/burn indicators present: Keep the device powered off and unplugged until inspected to avoid short circuits.'
    );
  }

  buckets.repair.nextSteps = buildRepairSteps(deviceType, damageIds, observedProblems, batteryLife, hasSwollenBattery);
  buckets.reuse.nextSteps = buildReuseSteps(deviceType, batteryLife, hasDisplayDefect, hasKeyboardHingeDamage);
  buckets.resell.nextSteps = buildResellSteps(powersCleanly, damageIds, hasSwollenBattery);
  buckets.donate.nextSteps = buildDonateSteps(deviceType);
  buckets.recycle.nextSteps = buildRecycleSteps(hasSwollenBattery);

  const assessment = assessLifecycle(answers, damageIds, observedProblems, hasSwollenBattery);
  const preference = answers.preferredAction;
  const eligiblePreference = preference && Object.hasOwn(buckets, preference) && !hasSwollenBattery &&
    (preference !== 'donate' || (powersCleanly && damageIds.has('no_visible_damage')));
  if (eligiblePreference) {
    add(preference, 12, 'Your Answers', 'You indicated that you prefer this action.');
  }
  if (!hasSwollenBattery && powersCleanly && ['Upgrading', 'No longer needed', 'Considering selling'].includes(answers.assessmentReason)) {
    add('resell', 8, 'Your Answers', 'You reported that you may no longer need the device.');
  }
  if (!hasSwollenBattery && assessment.economics !== null) {
    const affordable = assessment.economics >= 50;
    add('repair', affordable ? 14 : -18, 'Your Answers',
      affordable ? 'Your repair estimate is at most half the estimated repaired value.'
        : 'Your repair estimate exceeds half the estimated repaired value.');
  }

  if (answers.quickAssessment) {
    if (observedProblems.has('component_failed') || observedProblems.has('component_lead_damage')) {
      add('recycle', 28, 'Your Answers', 'The reported failed or damaged component is unlikely to be suitable for direct reuse.');
      add('reuse', -22, 'Your Answers', 'A compromised component should be replaced before the equipment is reused.');
    }
    const repairChecks = {
      poor_cooling: 'Ask an appliance technician to check the cooling fault and quote the repair.',
      water_leak: 'Arrange an appliance inspection to locate the leak.',
      seal_damage: 'Have the door seal or latch inspected for a model-specific replacement.',
      paper_feed: 'Check the manufacturer’s paper-jam and feed-roller guide for your exact printer model.',
      print_quality: 'Run the printer’s built-in print-quality test and consult its maintenance guide.',
      no_signal: 'Test with a known-working cable and input before paying for a display repair.',
      heatsink_dust: 'Follow the equipment manufacturer’s cleaning instructions before reinstalling the heat sink.',
      heatsink_contact: 'Check the manufacturer’s mounting and thermal-interface instructions.',
    };
    const check = Object.keys(repairChecks).find((id) => observedProblems.has(id));
    if (check && !hasSwollenBattery && !hasLiquidOrBurn) buckets.repair.nextSteps.unshift(repairChecks[check]);
    if (hasSwollenBattery) {
      buckets.recycle.nextSteps = ['Arrange drop-off with a battery collection facility that accepts damaged batteries.'];
    } else if (hasLiquidOrBurn) {
      buckets.recycle.nextSteps = ['Ask a certified e-waste facility how to hand over the damaged device.'];
      buckets.repair.nextSteps = ['Arrange a professional inspection while the device stays powered off.'];
    }
    if (isNoPower && deviceAge === 'unknown' && !hasLiquidOrBurn && !hasSwollenBattery) {
      add('repair', 20, 'Your Answers', 'A repair assessment can check the cause and cost of the power fault.');
    }
    if (powersOn === 'unknown' && !damageIds.size && !observedProblems.size && ownerNotes) {
      add('repair', 8, 'Your Answers', 'Your description needs a closer diagnosis before judging repair cost or continued use.');
    }
  }

  // Format and sort recommendations highest score first
  const options = Object.entries(buckets)
    .map(([id, data]) => {
      const score = clamp(data.score);
      const tier = getTier(score);
      // Sort supporting reasons first, then cautions
      const sortedReasons = [...data.reasons].sort((a, b) => {
        if (a.impact === b.impact) return 0;
        if (a.impact === 'supports') return -1;
        if (b.impact === 'supports') return 1;
        return 0;
      });
      return {
        ...OPTION_META[id],
        score,
        tier: tier.label,
        tierLevel: tier.level,
        reasons: sortedReasons.length > 0
          ? sortedReasons
          : [{ source: 'Combined Assessment', impact: 'neutral', text: 'Neutral baseline score based on limited symptoms reported.' }],
        nextSteps: data.nextSteps,
      };
    })
    .sort((a, b) => b.score - a.score || (eligiblePreference
      ? Number(b.id === preference) - Number(a.id === preference) : 0));

  const topOption = options[0];
  const labelName = deviceType === 'laptop' || deviceType === 'smartphone'
    ? deviceType
    : trainedClass?.toLowerCase() || 'device';
  const visibleSummary = damageIds.has('no_visible_damage')
    ? 'no reported visible damage'
    : [...damageIds].map((id) => id.replace(/_/g, ' ')).join(', ') || 'no reported damage details';
  const summaryParts = [
    answers.quickAssessment ? `Recommended for your ${labelName} based on the issue you reported.`
      : `For your ${labelName}, we recommend **${topOption.title}** based on ${visibleSummary} and the condition and operating details you reported.`,
  ];
  if (noteFindings.length) {
    summaryParts.push(`Your description reported ${noteFindings.join(', ')}.`);
  }

  return {
    summary: summaryParts.join(' '),
    quickAssessment: Boolean(answers.quickAssessment),
    topRecommendationId: topOption.id,
    assessment,
    reportedDamage: [...damageIds],
    safetyAlerts,
    options,
    disclaimer:
      'Important Estimate Notice: This guidance is an automated estimate generated from visual photo screening and your self-reported answers. It is NOT a professional hardware diagnosis. Internal issues (such as motherboard faults, hidden moisture corrosion, or battery cell degradation) cannot be confirmed from a photo—consult a qualified repair technician before spending money on parts or handling a damaged battery.',
  };
}

function buildRepairSteps(deviceType, damageIds, problems, batteryLife, hasSwollenBattery) {
  const steps = [];
  if (hasSwollenBattery) {
    steps.push('Request a professional battery replacement quote and keep the device discharged and uncharged until serviced.');
  } else if (batteryLife === 'poor' || batteryLife === 'plugged_only') {
    steps.push('Get a quote for a replacement battery — this is often one of the most cost-effective repairs.');
  }
  if (damageIds.has('cracked_screen') || damageIds.has('display_defect')) {
    steps.push(
      deviceType === 'laptop'
        ? 'Compare the cost of a display panel replacement against the current used value of your laptop model.'
        : 'Ask a local repair shop for a screen assembly quote (check OEM vs aftermarket glass quality).'
    );
  }
  if (problems.has('charging_port')) {
    steps.push('Inspect the charging port gently for lint/debris (with power off) or ask a shop about port replacement.');
  }
  if (problems.has('slow_performance') || problems.has('storage_full')) {
    steps.push('Back up important files and try freeing storage or reinstalling the OS before paying for hardware repairs.');
  }
  if (steps.length === 0) {
    steps.push('Get a diagnostic quote first and weigh the repair cost against 40–50% of a comparable replacement device.');
  }
  return steps;
}

function buildReuseSteps(deviceType, batteryLife, hasDisplayDefect, hasKeyboardHingeDamage) {
  if (deviceType === 'laptop') {
    const ideas = ['Back up files and reset or install a lightweight OS to keep performance snappy.'];
    if (hasDisplayDefect || hasKeyboardHingeDamage || batteryLife === 'plugged_only') {
      ideas.push('Plug into an external monitor, keyboard, and mouse to run it as a stationary home PC or media hub.');
    } else {
      ideas.push('Repurpose it as a secondary study machine, kitchen recipe screen, or home file/media server.');
    }
    return ideas;
  }
  if (deviceType === 'smartphone') {
    return [
      'Use it over Wi-Fi as a dedicated music/podcast player, bedside clock, or smart-home controller.',
      'Or keep it as an emergency backup phone, dashcam, or kid-friendly offline media device.',
    ];
  }
  return ['Assign the device a low-risk secondary task where occasional limitations won’t disrupt your main workflow.'];
}

function buildResellSteps(powersCleanly, damageIds, hasSwollenBattery) {
  if (hasSwollenBattery) {
    return ['Do not resell or ship while the battery is swollen; replace the battery safely or recycle instead.'];
  }
  const steps = [
    'Back up all personal data, sign out of iCloud/Google/Microsoft accounts, and perform a full factory reset.',
    'Take clear photos of any visible wear and disclose all functional issues honestly in your listing.',
  ];
  if (!powersCleanly || damageIds.has('cracked_screen') || damageIds.has('display_defect')) {
    steps.push('List as "For Parts or Repair" if it does not boot cleanly or has major screen faults.');
  } else {
    steps.push('Check recent sold listings for your exact model to set a realistic local or trade-in price.');
  }
  return steps;
}

function buildDonateSteps(deviceType) {
  return [
    'Back up your data, remove activation locks (Find My / Google FRP / BitLocker), and factory reset the device if applicable.',
    deviceType === 'laptop'
      ? 'Check local schools, libraries, or nonprofit refurbishers (such as community tech drives) for minimum spec rules.'
      : deviceType === 'smartphone'
      ? 'Consider local community shelters, senior centers, or verified device-donation charities that accept working phones.'
      : 'Verify with a local thrift store, makerspace, or community program that they accept this category of working electronics.',
  ];
}

function buildRecycleSteps(hasSwollenBattery) {
  const steps = [
    'If the device still powers on briefly, back up your files and factory reset; if not, ask an e-waste recycler about drive removal or physical destruction.',
  ];
  if (hasSwollenBattery) {
    steps.push('Take it directly to a certified hazardous-waste or battery drop-off facility—never place lithium batteries in household trash or curbside bins.');
  } else {
    steps.push('Use a certified e-waste recycler (R2 or e-Stewards) or manufacturer/retailer take-back program.');
  }
  return steps;
}
