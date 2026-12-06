import React, { useState, useEffect } from 'react';
import { View, Pressable, Alert, ActivityIndicator, Image, Linking } from 'react-native';
import { Text } from './AppText';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import BottomSheet from './BottomSheet';
import Icon from './Icon';
import { Label, IconInput, Dropdown, SheetHeader } from './FormParts';
import DateField from './DateField';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { colors, toDMY } from '../theme';
import { useAuth } from '../context/AuthContext';
import { tap, success, warn } from '../haptics';

const MAX_BYTES = 5 * 1024 * 1024;

const sizeText = (b) => (!b ? '' : b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const isImage = (f) => !!f && (String(f.mimeType || '').startsWith('image/') || /\.(jpe?g|png|heic|webp|gif)$/i.test(f.name || ''));

// One of three ways to attach a deposit copy
const Source = ({ icon, label, onPress }) => (
  <Pressable onPress={onPress} className="flex-1 items-center gap-2 bg-white border border-slate-200 rounded-2xl py-4 active:bg-slate-50">
    <View className="h-10 w-10 rounded-xl bg-brand-50 items-center justify-center">
      <Icon name={icon} size={16} color={colors.brand600} />
    </View>
    <Text className="text-xs font-bold text-slate-700">{label}</Text>
  </Pressable>
);

// Submit a bank deposit for approval. Banks come from the API.
const DepositForm = ({ visible, onClose, onDone }) => {
  const { notify } = useToast();
  const { user } = useAuth();
  const [banks, setBanks] = useState([]);
  const [banksLoading, setBanksLoading] = useState(false);
  const [narration, setNarration] = useState('');
  const [date, setDate] = useState(new Date());
  const [bankCode, setBankCode] = useState('');
  const [amount, setAmount] = useState('');
  const [file, setFile] = useState(null);
  const [chooser, setChooser] = useState(false); // shows Camera / Gallery / Files
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setBanksLoading(true);
    api.getBanks().then(setBanks).catch((e) => notify(e.message, 'error')).finally(() => setBanksLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const reset = () => { setNarration(''); setDate(new Date()); setBankCode(''); setAmount(''); setFile(null); setChooser(false); };

  // Accepts { uri, name, mimeType, size } from any of the three pickers
  const accept = (f) => {
    if (!f?.uri) { notify('Could not read that file. Try another one.', 'error'); return; }
    if (f.size && f.size > MAX_BYTES) {
      warn();
      Alert.alert('File too large', 'Max size is 5MB.');
      return;
    }
    setFile(f);
    setChooser(false);
  };

  const fromCamera = async () => {
    tap();
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera access needed', 'Allow camera access in Settings to take a photo of the deposit slip.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (res.canceled || !res.assets?.length) return;
      const a = res.assets[0];
      accept({ uri: a.uri, name: a.fileName || `deposit-${Date.now()}.jpg`, mimeType: a.mimeType || 'image/jpeg', size: a.fileSize });
    } catch (e) {
      notify('Camera is not available on this device.', 'error');
    }
  };

  const fromGallery = async () => {
    tap();
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (res.canceled || !res.assets?.length) return;
      const a = res.assets[0];
      accept({ uri: a.uri, name: a.fileName || `deposit-${Date.now()}.jpg`, mimeType: a.mimeType || 'image/jpeg', size: a.fileSize });
    } catch (e) {
      notify('Could not open your photos.', 'error');
    }
  };

  const fromFiles = async () => {
    tap();
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.length) return;
      const a = res.assets[0];
      accept({ uri: a.uri, name: a.name, mimeType: a.mimeType, size: a.size });
    } catch (e) {
      notify('Could not open your files.', 'error');
    }
  };

  const valid = narration.trim() && bankCode && parseFloat(amount) > 0;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      await api.createDeposit({
        depositDate: toDMY(date),
        narration: narration.trim(),
        debitHead: bankCode,
        totalAmount: parseFloat(amount),
        businessUnit: user?.businessUnit ?? '',
        customerCode: user?.customerCode,
        image: file,
      });
      success();
      reset();
      onClose();
      notify('Deposit submitted. Waiting for approval.');
      onDone && onDone();
    } catch (e) {
      notify(e.message || 'Could not submit the deposit.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <SheetHeader badge="Financial entry" title="New deposit" subtitle="Submit a bank deposit for approval." onClose={onClose} />

      <View className="gap-5">
        <View>
          <Label required>Narration</Label>
          <IconInput icon="pen" placeholder="e.g. Deposit for December orders" value={narration} onChangeText={setNarration} />
        </View>

        <View className="flex-row gap-4">
          <View className="flex-1">
            <Label>Deposit date</Label>
            <DateField value={date} onChange={setDate} />
          </View>
          <View className="flex-1">
            <Label required>Amount</Label>
            <IconInput icon="coins" keyboardType="decimal-pad" placeholder="0.00" value={amount} onChangeText={setAmount} />
          </View>
        </View>

        <View>
          <Label required>Bank account</Label>
          <Dropdown
            icon="building-columns"
            placeholder="Select bank account"
            title="Bank account"
            loading={banksLoading}
            value={bankCode}
            onChange={setBankCode}
            options={banks.map((b) => ({ value: b.accountHead, label: b.bankName, sub: `A/C ${b.accountNo}` }))}
          />
        </View>

        {/* Deposit copy: camera, gallery or any document; can be changed or removed */}
        <View>
          <Label>Deposit copy</Label>
          {file ? (
            <View className="flex-row items-center gap-3 bg-brand-50 border border-brand-200 rounded-2xl p-3">
              {isImage(file) ? (
                <Image source={{ uri: file.uri }} className="h-12 w-12 rounded-xl bg-slate-200" />
              ) : (
                <View className="h-12 w-12 rounded-xl bg-brand-600 items-center justify-center">
                  <Icon name="file-lines" size={18} color="#fff" />
                </View>
              )}
              <View className="flex-1">
                <Text className="text-sm font-bold text-brand-700" numberOfLines={1}>{file.name}</Text>
                <Text className="text-[11px] text-slate-500 font-medium mt-0.5">{sizeText(file.size) || 'Attached'}</Text>
              </View>
              <Pressable onPress={() => { tap(); setChooser((v) => !v); }} hitSlop={8} className="h-10 px-3 rounded-xl bg-white border border-brand-200 items-center justify-center active:opacity-70">
                <Text className="text-xs font-bold text-brand-700">Change</Text>
              </Pressable>
              <Pressable onPress={() => { tap(); setFile(null); setChooser(false); }} hitSlop={8} className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 items-center justify-center active:opacity-70">
                <Icon name="trash-can" size={14} color={colors.danger} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => { tap(); setChooser((v) => !v); }}
              className="flex-row items-center justify-center gap-3 border-2 border-dashed rounded-2xl py-5 px-4 bg-slate-50 border-slate-200 active:opacity-80"
            >
              <View className="h-10 w-10 rounded-xl bg-slate-200 items-center justify-center">
                <Icon name="paperclip" size={15} color={colors.slate500} />
              </View>
              <View className="shrink">
                <Text className="text-sm font-bold text-slate-600">Upload attachment</Text>
                <Text className="text-[10px] text-slate-400 font-medium">Camera, photos or any file • max 5MB</Text>
              </View>
            </Pressable>
          )}

          {chooser ? (
            <View className="flex-row gap-3 mt-3">
              <Source icon="camera" label="Camera" onPress={fromCamera} />
              <Source icon="image" label="Photos" onPress={fromGallery} />
              <Source icon="folder-open" label="Files" onPress={fromFiles} />
            </View>
          ) : null}
        </View>

        <Pressable
          onPress={submit}
          disabled={!valid || busy}
          className={`py-5 bg-slate-900 rounded-3xl flex-row items-center justify-center gap-3 mt-1 active:opacity-80 ${valid && !busy ? '' : 'opacity-40'}`}
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Icon name="circle-check" size={14} color="#fff" />}
          <Text className="text-white font-black text-sm uppercase tracking-[2px]">{busy ? 'Submitting…' : 'Submit deposit'}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
};

export default DepositForm;
