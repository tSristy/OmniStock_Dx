import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Image,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Text } from '../components/AppText';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../components/Icon';
import { IconInput, Dropdown } from '../components/FormParts';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { press, warn } from '../haptics';
import { saveRemembered, loadRemembered, clearRemembered } from '../services/session';
import { colors } from '../theme';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const passwordRef = useRef(null);

  const [companies, setCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [companiesError, setCompaniesError] = useState(null);

  const [companyCode, setCompanyCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    setCompaniesError(null);
    try {
      const list = await api.getCompanies();
      setCompanies(list);
      if (list.length === 1) setCompanyCode(list[0].code);
    } catch (e) {
      setCompaniesError(e.message || 'Unable to load companies');
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  // Prefill the company and login code saved by "Remember me"
  useEffect(() => {
    loadRemembered().then((r) => {
      if (!r) return;
      setCompanyCode((c) => c || r.companyCode || '');
      setUsername((u) => u || r.username || '');
      setPassword((p) => p || r.password || '');
    });
  }, []);

  const submit = async () => {
    if (busy) return;
    if (!companyCode || !username.trim() || !password) {
      warn();
      setError('Select a company and enter your DMS code and password.');
      return;
    }
    press();
    setBusy(true);
    setError(null);
    try {
      await signIn({
        username: username.trim(),
        password,
        company_code: companyCode,
      });
      if (remember) saveRemembered({ companyCode, username: username.trim(), password });
      else clearRemembered();
    } catch (e) {
      warn();
      setError(e.message || 'Could not sign in. Check your credentials.');
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-brand-900">
      <StatusBar style="light" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {/* Top brand canvas */}
          <View
            style={{ paddingTop: insets.top + 20 }}
            className="px-6 pb-[76px] bg-brand-900 overflow-hidden"
          >
            {/* Subtle ring lines, top-right */}
            <View
              pointerEvents="none"
              className="absolute -right-14 -top-10 w-52 h-52 rounded-full border border-brand-500/25"
            />
            <View
              pointerEvents="none"
              className="absolute -right-4 -top-2 w-32 h-32 rounded-full border border-brand-500/15"
            />

            {/* Logo badge: frosted square with our DX mark + product name */}
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 rounded-xl bg-white/15 border border-white/20 items-center justify-center">
                <Image
                  source={require('../assets/dx-logo.png')}
                  style={{ width: 28, height: 21, tintColor: '#ffffff' }}
                  resizeMode="contain"
                />
              </View>
              <Text className="text-[13px] font-semibold text-brand-200">CMS</Text>
            </View>

            <Text className="text-[28px] leading-8 font-extrabold text-white tracking-tight mt-20">
              Partner Portal
            </Text>
            <Text className="text-[13px] leading-5 text-brand-200 mt-1.5 max-w-[260px]">
              Sign in to manage stock, browse pricing, and submit orders.
            </Text>
          </View>

          {/* Overlapping white sheet */}
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20) + 12 }}
            className="flex-1 bg-white rounded-t-[28px] -mt-2 px-6 pt-7 justify-between"
          >
            <View className="gap-4">
              {/* 1. Company first (shows name + code) */}
              <View>
                <Text className="text-xs font-semibold text-slate-700 mb-1.5">
                  Company
                </Text>
                <Dropdown
                  icon="building"
                  title="Select company"
                  placeholder={companiesLoading ? 'Loading companies...' : 'Choose your company'}
                  loading={companiesLoading}
                  value={companyCode}
                  onChange={(val) => {
                    setCompanyCode(val);
                    if (error) setError(null);
                  }}
                  options={companies.map((c) => ({
                    value: c.code,
                    label: c.name,
                  }))}
                />
                {companiesError ? (
                  <Pressable
                    onPress={loadCompanies}
                    className="mt-2 flex-row items-center justify-between bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
                  >
                    <Text className="text-xs text-rose-700 flex-1 pr-2" numberOfLines={2}>
                      {companiesError}
                    </Text>
                    <Text className="text-xs font-bold text-rose-700 underline">
                      Retry
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {/* 2. DMS code */}
              <View>
                <Text className="text-xs font-semibold text-slate-700 mb-1.5">
                  username
                </Text>
                <IconInput
                  icon="user"
                  placeholder="e.g. DIST-1042"
                  value={username}
                  editable={!busy}
                  onChangeText={(t) => {
                    setUsername(t);
                    if (error) setError(null);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username"
                  textContentType="username"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              </View>

              {/* 3. Password */}
              <View>
                <Text className="text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </Text>
                <IconInput
                  ref={passwordRef}
                  icon="lock"
                  placeholder="Enter password"
                  value={password}
                  editable={!busy}
                  onChangeText={(t) => {
                    setPassword(t);
                    if (error) setError(null);
                  }}
                  secureTextEntry={!showPw}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={submit}
                  right={
                    <Pressable
                      onPress={() => setShowPw((v) => !v)}
                      hitSlop={12}
                      className="w-10 h-10 items-center justify-center"
                    >
                      <Icon
                        name={showPw ? 'eye-slash' : 'eye'}
                        size={16}
                        color={colors.slate400}
                      />
                    </Pressable>
                  }
                />
              </View>

              {/* Remember me: keeps company, login code and password in secure storage */}
              <Pressable onPress={() => setRemember((v) => !v)} hitSlop={8} className="flex-row items-center gap-2.5 -mt-1">
                <View className={`h-5 w-5 rounded-md border items-center justify-center ${remember ? 'bg-slate-900 border-slate-900' : 'bg-white border-slate-300'}`}>
                  {remember ? <Icon name="check" size={11} color="#fff" /> : null}
                </View>
                <Text className="text-[13px] font-medium text-slate-600">Remember me</Text>
              </Pressable>

              {/* Inline validation / API error */}
              {error ? (
                <View className="flex-row items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  <Icon
                    name="circle-exclamation"
                    size={14}
                    color={colors.danger}
                    style={{ marginTop: 2 }}
                  />
                  <Text className="flex-1 text-xs font-medium text-rose-700 leading-4">
                    {error}
                  </Text>
                </View>
              ) : null}

              {/* Sign in button: unchanged from our version */}
              <Pressable
                onPress={submit}
                disabled={busy}
                className={`mt-1 h-[58px] bg-slate-900 rounded-full items-center justify-center active:opacity-80 ${busy ? 'opacity-70' : ''}`}
              >
                {busy ? <ActivityIndicator color="#fff" /> : <Text className="text-white text-[15px] font-medium">Sign in</Text>}
              </Pressable>
            </View>

            {/* Quiet footnote */}
            <Text className="text-[11px] text-slate-400 text-center mt-6 leading-4">
              Your session stays saved on this device until you sign out.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}