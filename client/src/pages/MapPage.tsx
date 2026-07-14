import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import Header from '../components/Header';
import { get, post, fileToDataUrl, ACCEPT_IMAGE, isAllowedImage } from '../lib/api';
import { useAuth } from '../store/auth';
import { useT } from '../lib/i18n';

interface Problem {
  _id: string;
  title: string;
  description: string;
  photo: string;
  lat: number;
  lng: number;
  status: 'open' | 'in_progress' | 'resolved';
  reporter: { _id: string; username: string };
  claimedBy?: { username: string } | null;
  resolvedBy?: { username: string } | null;
}

const statusColor = { open: '#ef4444', in_progress: '#eab308', resolved: '#22c55e' } as const;

function pinIcon(status: Problem['status']) {
  return L.divIcon({
    className: '',
    html: `<div style="background:${statusColor[status]};width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
  });
}

function ClickCatcher({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

// Leaflet renders blank if the container had no size at mount — force a resize.
function InvalidateOnMount() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

// Search box that pans the map to a place using OpenStreetMap's geocoder.
function SearchBox({ placeholder, notFound }: { placeholder: string; notFound: string }) {
  const map = useMap();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data[0]) {
        map.setView([parseFloat(data[0].lat), parseFloat(data[0].lon)], 15);
      } else {
        setMsg(notFound);
      }
    } catch {
      setMsg(notFound);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={search} className="absolute left-3 right-3 top-3 z-[500] flex gap-2">
      <input
        className="flex-1 rounded-full border bg-white/95 px-4 py-2 text-sm shadow outline-none"
        placeholder={placeholder}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button type="submit" disabled={busy} className="rounded-full bg-grove-500 px-4 text-sm font-bold text-white shadow disabled:opacity-50">
        {busy ? '...' : '🔍'}
      </button>
      {msg && <span className="absolute left-0 top-11 rounded bg-slate-900 px-2 py-1 text-xs text-white">{msg}</span>}
    </form>
  );
}

export default function MapPage() {
  const t = useT();
  const { setBalance, refresh } = useAuth();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [picking, setPicking] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<{ lat: number; lng: number } | null>(null);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const resolveRef = useRef<HTMLInputElement>(null);
  const resolveTarget = useRef<string | null>(null);

  async function load() {
    const { problems } = await get('/problems');
    setProblems(problems);
  }
  useEffect(() => {
    load();
  }, []);

  function flash(m: string) {
    setToast(m);
    setTimeout(() => setToast(''), 2500);
  }

  // Step 1: enter picking mode — the user taps the map to drop the pin.
  function startReport() {
    setDraft(null);
    setTitle('');
    setDesc('');
    setPhoto('');
    setShowForm(false);
    setPicking(true);
    flash(t('pickLocation'));
  }

  // Step 2: pin dropped — open the details form.
  function onPick(lat: number, lng: number) {
    setDraft({ lat, lng });
    setPicking(false);
    setShowForm(true);
  }

  async function submitReport() {
    if (!draft || !title || !photo) return flash(t('titlePhotoRequired'));
    setBusy(true);
    try {
      await post('/problems', { title, description: desc, photo, lat: draft.lat, lng: draft.lng });
      setShowForm(false);
      await load();
      flash(t('problemReported'));
    } catch (err: any) {
      flash(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function claim(id: string) {
    try {
      await post(`/problems/${id}/claim`);
      await load();
      flash(t('claimed'));
    } catch (err: any) {
      flash(err.message);
    }
  }

  function startResolve(id: string) {
    resolveTarget.current = id;
    resolveRef.current?.click();
  }

  async function onResolveFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const id = resolveTarget.current;
    e.target.value = '';
    if (!file || !id) return;
    if (!isAllowedImage(file)) return flash(t('invalidImageType'));
    try {
      const resolvePhoto = await fileToDataUrl(file);
      const r = await post(`/problems/${id}/resolve`, { resolvePhoto });
      setBalance(r.balance.points, r.balance.coins);
      await refresh();
      await load();
      flash(`+${r.earned.points} ⭐ +${r.earned.coins} 🪙`);
    } catch (err: any) {
      flash(err.message);
    }
  }

  const statusLabel = (s: Problem['status']) => t(`st_${s}`);

  return (
    <div>
      <Header title={t('problemMap')} />
      <input ref={resolveRef} type="file" accept={ACCEPT_IMAGE} capture="environment" className="hidden" onChange={onResolveFile} />

      {/* Fixed viewport-based height so Leaflet always has a real size. */}
      <div className="relative w-full" style={{ height: 'calc(100vh - 121px)' }}>
        <MapContainer center={[40.3777, 49.892]} zoom={12} className="h-full w-full" scrollWheelZoom zoomControl={false}>
          <InvalidateOnMount />
          <ZoomControl position="topright" />
          <SearchBox placeholder={t('mapSearchPlaceholder')} notFound={t('placeNotFound')} />
          <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {picking && <ClickCatcher onPick={onPick} />}
          {draft && <Marker position={[draft.lat, draft.lng]} />}
          {problems.map((p) => (
            <Marker key={p._id} position={[p.lat, p.lng]} icon={pinIcon(p.status)}>
              <Popup>
                <div className="w-48 space-y-1">
                  {p.photo && <img src={p.photo} alt="" className="h-24 w-full rounded object-cover" />}
                  <p className="font-bold">{p.title}</p>
                  {p.description && <p className="text-xs text-slate-600">{p.description}</p>}
                  <p className="text-xs">{statusLabel(p.status)}</p>
                  <p className="text-[10px] text-slate-400">{t('reporter')}: {p.reporter?.username}</p>
                  {p.resolvedBy && <p className="text-[10px] text-grove-600">{t('solver')}: {p.resolvedBy.username}</p>}
                  {p.status === 'open' && (
                    <button onClick={() => claim(p._id)} className="w-full rounded bg-yellow-500 py-1 text-xs font-bold text-white">
                      {t('claimIt')}
                    </button>
                  )}
                  {p.status === 'in_progress' && (
                    <button onClick={() => startResolve(p._id)} className="w-full rounded bg-grove-500 py-1 text-xs font-bold text-white">
                      {t('resolveWithPhoto')}
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Picking banner — tap the map to drop the pin. */}
        {picking && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[400] flex justify-center">
            <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white shadow-lg">
              {t('pickLocation')}
              <button onClick={() => setPicking(false)} className="font-bold text-slate-300">
                {t('cancel')}
              </button>
            </div>
          </div>
        )}

        {!picking && !showForm && (
          <button
            onClick={startReport}
            className="absolute bottom-4 right-4 z-[400] rounded-full bg-grove-500 px-5 py-3 font-bold text-white shadow-lg active:bg-grove-600"
          >
            ＋ {t('reportProblem')}
          </button>
        )}
      </div>

      {/* Report modal — centered overlay, aligned within the phone column. */}
      {showForm && (
        <div className="fixed inset-0 z-[600] flex items-end justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowForm(false)} />
          <div className="relative z-10 w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-grove-600">{t('pointPicked')}</p>
              <button onClick={startReport} className="text-xs font-semibold text-slate-500 underline">
                {t('pickLocation')}
              </button>
            </div>
            <input
              className="mb-2 w-full rounded-xl border px-3 py-2.5 outline-none focus:border-grove-500"
              placeholder={t('title')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="mb-2 w-full resize-none rounded-xl border px-3 py-2.5 outline-none focus:border-grove-500"
              placeholder={t('description')}
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
            {photo ? (
              <div className="relative mb-3">
                <img src={photo} alt="" className="max-h-40 w-full rounded-xl object-cover" />
                <button
                  onClick={() => setPhoto('')}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-sm font-bold text-white"
                >
                  ✕
                </button>
              </div>
            ) : (
              <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-grove-300 px-3 py-2.5 text-sm text-grove-600">
                📷 {t('addPhotoRequired')}
                <input
                  type="file"
                  accept={ACCEPT_IMAGE}
                  capture="environment"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    if (!isAllowedImage(f)) return flash(t('invalidImageType'));
                    setPhoto(await fileToDataUrl(f));
                  }}
                />
              </label>
            )}
            <div className="flex gap-2">
              <button onClick={() => setShowForm(false)} className="flex-1 rounded-xl border py-2.5 font-semibold">
                {t('cancel')}
              </button>
              <button
                onClick={submitReport}
                disabled={busy || !draft || !title || !photo}
                className="flex-1 rounded-xl bg-grove-500 py-2.5 font-bold text-white disabled:opacity-50"
              >
                {busy ? '...' : t('send')}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[700] -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2 text-sm font-bold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
