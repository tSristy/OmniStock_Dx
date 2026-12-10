import React, { useState } from 'react';
import { View, Pressable, ActivityIndicator } from 'react-native';
import { Text } from './AppText';
import { Label, IconInput } from './FormParts';
import Icon from './Icon';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { loadRemembered, saveRemembered } from '../services/session';
import { colors, cardShadow } from '../theme';
import { press, success, warn } from '../haptics';

const MIN_LENGTH = 6;

// Change password: old password, new password, confirm.
// GET /profile returns the current password, so the old one is checked here;
// the new one is sent to /updateProfile as `newPassword` together with the saved profile fields.
export default function ChangePassword({ profile, onChanged }) {
  const { notify } = useToast();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const clear = (k) => errors[k] && setErrors((e) => ({ ...e, [k]: undefined }));

  const validate = () => {
    const e = {};
    if (!oldPw) e.oldPw = 'Enter your current password';
    else if (profile.password != null && oldPw !== String(profile.password)) e.oldPw = 'Old password is incorrect';
    if (!newPw) e.newPw = 'Enter a new password';
    else if (newPw.length < MIN_LENGTH) e.newPw = `At least ${MIN_LENGTH} characters`;
    else if (newPw === oldPw) e.newPw = 'New password must be different from the old one';
    if (!confirmPw) e.confirmPw = 'Re-enter the new password';
    else if (confirmPw !== newPw) e.confirmPw = 'Passwords do not match';
    return e;
  };

  const submit = async () => {
    if (busy) return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { warn(); return; }
    press();
    setBusy(true);
    try {
      await api.updateProfile({
        bin: profile.bin || '',
        tin: profile.tin || '',
        contactNo: profile.contactNo || '',
        email: profile.email || '',
        address: profile.address || '',
        newPassword: newPw,
      });
      success();
      // keep the remembered login in step with the new password
      loadRemembered().then((r) => { if (r && r.password) saveRemembered({ ...r, password: newPw }); });
      setOldPw(''); setNewPw(''); setConfirmPw('');
      notify('Password changed.');
      onChanged && onChanged();
    } catch (err) {
      notify(err.message || 'Could not change the password.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const eye = (
    <Pressable onPress={() => setShow((v) => !v)} hitSlop={12} className="w-10 h-10 items-center justify-center">
      <Icon name={show ? 'eye-slash' : 'eye'} size={16} color={colors.slate400} />
    </Pressable>
  );
  const err = (k) => (errors[k] ? <Text className="text-rose-600 text-xs font-semibold mt-2 px-1">{errors[k]}</Text> : null);

  return (
    <>
      <View style={cardShadow} className="bg-white rounded-[28px] border border-slate-100 p-5 mb-4">
        <View className="flex-row items-center gap-3 mb-5">
          <View className="h-10 w-10 rounded-xl bg-brand-50 items-center justify-center">
            <Icon name="lock" size={15} color={colors.brand600} />
          </View>
          <View className="flex-1">
            <Text className="text-slate-900 font-black text-[15px]">Change password</Text>
            <Text className="text-slate-400 text-xs mt-0.5">Use at least {MIN_LENGTH} characters</Text>
          </View>
        </View>

        <View className="gap-5">
          <View>
            <Label>Old password</Label>
            <IconInput icon="lock" placeholder="Current password" secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" value={oldPw} onChangeText={(t) => { setOldPw(t); clear('oldPw'); }} error={errors.oldPw} right={eye} />
            {err('oldPw')}
          </View>
          <View>
            <Label>New password</Label>
            <IconInput icon="key" placeholder="New password" secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" value={newPw} onChangeText={(t) => { setNewPw(t); clear('newPw'); }} error={errors.newPw} />
            {err('newPw')}
          </View>
          <View>
            <Label>Confirm new password</Label>
            <IconInput icon="key" placeholder="Re-enter new password" secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" value={confirmPw} onChangeText={(t) => { setConfirmPw(t); clear('confirmPw'); }} error={errors.confirmPw} />
            {err('confirmPw')}
          </View>
        </View>
      </View>

      <Pressable
        onPress={submit}
        disabled={busy}
        className={`py-5 bg-brand-600 rounded-3xl flex-row items-center justify-center gap-3 active:bg-brand-700 ${busy ? 'opacity-40' : ''}`}
      >
        {busy ? <ActivityIndicator color="#fff" /> : <Icon name="key" size={14} color="#fff" />}
        <Text className="text-white font-black text-sm uppercase tracking-[2px]">{busy ? 'Saving…' : 'Change password'}</Text>
      </Pressable>
    </>
  );
}