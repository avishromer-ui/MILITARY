import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, Snackbar, HelperText } from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { LoadingScreen } from '../../../../components/shared/LoadingScreen';
import { useAuthStore } from '../../../../lib/store/useAuthStore';
import { useTaskStore } from '../../../../lib/store/useTaskStore';
import { t } from '../../../../i18n/he';

const schema = z.object({
  operational_start_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'פורמט: YYYY-MM-DD'),
});

type FormData = z.infer<typeof schema>;

export default function SettingsScreen() {
  const { user } = useAuthStore();
  const { unitSettings, fetchUnitSettings, saveUnitSettings, isLoading, error, clearError } =
    useTaskStore();
  const [snackMsg, setSnackMsg] = useState('');

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { operational_start_date: '' },
  });

  useEffect(() => {
    fetchUnitSettings();
  }, [fetchUnitSettings]);

  useEffect(() => {
    if (unitSettings) {
      reset({ operational_start_date: unitSettings.operational_start_date });
    }
  }, [unitSettings, reset]);

  const onSubmit = async (data: FormData) => {
    if (!user) return;
    await saveUnitSettings(data.operational_start_date, user.id);
    if (!error) setSnackMsg(t.settingsSaved);
  };

  if (isLoading && !unitSettings) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text variant="bodyMedium" style={styles.hint}>
          {t.operationalStartDateHelp}
        </Text>

        <Controller
          control={control}
          name="operational_start_date"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput
              label={t.operationalStartDate}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              mode="outlined"
              style={styles.input}
              placeholder="YYYY-MM-DD"
              keyboardType="numeric"
              textAlign="right"
              error={!!errors.operational_start_date}
            />
          )}
        />
        <HelperText type="error" visible={!!errors.operational_start_date}>
          {errors.operational_start_date?.message}
        </HelperText>

        <Text variant="bodySmall" style={styles.example}>
          דוגמה: {new Date().toISOString().slice(0, 10)}
        </Text>

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
        >
          {t.save}
        </Button>
      </ScrollView>

      <Snackbar visible={!!snackMsg} onDismiss={() => setSnackMsg('')} duration={3000}>
        {snackMsg}
      </Snackbar>
      <Snackbar
        visible={!!error}
        onDismiss={clearError}
        duration={4000}
        style={styles.errorSnack}
      >
        {error}
      </Snackbar>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, gap: 8 },
  hint: { textAlign: 'right', color: '#555', marginBottom: 8 },
  input: { textAlign: 'right' },
  example: { textAlign: 'right', color: '#888' },
  button: { marginTop: 12 },
  errorSnack: { backgroundColor: '#d32f2f' },
});
