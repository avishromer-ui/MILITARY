import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet, TouchableOpacity } from 'react-native';
import {
  Text, TextInput, Button, Switch, Snackbar, HelperText, Divider, Checkbox,
} from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { LoadingScreen } from '../../../../components/shared/LoadingScreen';
import { useAuthStore } from '../../../../lib/store/useAuthStore';
import { useTaskStore } from '../../../../lib/store/useTaskStore';
import { supabase } from '../../../../lib/supabase';
import { t } from '../../../../i18n/he';
import type { Task } from '../../../../lib/types';

const taskTypeSchema = z.object({
  name: z.string().min(1, 'שם חובה'),
  description: z.string().optional(),
  default_soldiers_required: z.coerce.number().min(1),
  active: z.boolean(),
});

type TaskTypeForm = z.infer<typeof taskTypeSchema>;

const DAY_LABELS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

const shiftSchema = z.object({
  title: z.string().min(1),
  soldiers_required: z.coerce.number().min(1),
  shift_start_time: z.string().regex(/^\d{2}:\d{2}$/, 'פורמט: HH:MM'),
  shift_end_time: z.string().regex(/^\d{2}:\d{2}$/, 'פורמט: HH:MM'),
  valid_from: z.string(),
  valid_until: z.string().optional(),
});

type ShiftForm = z.infer<typeof shiftSchema>;

