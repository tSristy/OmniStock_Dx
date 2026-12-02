// App-wide typography.
//   Plus Jakarta Sans -> headings and UI copy (default for every <Text>)
//   JetBrains Mono    -> SKUs, quantities, numbers: add the class `font-mono`
//
// React Native cannot pick a weight of a custom font from `fontWeight`; each weight is its own
// font family. So this wrapper reads the usual weight class (font-medium, font-bold ...) and swaps
// it for the matching family class (see tailwind.config.js `fontFamily`). Use <Text> and
// <TextInput> from here instead of from 'react-native'.
import React from 'react';
import { Text as RNText, TextInput as RNTextInput } from 'react-native';

const WEIGHT = /(^|\s)font-(medium|semibold|bold|extrabold|black)(?=\s|$)/g;
const MONO = /(^|\s)font-mono(?=\s|$)/g;
const MONO_BOLD = new Set(['bold', 'extrabold', 'black']);

// Full class names written out (never built from pieces) so Tailwind can find and generate them.
const SANS_FAMILY = {
  regular: 'font-jakarta',
  medium: 'font-jakarta-medium',
  semibold: 'font-jakarta-semibold',
  bold: 'font-jakarta-bold',
  extrabold: 'font-jakarta-extrabold',
  black: 'font-jakarta-extrabold', // Plus Jakarta tops out at 800
};
const MONO_FAMILY = { regular: 'font-mono', bold: 'font-mono-bold' };

export const withFont = (className = '', fallbackWeight = 'regular') => {
  const all = [...className.matchAll(WEIGHT)];
  const weight = all.length ? all[all.length - 1][2] : fallbackWeight; // last one wins
  const isMono = new RegExp(MONO.source).test(className);
  const clean = className.replace(WEIGHT, ' ').replace(MONO, ' ').replace(/\s+/g, ' ').trim();
  const family = isMono ? (MONO_BOLD.has(weight) ? MONO_FAMILY.bold : MONO_FAMILY.regular) : (SANS_FAMILY[weight] || SANS_FAMILY.regular);
  return `${clean} ${family}`.trim();
};

export const Text = (props) => <RNText {...props} className={withFont(props.className)} />;
export const TextInput = (props) => <RNTextInput {...props} className={withFont(props.className, 'medium')} />;
export default Text;
