import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../components/AppText';
import { Screen, PageHeader, EmptyState, LoadingBlock, ErrorBlock } from '../components/Screen';
import Segmented from '../components/Segmented';
import { statusLabel } from '../components/StatusBadge';
import OrderCard from '../components/OrderCard';
import OrderDetailSheet from '../components/OrderDetailSheet';
import { useApi } from '../hooks/useApi';
import api from '../services/api';
import { cur } from '../theme';

// The four statuses the backend sends for a sales order, in lifecycle order.
const ORDER_STATUSES = [
  'SLS_REQUISITION_MASTER_OPEN',
  'SLS_REQUISITION_MASTER_APRVD',
  // 'SLS_REQUISITION_MASTER_ClOSE',
  'SLS_REQUISITION_MASTER_DLVD',
];

export default function OrdersScreen() {
  const [selected, setSelected] = useState(null);
  const orders = useApi(() => api.getOrders());

  const [filter, setFilter] = useState('all');
  const all = orders.data || [];
  const segments = [{ value: 'all', label: 'All', count: all.length }].concat(
    ORDER_STATUSES.map((k) => ({ value: k, label: statusLabel(k), count: all.filter((o) => o.status === k).length }))
  );
  const list = filter === 'all' ? all : all.filter((o) => o.status === filter);
  const total = list.reduce((s, o) => s + o.totalPrice, 0);

  return (
    <>
      <Screen onRefresh={orders.refresh} refreshing={orders.refreshing}>
        <PageHeader kicker="Track status and courier" title="Sales Orders" />
        <View className="px-6">
          <View className="mb-5"><Segmented options={segments} value={filter} onChange={setFilter} /></View>
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-sm font-black text-slate-900 uppercase tracking-[1.5px]">{list.length} order{list.length === 1 ? '' : 's'}</Text>
            <Text className="text-[10px] font-bold text-slate-400">Value: {cur(total)}</Text>
          </View>

          {orders.loading && !orders.data ? <LoadingBlock /> : orders.error && !orders.data ? (
            <ErrorBlock message={orders.error} onRetry={orders.reload} />
          ) : list.length ? (
            list.map((o) => <OrderCard key={o.id} order={o} onPress={setSelected} />)
          ) : (
            <EmptyState icon="receipt" text="No orders found" />
          )}
        </View>
      </Screen>
      <OrderDetailSheet order={selected} onClose={() => setSelected(null)} />
    </>
  );
}