export default function TaskTypeFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { user } = useAuthStore();
  const { createTaskType, updateTaskType } = useTaskStore();

  const [isLoading, setIsLoading] = useState(!isNew);
  const [snackMsg, setSnackMsg] = useState('');
  const [error, setError] = useState('');
  const [shifts, setShifts] = useState<Task[]>([]);
  const [showShiftForm, setShowShiftForm] = useState(false);
  const [shiftActiveDays, setShiftActiveDays] = useState<boolean[]>(Array(7).fill(true));

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskTypeForm>({
    resolver: zodResolver(taskTypeSchema),
    defaultValues: { name: '', description: '', default_soldiers_required: 1, active: true },
  });

  const shiftForm = useForm<ShiftForm>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      title: '',
      soldiers_required: 1,
      shift_start_time: '06:00',
      shift_end_time: '14:00',
      valid_from: new Date().toISOString().slice(0, 10),
    },
  });

  const loadData = async () => {
    if (isNew || !id) return;
    const { data, error } = await supabase.from('task_types').select('*').eq('id', id).single();
    if (error) { setError(error.message); return; }
    if (data) reset(data as TaskTypeForm);

    const { data: shiftData } = await supabase.from('tasks').select('*').eq('task_type_id', id);
    setShifts((shiftData as Task[]) ?? []);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const onSaveTaskType = async (data: TaskTypeForm) => {
    try {
      if (isNew) {
        await createTaskType({ ...data, description: data.description ?? null });
        setSnackMsg(t.taskTypeCreated);
      } else {
        await updateTaskType(id!, { ...data, description: data.description ?? null });
        setSnackMsg(t.taskTypeUpdated);
      }
      setTimeout(() => router.back(), 1200);
    } catch (e: unknown) {
      setError((e as Error).message);
    }
  };

  const onAddShift = async (data: ShiftForm) => {
    if (!id) return;
    try {
      const { error } = await supabase.from('tasks').insert({
        ...data,
        task_type_id: id,
        active_days: shiftActiveDays,
        valid_until: data.valid_until || null,
        created_by: user?.id,
      });
      if (error) throw error;
      setSnackMsg(t.shiftCreated);
      setShowShiftForm(false);
      loadData();
    } catch (e: unknown) {
      setError((e as Error).message);
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text variant="titleMedium" style={styles.sectionTitle}>{t.editTaskType}</Text>

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput label={t.taskTypeName} value={value} onChangeText={onChange} onBlur={onBlur}
              mode="outlined" style={styles.input} textAlign="right" error={!!errors.name} />
          )}
        />
        <HelperText type="error" visible={!!errors.name}>{errors.name?.message}</HelperText>

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput label={t.taskTypeDesc} value={value ?? ''} onChangeText={onChange} onBlur={onBlur}
              mode="outlined" style={styles.input} textAlign="right" multiline />
          )}
        />

        <Controller
          control={control}
          name="default_soldiers_required"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput label={t.defaultSoldiersRequired} value={String(value)} onChangeText={onChange}
              onBlur={onBlur} mode="outlined" style={styles.input} keyboardType="numeric"
              textAlign="right" />
          )}
        />

        <View style={styles.switchRow}>
          <Text variant="bodyMedium">{t.taskTypeActive}</Text>
          <Controller
            control={control}
            name="active"
            render={({ field: { onChange, value } }) => <Switch value={value} onValueChange={onChange} />}
          />
        </View>

        <Button mode="contained" onPress={handleSubmit(onSaveTaskType)} loading={isSubmitting}
          disabled={isSubmitting || isNew} style={styles.button}>
          {t.save}
        </Button>
        {isNew && (
          <Text variant="bodySmall" style={styles.hint}>שמור קודם את סוג המשימה, לאחר מכן הוסף משמרות</Text>
        )}

        {!isNew && (
          <>
            <Divider style={styles.divider} />
            <View style={styles.shiftHeader}>
              <Text variant="titleMedium" style={styles.sectionTitle}>{t.shifts}</Text>
              <Button compact mode="text" onPress={() => setShowShiftForm((v) => !v)}>
                {showShiftForm ? t.cancel : t.newShift}
              </Button>
            </View>

            {showShiftForm && <ShiftFormSection form={shiftForm} activeDays={shiftActiveDays}
              setActiveDays={setShiftActiveDays} onSubmit={onAddShift} />}

            {shifts.map((shift) => (
              <View key={shift.id} style={styles.shiftCard}>
                <Text variant="bodyMedium" style={styles.shiftTitle}>{shift.title}</Text>
                <Text variant="bodySmall" style={styles.shiftTime}>
                  {shift.shift_start_time.slice(0, 5)} – {shift.shift_end_time.slice(0, 5)}
                </Text>
                <Text variant="bodySmall" style={styles.shiftSoldiers}>
                  {t.soldierCount}: {shift.soldiers_required}
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <Snackbar visible={!!snackMsg} onDismiss={() => setSnackMsg('')} duration={3000}>{snackMsg}</Snackbar>
      <Snackbar visible={!!error} onDismiss={() => setError('')} duration={4000} style={styles.errorSnack}>{error}</Snackbar>
    </RoleGuard>
  );
}

function ShiftFormSection({
  form, activeDays, setActiveDays, onSubmit,
}: {
  form: ReturnType<typeof useForm<ShiftForm>>;
  activeDays: boolean[];
  setActiveDays: React.Dispatch<React.SetStateAction<boolean[]>>;
  onSubmit: (data: ShiftForm) => void;
}) {
  const { control, handleSubmit, formState: { errors } } = form;
  const DAY_LABELS_ABBR = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

  return (
    <View style={styles.shiftFormCard}>
      <Controller control={control} name="title"
        render={({ field: { onChange, value, onBlur } }) => (
          <TextInput label={t.shiftTitle} value={value} onChangeText={onChange} onBlur={onBlur}
            mode="outlined" style={styles.input} textAlign="right" error={!!errors.title} />
        )} />

      <View style={styles.row}>
        <Controller control={control} name="shift_start_time"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput label={t.shiftStart} value={value} onChangeText={onChange} onBlur={onBlur}
              mode="outlined" style={[styles.input, styles.halfInput]} placeholder="06:00"
              error={!!errors.shift_start_time} />
          )} />
        <Controller control={control} name="shift_end_time"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput label={t.shiftEnd} value={value} onChangeText={onChange} onBlur={onBlur}
              mode="outlined" style={[styles.input, styles.halfInput]} placeholder="14:00"
              error={!!errors.shift_end_time} />
          )} />
      </View>

      <Controller control={control} name="soldiers_required"
        render={({ field: { onChange, value } }) => (
          <TextInput label={t.soldierCount} value={String(value)} onChangeText={onChange}
            mode="outlined" style={styles.input} keyboardType="numeric" textAlign="right" />
        )} />

      <Text variant="labelMedium" style={styles.label}>{t.activeDays}</Text>
      <View style={styles.daysRow}>
        {DAY_LABELS_ABBR.map((lbl, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.dayButton, activeDays[i] && styles.dayButtonActive]}
            onPress={() => setActiveDays((d) => d.map((v, idx) => (idx === i ? !v : v)))}
          >
            <Text style={[styles.dayText, activeDays[i] && styles.dayTextActive]}>{lbl}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Controller control={control} name="valid_from"
        render={({ field: { onChange, value } }) => (
          <TextInput label={t.validFrom} value={value} onChangeText={onChange}
            mode="outlined" style={styles.input} placeholder="YYYY-MM-DD" />
        )} />

      <Button mode="contained" onPress={handleSubmit(onSubmit)} style={styles.button}>{t.add}</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, gap: 4 },
  sectionTitle: { textAlign: 'right', fontWeight: '700', marginBottom: 8, color: '#1a237e' },
  input: { textAlign: 'right' },
  halfInput: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  button: { marginTop: 8 },
  hint: { textAlign: 'right', color: '#888', marginTop: 4 },
  divider: { marginVertical: 16 },
  shiftHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shiftFormCard: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 12, gap: 4 },
  shiftCard: {
    backgroundColor: '#fff', borderRadius: 8, padding: 10, marginBottom: 6,
    borderLeftWidth: 3, borderLeftColor: '#1a237e',
  },
  shiftTitle: { textAlign: 'right', fontWeight: '600' },
  shiftTime: { textAlign: 'right', color: '#666' },
  shiftSoldiers: { textAlign: 'right', color: '#888' },
  label: { textAlign: 'right', marginTop: 8, marginBottom: 4, color: '#333' },
  daysRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 8 },
  dayButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center' },
  dayButtonActive: { backgroundColor: '#1a237e', borderColor: '#1a237e' },
  dayText: { fontSize: 12, color: '#555' },
  dayTextActive: { color: '#fff', fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  errorSnack: { backgroundColor: '#d32f2f' },
});
