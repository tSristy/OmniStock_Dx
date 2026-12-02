import React, { memo, useState } from 'react';
import { View, Pressable } from 'react-native';
import { Text } from './AppText';
import Icon from './Icon';
import QtyStepper, { parseQty } from './QtyStepper';
import { cur, maxQty } from '../theme';
import { press } from '../haptics';

const getStockMeta = (available) => {
  if (available == null) {
    return { label: 'In stock', dot: 'bg-blue-600', fg: 'text-blue-700' };
  }
  if (available < 10) {
    return { label: `Low · ${available} left`, dot: 'bg-rose-600', fg: 'text-rose-700' };
  }
  if (available < 50) {
    return { label: `Med · ${available} avail`, dot: 'bg-amber-500', fg: 'text-amber-700' };
  }
  return { label: `${available} in stock`, dot: 'bg-blue-600', fg: 'text-blue-700' };
};

const ProductCard = memo(({ product, inCart = 0, onAdd }) => {
  const [qty, setQty] = useState('1');
  const n = parseQty(qty) || 0;
  const priced = product.unit_price > 0;
  const stock = getStockMeta(product.available);
  const lineTotal = n > 0 && priced ? cur(n * product.unit_price) : null;

  // Orderable = in stock and a quantity typed. (Price is NOT required: the backend
  // currently sends 0 for every price, and the server prices the order anyway.)
  const inStock = product.in_stock !== false;
  const canAdd = inStock && n > 0;

  return (
    <View className="bg-white rounded-2xl p-3.5 border border-slate-200/80 mb-2.5">
      {/* Tier 1: Unboxed metadata kicker + active cart indicator */}
      <View className="flex-row items-center justify-between mb-1.5">
        <Text
          className="flex-1 text-[11px] font-mono text-slate-500 pr-2"
          numberOfLines={1}
        >
          {product.brand} · {product.category} · {product.sku}
        </Text>

        {inCart > 0 ? (
          <Text className="text-[11px] font-bold text-brand-600">
            {inCart} in cart
          </Text>
        ) : null}
      </View>

      {/* Tier 2: Title + Right-aligned Price & Stock */}
      <View className="flex-row items-start justify-between gap-3 mb-3">
        <Text
          className="flex-1 text-[15px] leading-5 font-bold text-slate-900"
          numberOfLines={2}
        >
          {product.product_name}
        </Text>

        <View className="items-end">
          <Text
            className={`text-[16px] font-mono font-bold ${
              priced ? 'text-slate-900' : 'text-slate-400 text-xs'
            }`}
          >
            {priced ? cur(product.unit_price) : 'Price not set'}
          </Text>

          <Text className={`text-[11px] font-semibold mt-0.5 ${stock.fg}`}>
            {stock.label}
          </Text>
        </View>
      </View>

      {/* Tier 3: Unified 44px action strip (subtotal shown inside the button) */}
      <View className="flex-row items-center gap-2.5 pt-2.5 border-t border-slate-100">
        <QtyStepper
          compact
          value={qty}
          onChange={setQty}
          max={maxQty(product)}
          disabled={!inStock}
        />

        <Pressable
          disabled={!canAdd}
          onPress={() => {
            press();
            onAdd(product, qty, () => setQty('1'));
          }}
          className={`flex-1 h-11 rounded-xl flex-row items-center justify-center gap-1.5 ${
            canAdd ? 'bg-brand-600 active:bg-brand-700' : 'bg-slate-100'
          }`}
        >
          <Icon
            name={inCart > 0 ? 'plus' : 'cart-plus'}
            size={14}
            color={canAdd ? '#ffffff' : '#94a3b8'}
          />
          <Text
            className={`text-[13px] font-bold ${
              canAdd ? 'text-white' : 'text-slate-400'
            }`}
          >
            {!inStock ? 'Out of stock' : lineTotal ? `Add · ${lineTotal}` : 'Add to cart'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

export default ProductCard;
