export const MANUAL_DEVICES = [
  'Smartphone', 'Laptop', 'Tablet', 'Air Conditioner', 'Desktop Computer',
  'Monitor', 'Television', 'Printer', 'Refrigerator', 'Microwave', 'Washing Machine',
  'Keyboard', 'Mouse', 'Headphones', 'Charger', 'Battery', 'Other electronics',
];

export function deviceProfile(category = '') {
  const name = category.toLowerCase().trim().replace(/[-_]+/g, ' ');
  if (/^(?:air conditioner|ac|a\/c|air conditioning unit)$/.test(name)) return 'ac';
  if (/^(?:laptop|notebook|macbook)$/.test(name)) return 'laptop';
  if (/^(?:mobile|smartphone|phone|cell phone|tablet|ipad)$/.test(name)) return 'portable';
  if (/^(?:monitor|television|tv)$/.test(name)) return 'display';
  if (['refrigerator', 'microwave', 'washing machine', 'printer', 'charger'].includes(name)) return name;
  if (['keyboard', 'mouse', 'headphones', 'desktop computer'].includes(name)) return name;
  return 'other';
}

export function hasBatteryQuestions(category) {
  return ['laptop', 'portable'].includes(deviceProfile(category));
}
