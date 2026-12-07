import React from 'react';
import { View } from 'react-native';
import { Text } from './AppText';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from './Icon';
import { colors, bigShadow, cur } from '../theme';

// Incentive is calculated by the backend; this only displays it.
// Two metrics share one baseline: Earned so far (left) and Opportunity (right).
// The progress bar appears only when the backend sends a target.
//
// incentive = { period, earned, opportunity, target, note }
// (sales_target is still accepted as an alias of target)
const IncentiveCard = ({ incentive }) => {
  const { period, earned = 0, opportunity = 0, note } = incentive;
  const target = Number(incentive.target ?? incentive.sales_target) || 0;
  const hasTarget = target > 0;
  const pct = hasTarget ? Math.min(100, Math.round((Number(earned) / target) * 100)) : 0;

  return (
    <LinearGradient
      colors={[colors.brand500, colors.brand700, colors.brand900]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ padding: 24, borderRadius: 24 }, bigShadow(colors.brand600)]}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between mb-6">
        <View className="flex-row items-center gap-2.5">
          <View className="w-10 h-10 rounded-xl bg-white/20 items-center justify-center">
            <Icon name="award" size={18} color="#fff" />
          </View>
          <View>
            <Text className="text-lg font-bold text-white">Incentive</Text>
            <Text className="text-[10px] font-bold uppercase tracking-[1.5px] text-brand-200">{period}</Text>
          </View>
        </View>
        {hasTarget ? (
          <View className="px-2.5 py-1 rounded-full bg-white/15">
            <Text className="text-[11px] font-bold text-white">{pct}% achieved</Text>
          </View>
        ) : null}
      </View>

      {/* Earned vs Opportunity, same scale and baseline */}
      <View className="flex-row items-end justify-between mb-6">
        <View className="flex-1 pr-3">
          <Text className="text-[10px] font-bold tracking-[1.5px] uppercase text-brand-100">Earned so far</Text>
          <Text className="text-4xl font-black text-white mt-1" numberOfLines={1} adjustsFontSizeToFit>{cur(earned)}</Text>
        </View>

        <View className="w-[1px] h-14 bg-white/15 mx-2" />

        <View className="flex-1 pl-3 items-end">
          <Text className="text-[10px] font-bold tracking-[1.5px] uppercase text-brand-100">Opportunity</Text>
          <Text className="text-4xl font-black text-white mt-1" numberOfLines={1} adjustsFontSizeToFit>{cur(opportunity)}</Text>
        </View>
      </View>

      {/* Progress */}
      {hasTarget ? (
        <View>
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xs font-bold text-brand-100">{cur(earned)} of {cur(target)} target</Text>
            <Text className="text-xs font-black text-white">{pct}%</Text>
          </View>
          <View className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
            <View className="h-full rounded-full bg-white" style={{ width: `${Math.max(pct, Number(earned) > 0 ? 4 : 0)}%` }} />
          </View>
        </View>
      ) : null}

      {note ? <Text className="text-[11px] text-brand-200 mt-3">{note}</Text> : null}
    </LinearGradient>
  );
};

export default IncentiveCard;