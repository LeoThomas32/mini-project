const API = 'https://www.ifixit.com/api/2.0';

function guideLink(value) {
  try {
    const url = new URL(value, 'https://www.ifixit.com');
    return url.protocol === 'https:' && url.hostname === 'www.ifixit.com' &&
      url.pathname.startsWith('/Guide/') ? url.href : null;
  } catch {
    return null;
  }
}

export async function searchRepairGuides(query, key) {
  const response = await fetch(`${API}/search/${encodeURIComponent(query)}?filter=guide&limit=6`, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`iFixit returned HTTP ${response.status}`);
  const data = await response.json();
  return data.results.flatMap((item) => {
    const url = typeof item.url === 'string' ? guideLink(item.url) : null;
    return typeof item.title === 'string' && url ? [{ title: item.title, url }] : [];
  });
}
