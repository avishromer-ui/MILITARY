import React, { useEffect, useState, useMemo } from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { Text, Surface, Button, TextInput, Snackbar, FAB, Menu } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { LoadingScreen } from '../../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../../components/shared/EmptyState';
import { useAuthStore } from '../../../../lib/store/useAuthStore';
import { useAssignmentStore } from '../../../../lib/store/useAssignmentStore';
import {
  toISODateStr,
  getCurrentWeekDays,
  formatDateHe,
  parseISO,
} from '../../../../lib/utils/dateHe';
import { t } from '../../../../i18n/he';
import type { User, Availability } from '../../../../lib/types';

export default function AvailabilityScreen() {
  const { user } = useAuthStore();
  const {
    soldiers,
    availability,
    fetchSoldiers,
    fetchAvailability,
    setUnavailable,
    removeUnavailable,
    isLoading,
    error,
    clearError,
  } = useAssignmentStore();

  const [snackMsg, setSnackMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedSoldier, setSelectedSoldier] = useState<User | null>(null);
  const [selectedDate, setSelectedDate] = useState(toISODateStr(new Date()));
  const [reason, setReason] = useState('');
  const [soldierMenuVisible, setSoldierMenuVisible] = useState(false);

  const today = useMemo(() => new Date(), []);
  const weekDays = useMemo(() => getCurrentWeekDays(today), [today]);
  const weekStart = useMemo(() => toISODateStr(weekDays[0]), [weekDays]);
  const weekEnd = useMemo(() => toISODateStr(weekDays[weekDays.length - 1]), [weekDays]);

  const loadData = async () => {
    await Promise.all([fetchSoldiers(), fetchAvailability(weekStart, weekEnd)]);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = async () => {
    if (!selectedSoldier || !user) return;
    await setUnavailable({
      soldier_id: selectedSoldier.id,
      unavailable_date: selectedDate,
      reason: reason || undefined,
      set_by: user.id,
    });
    if (!error) {
      setSnackMsg(t.availabilitySet);
      setShowForm(false);
      setReason('');
      setSelectedSoldier(null);
    }
  };

  const handleRemove = async (av: Availability) => {
    await removeUnavailable(av.id);
    if (!error) setSnackMsg(t.availabilityRemoved);
  };

  if (isLoading && availability.length === 0) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN', 'COMMANDER']}>
      <View style={styles.container}>
        {showForm && (
          <Surface style={styles.formCard} elevation={2}>
            <Text variant="titleSmall" style={styles.formTitle}>{t.markUnavailable}</Text>

            <Text variant="labelSmall" style={styles.label}>{t.personalId}</Text>
            <Menu
              visible={soldierMenuVisible}
              onDismiss={() => setSoldierMenuVisible(false)}
              anchor={
                <Button mode="outlined" onPress={() => setSoldierMenuVisible(true)} style={styles.selectBtn}>
                  {selectedSoldier?.full_name ?? 'בחר חייל'}
                </Button>
              }
            >
              {soldiers.map((s) => (
                <Menu.Item
                  key={s.id}
                  title={s.full_name}
                  onPress={() => { setSelectedSoldier(s); setSoldierMenuVisible(false); }}
                />
              ))}
            </Menu>

            <TextInput
              label={t.unavailableDate}
              value={selectedDate}
              onChangeText={setSelectedDate}
              mode="outlined"
              style={styles.input}
              placeholder="YYYY-MM-DD"
              textAlign="right"
            />

            <TextInput
              label={t.reason}
              value={reason}
              onChangeText={setReason}
              mode="outlined"
              style={styles.input}
              placeholder={t.reasonPlaceholder}
              textAlign="right"
            />

            <View style={styles.formButtons}>
              <Button mode="contained" onPress={handleAdd} disabled={!selectedSoldier}>
                {t.save}
              </Button>
              <Button mode="outlined" onPress={() => setShowForm(false)}>
                {t.cancel}
              </Button>
            </View>
          </Surface>
        )}

        <FlatList
          data={availability}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => (
            <AvailabilityRow av={item} onRemove={() => handleRemove(item)} />
          )}
          ListEmptyComponent={
            <EmptyState message={t.noUnavailableDates} icon="calendar-check" />
          }
          contentContainerStyle={styles.list}
          onRefresh={loadData}
          refreshing={isLoading}
        />

        {!showForm && (
          <FAB
            icon="plus"
            style={styles.fab}
            onPress={() => setShowForm(true)}
            label={t.markUnavailable}
          />
        )}
      </View>

      <Snackbar visible={!!snackMsg} onDismiss={() => setSnackMsg('')} duration={3000}>
        {snackMsg}
      </Snackbar>
      <Snackbar visible={!!error} onDismiss={clearError} duration={4000} style={styles.errorSnack}>
        {error}
      </Snackbar>
    </RoleGuard>
  );
}

function AvailabilityRow({ av, onRemove }: { av: Availability; onRemove: () => void }) {
  return (
    <Surface style={styles.card} elevation={1}>
      <View style={styles.cardContent}>
        <View style={styles.cardInfo}>
          <Text variant="titleSmall" style={styles.soldierName}>
            {av.soldier?.full_name ?? av.soldier_id}
          </Text>
          <Text variant="bodySmall" style={styles.dateText}>
            {formatDateHe(parseISO(av.unavailable_date))}
          </Text>
          {av.reason && (
            <Text variant="bodySmall" style={styles.reason}>{av.reason}</Text>
          )}
        </View>
        <Button compact mode="text" textColor="#d32f2f" onPress={onRemove}>
          {t.delete}
        </Button>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  formCard: { margin: 12, borderRadius: 12, padding: 16, backgroundColor: '#fff', gap: 8 },
  formTitle: { textAlign: 'right', fontWeight: '700', color: '#1a237e', marginBottom: 8 },
  label: { textAlign: 'right', color: '#555' },
  selectBtn: { marginBottom: 4 },
  input: { textAlign: 'right' },
  formButtons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  list: { padding: 12, paddingBottom: 100 },
  card: { borderRadius: 10, padding: 12, marginBottom: 8, backgroundColor: '#fff' },
  cardContent: { flexDirection: 'row', alignItems: 'center' },
  cardInfo: { flex: 1 },
  soldierName: { textAlign: 'right', fontWeight: '600' },
  dateText: { textAlign: 'right', color: '#555' },
  reason: { textAlign: 'right', color: '#888' },
  fab: { position: 'absolute', bottom: 16, left: 16, backgroundColor: '#1a237e' },
  errorSnack: { backgroundColor: '#d32f2f' },
});
