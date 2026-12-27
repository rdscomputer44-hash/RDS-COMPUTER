import { useCallback, useEffect, useState } from 'react';
import { useAuth as useClerkAuth } from '@clerk/react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Headphones,
  ImagePlus,
  Pencil,
  Save,
  Trash2,
  UserCircle,
  X,
} from 'lucide-react';
import { RdsBrandLoader } from '../components/RdsLoader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusinessProfile } from '../context/BusinessProfileContext.jsx';
import api, { getErrorMessage } from '../services/api.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const emptySettings = {
  adminName: '',
  profilePictureUrl: '',
  profilePicturePublicId: '',
  mobileNumber: '',
  alternateMobileNumber: '',
  whatsappNumber: '',
  designation: '',
  storeName: '',
  storeLogoUrl: '',
  storeLogoPublicId: '',
  businessTagline: '',
  businessDescription: '',
  businessAddress: '',
  landmark: '',
  city: '',
  state: '',
  pinCode: '',
  country: '',
  gstNumber: '',
  businessRegistrationNumber: '',
  supportPhone: '',
  whatsappSupportNumber: '',
  supportEmail: '',
  openingTime: '',
  closingTime: '',
  weeklyHoliday: '',
  googleMapsUrl: '',
  websiteUrl: '',
};

function validateClient(form) {
  const phoneFields = [
    ['mobileNumber', 'mobile number'],
    ['alternateMobileNumber', 'alternate phone number'],
    ['whatsappNumber', 'WhatsApp number'],
    ['supportPhone', 'customer support phone'],
    ['whatsappSupportNumber', 'WhatsApp support number'],
  ];
  for (const [key, label] of phoneFields) {
    const val = form[key].trim();
    if (val) {
      const digits = val.replace(/\D/g, '');
      if (!/^[+\d][\d\s()-]{6,23}$/.test(val) || digits.length < 7 || digits.length > 15) {
        return `Enter a valid ${label}.`;
      }
    }
  }
  if (form.supportEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.supportEmail.trim())) {
    return 'Enter a valid support email.';
  }
  if (form.pinCode.trim() && !/^\d{6}$/.test(form.pinCode.trim())) {
    return 'Enter a valid 6-digit PIN code.';
  }
  if (
    form.gstNumber.trim() &&
    !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
      form.gstNumber.trim().toUpperCase()
    )
  ) {
    return 'Enter a valid 15-character GST number.';
  }
  if (form.googleMapsUrl.trim() && !/^https?:\/\/.+/i.test(form.googleMapsUrl.trim())) {
    return 'Google Maps location URL must start with http:// or https://.';
  }
  if (form.websiteUrl.trim() && !/^https?:\/\/.+/i.test(form.websiteUrl.trim())) {
    return 'Store website URL must start with http:// or https://.';
  }
  return '';
}

