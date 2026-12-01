// Settings → Photo: the profile photo shown in the app (POST/DELETE /api/users/me/photo).
// It is separate from the verification selfie, so changing it never affects verification.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import axios from 'axios';
import { useUserAuth } from '../../../context/UserAuthContext';
import { API_BASE_URL } from '../../../api/config';
import { compressImage } from '../../../lib/compressImage';
import { toast } from '../../../lib/toast';
import { Button } from '../../products/ui';
import UserAvatar, { photoUrl, refreshAvatar } from '../../UserAvatar';

export default function SettingsEditUploadImage() {
  const { user, token, refreshUser } = useUserAuth();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(null);
  const input = useRef(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  const current = photoUrl(user);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) { toast.error('Choose a PNG, JPG, WebP or GIF image'); return; }
    const small = await compressImage(f, { max: 800 }).catch(() => f);
    if (small.size > 5 * 1024 * 1024) { toast.error('Photo must be 5 MB or smaller'); return; }
    setFile(small);
  };

  const done = async (msg) => {
    await refreshUser?.();
    refreshAvatar();
    window.dispatchEvent(new Event('avatarUpdated'));
    toast.success(msg);
  };

  const save = async () => {
    setBusy('save');
    try {
      const fd = new FormData();
      fd.append('image', file, file.name || 'photo.jpg');
      const { data } = await axios.post(`${API_BASE_URL}/users/me/photo`, fd, { headers: { Authorization: `Bearer ${token}` } });
      setFile(null);
      await done(data.message || 'Profile photo updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save your photo. Please try again.');
    } finally { setBusy(null); }
  };

  const remove = async () => {
    setBusy('remove');
    try {
      const { data } = await axios.delete(`${API_BASE_URL}/users/me/photo`, { headers: { Authorization: `Bearer ${token}` } });
      await done(data.message || 'Profile photo removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove your photo.');
    } finally { setBusy(null); }
  };

  return (
    <div className="flex flex-col items-center text-center gap-5 py-2">
      <div className="relative">
        {preview
          ? <img src={preview} alt="" className="w-32 h-32 rounded-full object-cover border border-white/10" />
          : <UserAvatar user={user} className="w-32 h-32 rounded-full border border-white/10" initialsClassName="flex items-center justify-center text-[36px] font-semibold text-white bg-[linear-gradient(135deg,var(--color-blue-400),var(--color-blue-700))]" />}
        <button type="button" data-no-busy onClick={() => input.current?.click()} aria-label="Choose a photo"
          className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-lg">
          <Camera className="w-4 h-4" />
        </button>
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={pick} />
      <div>
        <p className="text-[14px] font-semibold">{file ? 'Looks good?' : 'Profile photo'}</p>
        <p className="text-[12px] text-neutral-500 mt-0.5">{file ? 'Save to use this photo across the app.' : 'Shown in the app header and menus. PNG, JPG, WebP or GIF.'}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {file ? (
          <>
            <Button variant="secondary" disabled={!!busy} onClick={() => setFile(null)}>Cancel</Button>
            <Button busy={busy === 'save'} disabled={!!busy} onClick={save}><Upload className="w-3.5 h-3.5" />Save photo</Button>
          </>
        ) : (
          <>
            <Button onClick={() => input.current?.click()}><Camera className="w-3.5 h-3.5" />{current ? 'Change photo' : 'Upload photo'}</Button>
            {current && <Button variant="secondary" busy={busy === 'remove'} disabled={!!busy} onClick={remove}><Trash2 className="w-3.5 h-3.5" />Remove</Button>}
          </>
        )}
      </div>
    </div>
  );
}
