const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export async function uploadRecording(file, title) {
  const form = new FormData();
  form.append('file', file);
  form.append('title', title || '');
  const res = await fetch(`${API_BASE}/api/recordings`, { method: 'POST', body: form });
  if (!res.ok) throw new Error((await res.json()).error || 'Upload failed');
  return res.json();
}

export async function listRecordings() {
  const res = await fetch(`${API_BASE}/api/recordings`);
  if (!res.ok) throw new Error('Failed to fetch recordings');
  return res.json();
}

export function recordingUrl(idOrUrl) {
  // Backend returns a `url`; for id-based route, you could also use:
  // return `${API_BASE}/api/recordings/${idOrUrl}`;
  return idOrUrl;
}
