'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Sprout, Trash2, Loader2, CheckCircle2, AlertTriangle, Home, Crosshair } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/FormField';
import { LgaSelect } from '@/components/ui/LgaSelect';
import { FarmDraft, FarmErrors, LatLng, LAND_TENURES, NIGERIAN_STATES } from '../shared/farmer-form.model';
import { useAddressVerification } from '../shared/useAddressVerification';
import { CropSelector } from './CropSelector';
import { PhotoUploadField } from '@/components/ui/PhotoUploadField';

const DynamicFarmMapper = dynamic(() => import('../farm-mapper/FarmMapper').then((m) => m.FarmMapper), { ssr: false });
const FarmMapper = memo(function FarmMapperWrapper(props: any) {
  return <DynamicFarmMapper {...props} />;
});

import { toStateOption } from '../shared/farmer-form.logic';
const parseLatLng = (lat: string, lng: string): LatLng | null => {
  const la = parseFloat(lat), ln = parseFloat(lng);
  return Number.isFinite(la) && Number.isFinite(ln) ? { lat: la, lng: ln } : null;
};

interface FarmDraftCardProps {
  farm: FarmDraft;
  index: number;
  canRemove: boolean;
  errors: FarmErrors;
  onChange: (uid: string, patch: Partial<FarmDraft>) => void;
  onToggleCrop: (uid: string, crop: string) => void;
  onRemove: (uid: string) => void;
  /** Side-by-side layout (map beside fields) for wide desktop panes; defaults to stacked. */
  wide?: boolean;
  /** The farmer's residential home address; enables a "Same as home address" one-tap copy when the
   *  plot happens to be at the farmer's home. Omitted (e.g. in the standalone mapper) = no button. */
  homeAddress?: { address?: string; state?: string; lga?: string };
}

/**
 * Editor for a single land plot. Memoised on its props: because the parent passes STABLE callbacks
 * and a per-plot `farm` object, only the plot the user is touching re-renders — the map and crop
 * grid of sibling plots stay put. All mutations flow up through `onChange(uid, patch)` so the plot
 * has no local state to drift out of sync.
 */
