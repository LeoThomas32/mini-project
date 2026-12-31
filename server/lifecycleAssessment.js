const clamp = (value) => Math.round(Math.max(0, Math.min(100, value)));

function nonnegative(value) {
  if (value === '' || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function assessLifecycle(answers, damageIds, problems, swollen) {
  const age = nonnegative(answers.ageYears) ?? ({ under_2: 1, '2_to_4': 3, '4_to_6': 5, over_6: 7 })[answers.deviceAge];
  const battery = nonnegative(answers.batteryPercent);
  const cost = nonnegative(answers.repairCost);
  const current = nonnegative(answers.currentValue);
  const repaired = nonnegative(answers.repairedValue);
  const damageCount = [...damageIds].filter((id) => id !== 'no_visible_damage').length;
  const issueCount = [...problems].filter((id) => id !== 'none').length;
  const powerPenalty = ({ yes_glitchy: 15, lights_no_display: 30, no_power: 45 })[answers.powersOn] ?? 0;
  const batteryPenalty = answers.batteryLife === 'unknown' || !answers.batteryLife ? 0 : ({ moderate: 4, poor: 10, plugged_only: 18, dead_or_swollen: 25 })[answers.batteryLife] ?? 0;
  const condition = clamp(100 - powerPenalty - damageCount * 10 - issueCount * 7 -
    (battery === null ? batteryPenalty : (100 - clamp(battery)) * 0.22));
  const repairability = clamp(96 - (age ?? 0) * 4 - powerPenalty * 0.65 - damageCount * 6 -
    issueCount * 4 - (answers.repairHistory === 'multiple' ? 10 : 0) - (swollen ? 25 : 0));
  const lifeYears = age == null ? null : Math.round(Math.max(0, 4 - age * 0.35) * repairability / 100 * 2) / 2;
  const economics = cost === null || repaired === null || repaired === 0 ? null : clamp(100 * (1 - cost / repaired));
  const factors = [
    { label: 'Repairability', value: repairability, weight: 25 },
    { label: 'Life extension', value: lifeYears === null ? null : clamp(lifeYears / 3 * 100), weight: 25 },
    { label: 'Condition', value: condition, weight: 15 },
    { label: 'Repair cost relative to repaired value', value: economics, weight: 15 },
    { label: 'Continued use', value: swollen ? 0 : condition, weight: 10 },
    { label: 'Recycling suitability', value: swollen ? 100 : 100 - repairability, weight: 10 },
  ];
  const available = factors.filter(({ value }) => value !== null);
  const sustainability = clamp(available.reduce((sum, f) => sum + f.value * f.weight, 0) /
    available.reduce((sum, f) => sum + f.weight, 0));
  return { condition, repairability, lifeYears, economics, sustainability, factors, cost, current, repaired };
}