function InputField({ label, value, onChange, disabled, type = 'text', placeholder = '', maxLength }) {
  return (
    <label className="block text-xs font-semibold text-slate-300">
      {label}
      <input
        type={type}
        value={value}
        disabled={disabled}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-400/60 disabled:cursor-default disabled:border-white/[0.06] disabled:bg-[#050a18]/60 disabled:text-slate-300"
      />
    </label>
  );
}

export default function AdminProfilePage() {
  const { getToken, isLoaded } = useClerkAuth();
  const { admin } = useAuth();
  const { refreshBusinessProfile } = useBusinessProfile();

  const [savedSettings, setSavedSettings] = useState(emptySettings);
  const [form, setForm] = useState(emptySettings);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [pendingLogo, setPendingLogo] = useState(null);
  const [account, setAccount] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSettings = useCallback(async () => {
    if (!isLoaded) return;
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication session expired. Please sign in again.');
      const { data } = await api.get('/admin/settings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const next = { ...emptySettings, ...(data?.settings || {}) };
      setSavedSettings(next);
      setForm(next);
      setAccount(data?.account || null);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [getToken, isLoaded]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    return () => {
      if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
      if (pendingLogo?.previewUrl) URL.revokeObjectURL(pendingLogo.previewUrl);
    };
  }, [pendingPhoto, pendingLogo]);

  function setField(key, value) {
    setForm((curr) => ({ ...curr, [key]: value }));
    if (error) setError('');
    if (success) setSuccess('');
  }

  function handleSelectImage(event, kind) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Only JPEG, PNG, and WebP images are allowed.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image size must not exceed 5 MB.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    if (kind === 'photo') {
      if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
      setPendingPhoto({ file, previewUrl });
    } else {
      if (pendingLogo?.previewUrl) URL.revokeObjectURL(pendingLogo.previewUrl);
      setPendingLogo({ file, previewUrl });
    }
    if (!editing) setEditing(true);
    setError('');
    setSuccess('');
  }

  function handleRemoveImage(kind) {
    if (kind === 'photo') {
      if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
      setPendingPhoto(null);
      setForm((c) => ({ ...c, profilePictureUrl: '', profilePicturePublicId: '' }));
    } else {
      if (pendingLogo?.previewUrl) URL.revokeObjectURL(pendingLogo.previewUrl);
      setPendingLogo(null);
      setForm((c) => ({ ...c, storeLogoUrl: '', storeLogoPublicId: '' }));
    }
    if (!editing) setEditing(true);
  }

  async function uploadSingleFile(file, token) {
    const upload = new FormData();
    upload.append('images', file);
    const { data } = await api.post('/uploads', upload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const uploaded = data?.images?.[0];
    if (!uploaded?.url) throw new Error('Image upload did not return a URL.');
    return uploaded;
  }

  async function handleSave(event) {
    event.preventDefault();
    const clientError = validateClient(form);
    if (clientError) {
      setError(clientError);
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication session expired. Please sign in again.');

      const payload = { ...form };
      if (pendingPhoto?.file) {
        const uploaded = await uploadSingleFile(pendingPhoto.file, token);
        payload.profilePictureUrl = uploaded.url;
        payload.profilePicturePublicId = uploaded.publicId || '';
      }
      if (pendingLogo?.file) {
        const uploaded = await uploadSingleFile(pendingLogo.file, token);
        payload.storeLogoUrl = uploaded.url;
        payload.storeLogoPublicId = uploaded.publicId || '';
      }

      const { data } = await api.put('/admin/settings', payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
      if (pendingLogo?.previewUrl) URL.revokeObjectURL(pendingLogo.previewUrl);
      setPendingPhoto(null);
      setPendingLogo(null);

      const next = { ...emptySettings, ...(data?.settings || {}) };
      setSavedSettings(next);
      setForm(next);
      setEditing(false);
      await refreshBusinessProfile();
      setSuccess(data?.message || 'Profile and business settings saved.');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (pendingPhoto?.previewUrl) URL.revokeObjectURL(pendingPhoto.previewUrl);
    if (pendingLogo?.previewUrl) URL.revokeObjectURL(pendingLogo.previewUrl);
    setPendingPhoto(null);
    setPendingLogo(null);
    setForm(savedSettings);
    setEditing(false);
    setError('');
    setSuccess('');
  }

  if (loading) {
    return <RdsBrandLoader label="Loading My Profile..." />;
  }

  const verifiedEmail = account?.email || admin?.email || '';
  const photoPreview = pendingPhoto?.previewUrl || form.profilePictureUrl;
  const logoPreview = pendingLogo?.previewUrl || form.storeLogoUrl;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-400">
            Admin Account
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            My Profile
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Manage personal details, RDS COMPUTER business identity, customer support, and store hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!editing ? (
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setSuccess('');
              }}
              className="btn-primary-tech py-2.5 text-xs"
            >
              <Pencil size={15} />
              <span>Edit Profile</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={handleCancel}
                className="btn-ghost-tech py-2.5 text-xs"
              >
                <X size={15} />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                form="my-profile-form"
                disabled={saving}
                className="btn-primary-tech py-2.5 text-xs"
              >
                <Save size={15} />
                <span>{saving ? 'Saving…' : 'Save Changes'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      <form id="my-profile-form" onSubmit={handleSave} className="space-y-6">
        {/* 1. PERSONAL INFORMATION */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-3.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500/15 text-cyan-300">
              <UserCircle size={19} />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-white">Personal Information</h2>
              <p className="text-[11px] text-slate-400">Administrator identity and direct contact numbers</p>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap items-center gap-4">
            <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-white/15 bg-[#050a18]">
              {photoPreview ? (
                <img src={photoPreview} alt="Admin profile" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center text-slate-500">
                  <UserCircle size={30} />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-white">
                Profile Photo{' '}
                {pendingPhoto && (
                  <span className="ml-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] text-cyan-300">
                    Preview (unsaved)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20">
                  <ImagePlus size={14} />
                  <span>{photoPreview ? 'Replace Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={saving}
                    onChange={(e) => handleSelectImage(e, 'photo')}
                    className="hidden"
                  />
                </label>
                {photoPreview && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemoveImage('photo')}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500">JPEG, PNG or WebP · max 5 MB</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Admin Full Name"
              value={form.adminName}
              disabled={!editing}
              maxLength={80}
              placeholder="Enter admin full name"
              onChange={(v) => setField('adminName', v)}
            />

            <div className="block min-w-0 text-xs font-semibold text-slate-300">
              <span>Email Address (Verified Clerk Account)</span>
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050a18]/70 px-3.5 py-2.5 text-xs text-slate-300">
                <span className="truncate">{verifiedEmail || '—'}</span>
                <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  Read-only
                </span>
              </div>
            </div>

            <InputField
              label="Mobile Number"
              value={form.mobileNumber}
              disabled={!editing}
              maxLength={24}
              placeholder="Enter mobile number"
              onChange={(v) => setField('mobileNumber', v)}
            />
            <InputField
              label="WhatsApp Number"
              value={form.whatsappNumber}
              disabled={!editing}
              maxLength={24}
              placeholder="Enter WhatsApp number"
              onChange={(v) => setField('whatsappNumber', v)}
            />
            <InputField
              label="Alternate Phone Number (Optional)"
              value={form.alternateMobileNumber}
              disabled={!editing}
              maxLength={24}
              placeholder="Optional alternate phone"
              onChange={(v) => setField('alternateMobileNumber', v)}
            />
          </div>
        </section>

        {/* 2. BUSINESS INFORMATION */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-3.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <Building2 size={18} />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-white">Business Information</h2>
              <p className="text-[11px] text-slate-400">Store branding, description, location, and registration details</p>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap items-center gap-4">
            <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-white/15 bg-[#050a18]">
              {logoPreview ? (
                <img src={logoPreview} alt="Business logo" className="h-full w-full object-contain p-1.5" />
              ) : (
                <div className="grid h-full w-full place-items-center text-slate-500">
                  <Building2 size={28} />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-white">
                Business Logo{' '}
                {pendingLogo && (
                  <span className="ml-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] text-cyan-300">
                    Preview (unsaved)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20">
                  <ImagePlus size={14} />
                  <span>{logoPreview ? 'Replace Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={saving}
                    onChange={(e) => handleSelectImage(e, 'logo')}
                    className="hidden"
                  />
                </label>
                {logoPreview && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemoveImage('logo')}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500">JPEG, PNG or WebP · max 5 MB</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Store / Business Name"
              value={form.storeName}
              disabled={!editing}
              maxLength={120}
              placeholder="e.g. RDS COMPUTER"
              onChange={(v) => setField('storeName', v)}
            />
            <InputField
              label="Business Tagline"
              value={form.businessTagline}
              disabled={!editing}
              maxLength={140}
              placeholder="e.g. Powering Your Digital World"
              onChange={(v) => setField('businessTagline', v)}
            />
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300">
                Business Description
                <textarea
                  rows={3}
                  value={form.businessDescription}
                  disabled={!editing}
                  maxLength={1500}
                  placeholder="Describe your store, services, and specialties"
                  onChange={(e) => setField('businessDescription', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-400/60 disabled:cursor-default disabled:border-white/[0.06] disabled:bg-[#050a18]/60 disabled:text-slate-300"
                />
              </label>
            </div>
            <div className="sm:col-span-2">
              <InputField
                label="Full Business Address"
                value={form.businessAddress}
                disabled={!editing}
                maxLength={300}
                placeholder="Street, building, or shop address"
                onChange={(v) => setField('businessAddress', v)}
              />
            </div>
            <InputField
              label="Landmark"
              value={form.landmark}
              disabled={!editing}
              maxLength={140}
              placeholder="Nearby landmark"
              onChange={(v) => setField('landmark', v)}
            />
            <InputField
              label="City"
              value={form.city}
              disabled={!editing}
              maxLength={80}
              placeholder="City"
              onChange={(v) => setField('city', v)}
            />
            <InputField
              label="State"
              value={form.state}
              disabled={!editing}
              maxLength={80}
              placeholder="State"
              onChange={(v) => setField('state', v)}
            />
            <InputField
              label="PIN Code"
              value={form.pinCode}
              disabled={!editing}
              maxLength={12}
              placeholder="6-digit PIN code"
              onChange={(v) => setField('pinCode', v)}
            />
            <InputField
              label="Country"
              value={form.country}
              disabled={!editing}
              maxLength={80}
              placeholder="Country"
              onChange={(v) => setField('country', v)}
            />
            <InputField
              label="GST Number (Optional)"
              value={form.gstNumber}
              disabled={!editing}
              maxLength={20}
              placeholder="15-character GSTIN"
              onChange={(v) => setField('gstNumber', v.toUpperCase())}
            />
            <div className="sm:col-span-2">
              <InputField
                label="Business Registration Number (Optional)"
                value={form.businessRegistrationNumber}
                disabled={!editing}
                maxLength={60}
                placeholder="Optional registration / Udyam number"
                onChange={(v) => setField('businessRegistrationNumber', v)}
              />
            </div>
          </div>
        </section>

        {/* 3. CONTACT INFORMATION */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-3.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <Headphones size={18} />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-white">Contact Information</h2>
              <p className="text-[11px] text-slate-400">Customer support numbers, map location, and website</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Customer Support Phone"
              value={form.supportPhone}
              disabled={!editing}
              maxLength={24}
              placeholder="Customer support phone"
              onChange={(v) => setField('supportPhone', v)}
            />
            <InputField
              label="WhatsApp Support Number"
              value={form.whatsappSupportNumber}
              disabled={!editing}
              maxLength={24}
              placeholder="WhatsApp support number"
              onChange={(v) => setField('whatsappSupportNumber', v)}
            />
            <InputField
              label="Support Email"
              type="email"
              value={form.supportEmail}
              disabled={!editing}
              maxLength={120}
              placeholder="Support email address"
              onChange={(v) => setField('supportEmail', v)}
            />
            <InputField
              label="Store Website URL (Optional)"
              type="url"
              value={form.websiteUrl}
              disabled={!editing}
              maxLength={500}
              placeholder="https://..."
              onChange={(v) => setField('websiteUrl', v)}
            />
            <div className="sm:col-span-2">
              <InputField
                label="Google Maps Location URL"
                type="url"
                value={form.googleMapsUrl}
                disabled={!editing}
                maxLength={500}
                placeholder="https://maps.google.com/..."
                onChange={(v) => setField('googleMapsUrl', v)}
              />
            </div>
          </div>
        </section>

        {/* 4. BUSINESS HOURS */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-3.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
              <Clock size={18} />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-white">Business Hours</h2>
              <p className="text-[11px] text-slate-400">Configure showroom opening, closing, and weekly holiday</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <InputField
              label="Opening Time"
              value={form.openingTime}
              disabled={!editing}
              maxLength={40}
              placeholder="e.g. 10:00 AM"
              onChange={(v) => setField('openingTime', v)}
            />
            <InputField
              label="Closing Time"
              value={form.closingTime}
              disabled={!editing}
              maxLength={40}
              placeholder="e.g. 08:30 PM"
              onChange={(v) => setField('closingTime', v)}
            />
            <InputField
              label="Weekly Holiday"
              value={form.weeklyHoliday}
              disabled={!editing}
              maxLength={40}
              placeholder="e.g. Sunday"
              onChange={(v) => setField('weeklyHoliday', v)}
            />
          </div>
        </section>

        {editing && (
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={handleCancel}
              className="btn-ghost-tech py-2.5 text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary-tech py-2.5 text-xs">
              <Save size={15} />
              <span>{saving ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