export const FarmDraftCard = memo(function FarmDraftCard({
  farm,
  index,
  canRemove,
  errors,
  onChange,
  onToggleCrop,
  onRemove,
  wide,
  homeAddress,
}: FarmDraftCardProps) {
  const canUseHome = !!(homeAddress && (homeAddress.state || homeAddress.lga || homeAddress.address));
  const applyHomeAddress = () =>
    onChange(farm.uid, {
      location: homeAddress?.address || farm.location,
      state: homeAddress?.state || farm.state,
      lga: homeAddress?.lga || farm.lga,
    });
  // Live GPS capture. The person filling this in is usually STANDING on the plot, so their device
  // knows the answer more precisely than any typed address a geocoder can resolve.
  const [gps, setGps] = useState<{ state: 'off' | 'locating' | 'live' | 'error'; message?: string }>({ state: 'off' });
  const [livePosition, setLivePosition] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const watchId = useRef<number | null>(null);
  // Guards the auto-pin to the FIRST fix. Pinning on every update would drag the plot around as the
  // worker walks it, and would fight anyone dropping boundary points by hand.
  const autoPinned = useRef(false);
  // Read inside the geolocation callback, which closes over its first render — a ref keeps it
  // looking at the CURRENT plot rather than at whatever was empty when tracking started.
  const farmRef = useRef(farm);
  farmRef.current = farm;

  // watchPosition, not getCurrentPosition: the worker walks the plot while registering the farmer,
  // so a single fix would freeze the dot at whatever point they first tapped. Started on demand
  // rather than on mount — a permission prompt nobody asked for gets refused, and a refusal is
  // sticky per origin.
  const startTracking = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGps({ state: 'error', message: 'This device cannot report a location.' });
      return;
    }
    setGps({ state: 'locating' });
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const next = { lat: latitude, lng: longitude, accuracy: Math.round(accuracy) };
        setLivePosition(next);
        // Pan only on the FIRST fix. Recentring on every update would fight the surveyor for
        // control of the map while they are trying to place points.
        setFocus((prev) => prev ?? { lat: latitude, lng: longitude });
        setGps({ state: 'live' });

        // Pin the plot here automatically — the worker is standing on it, so making them confirm
        // what the device already knows is a step for nothing. Bounded twice, because auto-writing
        // someone's data is only acceptable when it cannot destroy anything:
        //   · once per card (autoPinned), so walking the plot does not drag the pin along;
        //   · only when the plot has NO location yet — neither a coordinate nor a drawn boundary.
        // An address the worker typed, a pin they placed, or an outline they traced all outrank a
        // GPS reading, and silently overwriting any of them would lose deliberate work.
        const current = farmRef.current;
        const alreadyPlaced =
          (current.latitude && current.longitude) || (current.farmCoordinates?.length ?? 0) > 0;
        if (!autoPinned.current && !alreadyPlaced) {
          autoPinned.current = true;
          onChange(current.uid, {
            latitude: latitude.toString(),
            longitude: longitude.toString(),
          });
        }
      },
      (err) => {
        const message =
          err.code === err.PERMISSION_DENIED ? 'Location permission was refused. Allow it in your browser settings to track your position.'
          : err.code === err.POSITION_UNAVAILABLE ? 'No location fix available — try again outdoors.'
          : 'Timed out getting a location. Try again.';
        setGps({ state: 'error', message });
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };

  const stopTracking = () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setGps({ state: 'off' });
    setLivePosition(null);
  };

  // If this browser has ALREADY been granted location for this origin, start tracking without
  // making the worker press anything — the consent exists, so a second manual step is just friction
  // in a field. Only 'granted' auto-starts: 'prompt' would fire an unrequested permission dialog,
  // which tends to get refused, and a refusal is sticky per origin. The Permissions API is absent in
  // some browsers (Safari), where this silently does nothing and the button remains the way in.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    let cancelled = false;
    navigator.permissions.query({ name: 'geolocation' as PermissionName })
      .then((status) => { if (!cancelled && status.state === 'granted') startTracking(); })
      .catch(() => { /* unsupported — the button covers it */ });
    return () => { cancelled = true; };
    // Deliberately once per card: re-running on state changes would restart the watch mid-survey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A watch left running keeps the GPS radio alive and drains the battery of a phone that is out
  // in a field all day — releasing it when the card unmounts is not optional here.
  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  /** Pins THIS plot to where the surveyor is standing. Separate from tracking: seeing your position
   *  and declaring it to be the farm are different decisions. */
  const pinHere = () => {
    if (!livePosition) return;
    setFocus({ lat: livePosition.lat, lng: livePosition.lng });
    onChange(farm.uid, {
      latitude: livePosition.lat.toString(),
      longitude: livePosition.lng.toString(),
      // farmCoordinates left alone: a drawn boundary is more precise than one point, and throwing
      // it away silently would lose real work.
    });
  };

  const { status, result, error, verify } = useAddressVerification();
  // The point the map should pan to (set from a verified address; seeded from existing coords).
  const [focus, setFocus] = useState<LatLng | null>(() => parseLatLng(farm.latitude, farm.longitude));
  // Guards against re-querying the same address/state (e.g. after we auto-fill the state).
  const lastQuery = useRef('');

  const handleCoordinatesChange = useCallback((coords: LatLng[]) => {
    onChange(farm.uid, {
      farmCoordinates: coords,
      latitude: coords.length > 0 ? coords[0].lat.toString() : farm.latitude,
      longitude: coords.length > 0 ? coords[0].lng.toString() : farm.longitude,
    });
  }, [farm.uid, farm.latitude, farm.longitude, onChange]);

  const handleAreaCalculated = useCallback((areaHa: number) => {
    onChange(farm.uid, { farmSize: areaHa.toString() });
  }, [farm.uid, onChange]);

  // Auto-verify the address against OpenStreetMap, debounced so we honour the geocoder's rate limit
  // and don't fire on every keystroke. A match fills the plot's coordinates + LGA (and state, if
  // unset) from the external result and recenters the map — no "Verify" button needed.
  useEffect(() => {
    const loc = farm.location.trim();
    if (loc.length < 5) return;
    const key = `${loc}|${farm.state}`;
    if (key === lastQuery.current) return;

    const timer = setTimeout(async () => {
      const match = await verify(farm.location, { state: farm.state });
      if (!match) return;
      const finalState = farm.state || toStateOption(match.state) || farm.state;
      lastQuery.current = `${loc}|${finalState}`;
      setFocus({ lat: match.lat, lng: match.lng });
      onChange(farm.uid, {
        latitude: match.lat.toString(),
        longitude: match.lng.toString(),
        lga: match.lga ?? farm.lga,
        state: finalState,
      });
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farm.location, farm.state]);

  // Nominatim returns e.g. "Kaduna State" / "Federal Capital Territory" while our dropdown value is
  // "Kaduna" / "FCT"; normalise before comparing so we only warn on a genuine state mismatch.
  const normalizeState = (s: string) =>
    s.toLowerCase().replace(/\s*state$/, '').replace('federal capital territory', 'fct').trim();

  const stateMismatch =
    status === 'verified' && !!farm.state && !!result?.state &&
    normalizeState(result.state) !== normalizeState(farm.state);

  const addressField = (
    <Field
      label="Full Address / Location"
      required
      error={errors.location}
      hint="We verify the address automatically and fill in the state, LGA & map location."
    >
      {canUseHome && (
        <button
          type="button"
          onClick={applyHomeAddress}
          className="mb-2 inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary-strong hover:bg-primary/15 transition-colors"
        >
          <Home className="w-3 h-3" /> Same as home address
        </button>
      )}
      <div className="relative">
        <Input
          value={farm.location}
          onChange={(e) => onChange(farm.uid, { location: e.target.value })}
          placeholder="e.g. Sabon Gari, Zaria"
          error={!!errors.location}
        />
        {status === 'loading' && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 text-xs font-medium text-faint">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying…
          </span>
        )}
      </div>

      {status === 'verified' && result && (
        <div className={`mt-2 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${stateMismatch ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-primary-soft border-primary/25 text-primary-strong'}`}>
          {stateMismatch ? <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> : <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
          <div className="min-w-0">
            <p className="font-semibold truncate">{result.displayName}</p>
            <p className="mt-0.5">
              {result.lga ? <>LGA: <span className="font-semibold">{result.lga}</span> · </> : null}
              {result.state ? <>State: <span className="font-semibold">{result.state}</span></> : null}
            </p>
            {stateMismatch && <p className="mt-0.5 font-medium">Resolved state differs from the selected “{farm.state}”. Check the address or state.</p>}
          </div>
        </div>
      )}
      {status === 'not_found' && (
        <p className="mt-2 text-xs text-amber-600 font-medium">Couldn’t verify this address. Refine it or map the plot below.</p>
      )}
      {status === 'error' && (
        <p className="mt-2 text-xs text-rose-500 font-medium">Verification unavailable right now — {error}.</p>
      )}
    </Field>
  );

  const stateLgaGrid = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <Field label="State" required error={errors.state} hint="Auto-fills from the verified address.">
        {/* Changing the state clears the LGA so it can't be left as an LGA from a different state. */}
        <Select value={farm.state} onChange={(e) => onChange(farm.uid, { state: e.target.value, lga: '' })} error={!!errors.state}>
          <option value="">Select state...</option>
          {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </Field>
      <Field label="Local Govt. Area" required error={errors.lga} hint="Auto-fills from the verified address; or pick from the state's LGAs.">
        <LgaSelect state={farm.state} value={farm.lga} onChange={(lga) => onChange(farm.uid, { lga })} error={!!errors.lga} />
      </Field>
    </div>
  );

  const sizeTenureGrid = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <Field label="Farm Size (hectares)" required error={errors.farmSize}>
        <Input value={farm.farmSize} readOnly placeholder="Calculated from map..." className="bg-subtle cursor-not-allowed" error={!!errors.farmSize} />
      </Field>
      <Field label="Land Tenure">
        <Select value={farm.landTenure} onChange={(e) => onChange(farm.uid, { landTenure: e.target.value })}>
          <option value="">Select tenure type...</option>
          {LAND_TENURES.map((t) => <option key={t} value={t}>{t === 'Family' ? 'Family / Communal' : t}</option>)}
        </Select>
      </Field>
    </div>
  );

  const photoField = (
    <PhotoUploadField
      label="Farm Photo"
      kind="FARM_PHOTO"
      value={farm.farmPhoto}
      onChange={(key) => onChange(farm.uid, key ? { farmPhoto: key } : { farmPhoto: '', photoCoords: null })}
      onUploaded={(media) => onChange(farm.uid, {
        photoCoords: media.exifLat != null && media.exifLng != null ? { lat: media.exifLat, lng: media.exifLng } : null,
      })}
    />
  );

  const cropsField = <CropSelector selected={farm.crops} onToggle={(crop) => onToggleCrop(farm.uid, crop)} error={errors.crops} />;

  const mapField = (
    <Field label="Plot Boundary" hint="The map centres on your address — click to drop pins; the size is calculated automatically.">
      {/* Directly above the map, because that is where the blue dot appears. These lived beside the
          address field and were a section away from the thing they affect, so the map looked as if
          it simply had no location feature. */}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={gps.state === 'off' || gps.state === 'error' ? startTracking : stopTracking}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-2.5 py-1 text-[11px] font-semibold text-content hover:bg-line transition-colors"
        >
          {gps.state === 'locating'
            ? <><Loader2 className="w-3 h-3 animate-spin" /> Finding you…</>
            : gps.state === 'live'
              ? <><Crosshair className="w-3 h-3 text-primary" /> Stop showing my location</>
              : <><Crosshair className="w-3 h-3" /> Show my location on the map</>}
        </button>
        {gps.state === 'live' && livePosition && (
          <>
            <button
              type="button"
              onClick={pinHere}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary-strong hover:bg-primary/15 transition-colors"
            >
              {farm.latitude && farm.longitude ? 'Move pin to where I am' : 'Use this as the farm location'}
            </button>
            {/* A 500 m fix and a 5 m fix look identical at low zoom, and only one can identify a
                plot — so the number is stated rather than left to the halo alone. */}
            <span className="text-[11px] font-medium text-muted">accurate to ±{livePosition.accuracy} m</span>
          </>
        )}
      </div>
      {gps.state === 'error' && (
        <p role="alert" className="mb-2 text-[11px] font-medium text-critical">{gps.message}</p>
      )}
      <FarmMapper
        initialCoordinates={farm.farmCoordinates}
        focus={focus}
        onCoordinatesChange={handleCoordinatesChange}
        onAreaCalculated={handleAreaCalculated}
        farmPhotoUrl={farm.farmPhoto}
        externalPhotoCoords={farm.photoCoords ?? null}
        livePosition={livePosition}
        mapHeightClass={wide ? 'h-64 lg:h-[30rem]' : 'h-56 sm:h-64'}
      />
    </Field>
  );

  const header = (
    <div className="flex items-center justify-between">
      <span className="inline-flex items-center gap-2 text-sm font-bold text-primary-strong bg-primary-soft px-3 py-1.5 rounded-lg border border-primary/20">
        <Sprout className="w-4 h-4" />
        Farm {index + 1}
      </span>
      {canRemove && (
        <button
          type="button"
          onClick={() => onRemove(farm.uid)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-surface hover:bg-rose-50 px-3 py-1.5 rounded-lg border border-line hover:border-rose-200 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Remove
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-surface p-5 sm:p-6 rounded-2xl border border-line shadow-sm space-y-5">
      {header}
      {wide ? (
        // Desktop: fields on the left, map filling a column on the right — no vertical scroll.
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-5">
            {addressField}
            {stateLgaGrid}
            {sizeTenureGrid}
            {photoField}
            {cropsField}
          </div>
          {mapField}
        </div>
      ) : (
        // Stacked (mobile / add-farmer wizard): map sits between location and size.
        <>
          {addressField}
          {stateLgaGrid}
          {mapField}
          {sizeTenureGrid}
          {photoField}
          {cropsField}
        </>
      )}
    </div>
  );
});
