import React, { useEffect, useState } from 'react';
import { REPORT_CATEGORIES } from '@shared/schemas';
import { compressImageToDataUrl } from '@/lib/api';
import { ArrowLeft, ArrowRight, CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';

interface ReportFormViewProps {
  mode: 'lost' | 'found';
  busy?: boolean;
  onSubmitReport: (payload: Record<string, unknown>) => Promise<boolean>;
}

const CAMPUS_ZONES = [
  { label: 'Select a campus zone preset (optional)', lat: undefined, lng: undefined },
  { label: 'Main Campus Library Courtyard', lat: 12.9714, lng: 77.5944 },
  { label: 'Main Campus Library (2nd Floor Reading Wing)', lat: 12.9718, lng: 77.5948 },
  { label: 'Design Studio & Architecture Block', lat: 12.9735, lng: 77.5972 },
  { label: 'East Sports Complex Locker Hall', lat: 12.9825, lng: 77.6095 },
  { label: 'Main Cafeteria Plaza', lat: 12.9702, lng: 77.5931 },
];

interface DraftFields {
  name: string;
  category: string;
  description: string;
  color: string;
  brand: string;
  location: string;
  date: string;
  privateEvidence: string;
  handover: string;
  image: string;
  lat?: number;
  lng?: number;
}

const defaultLocalDate = () => {
  const d = new Date(Date.now() - 3_600_000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function ReportFormView({ mode, busy, onSubmitReport }: ReportFormViewProps) {
  const storageKey = `reclaim-public-draft-${mode}`;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [localError, setLocalError] = useState('');
  const [form, setForm] = useState<DraftFields>(() => {
    let restored: Partial<DraftFields> = {};
    try {
      restored = JSON.parse(sessionStorage.getItem(storageKey) || '{}') as Partial<DraftFields>;
    } catch {
      restored = {};
    }
    return {
      name: restored.name || '',
      category: restored.category || 'Backpack & Bags',
      description: restored.description || '',
      color: restored.color || '',
      brand: restored.brand || '',
      location: restored.location || '',
      date: restored.date || defaultLocalDate(),
      privateEvidence: '',
      handover: restored.handover || '',
      image: '',
      lat: restored.lat,
      lng: restored.lng,
    };
  });

  useEffect(() => {
    setStep(1);
    setLocalError('');
  }, [mode]);

  useEffect(() => {
    const { privateEvidence: _p, image: _i, ...publicOnly } = form;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(publicOnly));
    } catch {
      // Ignore storage quota errors
    }
  }, [form, storageKey]);

  const updateField = <K extends keyof DraftFields>(key: K, val: DraftFields[K]) => {
    setLocalError('');
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      updateField('image', dataUrl);
    } catch (err) {
      e.target.value = '';
      setLocalError((err as Error).message || 'Could not process photograph.');
    }
  };

  const validateStep = (targetStep: number): boolean => {
    if (targetStep === 1) {
      if (form.name.trim().length < 2) {
        setLocalError('Enter an item name (at least 2 characters).');
        return false;
      }
      if (form.description.trim().length < 5) {
        setLocalError('Provide a short public description (at least 5 characters).');
        return false;
      }
    }
    if (targetStep === 2) {
      if (form.location.trim().length < 2) {
        setLocalError('Provide an approximate area or campus zone.');
        return false;
      }
      if (!form.date || Number.isNaN(Date.parse(form.date))) {
        setLocalError('Select a valid date and time.');
        return false;
      }
      if (form.privateEvidence.trim().length < 3) {
        setLocalError('Provide private identifying evidence so ownership can be verified.');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      if (validateStep(step)) {
        setStep((s) => (s + 1) as 1 | 2 | 3);
      }
      return;
    }

    const payload: Record<string, unknown> = {
      type: mode,
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      color: form.color.trim(),
      brand: form.brand.trim(),
      location: form.location.trim(),
      date: new Date(form.date).toISOString(),
      privateEvidence: form.privateEvidence.trim(),
      handover: mode === 'found' ? form.handover.trim() : '',
      image: form.image || null,
    };
    if (typeof form.lat === 'number' && typeof form.lng === 'number') {
      payload.lat = form.lat;
      payload.lng = form.lng;
    }

    const ok = await onSubmitReport(payload);
    if (ok) {
      sessionStorage.removeItem(storageKey);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b-2 border-[#161616] pb-4">
        <span
          className="inline-block border border-[#161616] px-2.5 py-0.5 text-xs font-bold rc-mono"
          style={{
            backgroundColor: mode === 'lost' ? '#FF5722' : '#C6FF38',
            color: '#161616',
          }}
        >
          {mode === 'lost' ? 'INTAKE // LOST ITEM CASE' : 'INTAKE // FOUND ITEM REPORT'}
        </span>
        <h1 className="mt-2 text-3xl font-bold sm:text-5xl">
          {mode === 'lost' ? 'Open a Lost Item Case' : 'Report a Found Item'}
        </h1>
        <p className="mt-1.5 max-w-[60ch] text-sm text-[#4C4940]">
          {mode === 'lost'
            ? 'Share public appearance details and keep one distinguishing mark private for verification.'
            : 'Describe the item publicly without giving away the hidden proof only its true owner knows.'}
        </p>
      </div>

      <div className="rc-card grid grid-cols-1 overflow-hidden lg:grid-cols-12">
        {/* Left Step Sidebar */}
        <aside className="border-b-2 border-[#161616] bg-[#FFD600] p-6 lg:col-span-4 lg:border-b-0 lg:border-r-2">
          <div className="text-5xl font-bold rc-mono">0{step}</div>
          <ol className="mt-5 space-y-3 text-sm font-bold">
            {[
              'Item details & photograph',
              'Location, time & private clues',
              'Review & dispatch agents',
            ].map((label, idx) => {
              const num = idx + 1;
              const current = step === num;
              return (
                <li
                  key={label}
                  aria-current={current ? 'step' : undefined}
                  className={`flex items-center gap-2.5 border-2 border-[#161616] px-3 py-2 ${
                    current ? 'bg-[#FFFFFF] shadow-[3px_3px_0_#161616]' : 'bg-[#FFF8E7]/70'
                  }`}
                >
                  <span className="rc-mono text-xs">0{num}</span>
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-6 text-xs leading-relaxed text-[#161616]">
            Public draft text saves automatically in this tab. Private identifying clues and
            photographs stay in memory only until submitted.
          </p>
        </aside>

        {/* Right Form Panel */}
        <form onSubmit={handleSubmit} className="p-6 lg:col-span-8 space-y-5" noValidate>
          {localError && (
            <div
              role="alert"
              className="border-2 border-[#161616] bg-[#FF5722] px-4 py-3 text-sm font-bold text-[#161616]"
            >
              {localError}
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm font-bold">
                <span>Item name *</span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder={mode === 'lost' ? 'e.g., Navy canvas backpack' : 'e.g., Black matte headphones'}
                  className="rc-input"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-bold">
                <span>Category *</span>
                <select
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="rc-input"
                >
                  {REPORT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-sm font-bold sm:col-span-2">
                <span>Public description *</span>
                <textarea
                  required
                  rows={3}
                  maxLength={700}
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Describe visible colors, material, shape, pockets, or external accessories. Exclude secret marks."
                  className="rc-input min-h-[96px]"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-bold">
                <span>Primary color(s)</span>
                <input
                  type="text"
                  maxLength={60}
                  value={form.color}
                  onChange={(e) => updateField('color', e.target.value)}
                  placeholder="e.g., navy, ochre"
                  className="rc-input"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-bold">
                <span>Brand (if known)</span>
                <input
                  type="text"
                  maxLength={80}
                  value={form.brand}
                  onChange={(e) => updateField('brand', e.target.value)}
                  placeholder="e.g., Fjallraven, Sony"
                  className="rc-input"
                />
              </label>

              <div className="sm:col-span-2 space-y-2">
                <label className="block space-y-1.5 text-sm font-bold">
                  <span className="flex items-center gap-1.5">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    Item photograph (optional — JPEG, PNG, or WebP)
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="rc-input pt-2 text-xs"
                  />
                </label>
                <p className="text-xs text-[#4C4940]">
                  Images are automatically resized and stripped of EXIF GPS metadata before saving.
                </p>
                {form.image && (
                  <div className="flex items-center gap-4 border-2 border-[#161616] bg-[#FFF8E7] p-3">
                    <img
                      src={form.image}
                      alt="Selected item upload preview"
                      className="h-24 w-24 border border-[#161616] bg-[#FFFFFF] object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => updateField('image', '')}
                      className="rc-btn rc-btn-paper text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove photo
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm font-bold sm:col-span-2">
                <span>Campus / zone quick selector (sets approximate radar coordinates)</span>
                <select
                  onChange={(e) => {
                    const preset = CAMPUS_ZONES[Number(e.target.value)];
                    if (preset && preset.lat !== undefined && preset.lng !== undefined) {
                      setForm((prev) => ({
                        ...prev,
                        location: preset.label,
                        lat: preset.lat,
                        lng: preset.lng,
                      }));
                    }
                  }}
                  className="rc-input"
                  defaultValue="0"
                >
                  {CAMPUS_ZONES.map((z, idx) => (
                    <option key={z.label} value={idx}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-sm font-bold">
                <span>Approximate location *</span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="e.g., Central Library Cafe"
                  className="rc-input"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-bold">
                <span>Date and time *</span>
                <input
                  type="datetime-local"
                  required
                  value={form.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  className="rc-input"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-bold sm:col-span-2">
                <span>
                  {mode === 'lost'
                    ? 'Private identifying details (kept secret from public index) *'
                    : 'Protected identifying evidence (used by Verification Agent, never shown publicly) *'}
                </span>
                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={form.privateEvidence}
                  onChange={(e) => updateField('privateEvidence', e.target.value)}
                  placeholder="e.g., small brass crescent pin inside top pocket | green thread on right zipper"
                  className="rc-input min-h-[92px]"
                />
              </label>

              {mode === 'found' && (
                <label className="block space-y-1.5 text-sm font-bold sm:col-span-2">
                  <span>Safe public handover preferences</span>
                  <input
                    type="text"
                    maxLength={160}
                    value={form.handover}
                    onChange={(e) => updateField('handover', e.target.value)}
                    placeholder="e.g., Main Library Security Desk between 10 AM and 6 PM"
                    className="rc-input"
                  />
                </label>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="border-2 border-[#161616] bg-[#FFF8E7] p-4">
                <h2 className="text-lg font-bold">Confirm Case Summary</h2>
                <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold rc-mono text-[#4C4940]">ITEM NAME</dt>
                    <dd className="font-bold">{form.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold rc-mono text-[#4C4940]">CATEGORY</dt>
                    <dd className="font-bold">{form.category}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold rc-mono text-[#4C4940]">APPROXIMATE ZONE</dt>
                    <dd className="font-bold">{form.location}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold rc-mono text-[#4C4940]">TIMESTAMP</dt>
                    <dd className="font-bold">{form.date.replace('T', ' ')}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-bold rc-mono text-[#4C4940]">PUBLIC DESCRIPTION</dt>
                    <dd>{form.description}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-bold rc-mono text-[#B72D00]">PRIVATE EVIDENCE</dt>
                    <dd className="font-semibold">
                      Stored separately in protected evidence vault ({form.privateEvidence.length}{' '}
                      chars). Never exposed on Explore listings.
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#161616] pt-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                className="rc-btn rc-btn-paper"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={busy}
              className="rc-btn rc-btn-primary"
            >
              {step < 3 ? (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {busy ? 'Investigating...' : 'File Report & Run AI Agents'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
