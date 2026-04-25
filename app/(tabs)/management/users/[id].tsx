import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button, SegmentedButtons, Switch, Snackbar, HelperText } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { LoadingScreen } from '../../../../components/shared/LoadingScreen';
import { supabase } from '../../../../lib/supabase';
import { t } from '../../../../i18n/he';
import type { User, UserRole } from '../../../../lib/types';

const schema = z.object({
  full_name: z.string().min(2, 'שם חובה'),
  personal_id: z.string().length(7, t.personalIdError).regex(/^\d{7}$/),
  role: z.enum(['ADMIN', 'COMMANDER', 'SOLDIER']),
  active: z.boolean(),
});

type FormData = z.infer<typeof schema>;

export default function UserFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';

  const [isLoading, setIsLoading] = useState(!isNew);
  const [snackMsg, setSnackMsg] = useState('');
  const [error, setError] = useState('');

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: '', personal_id: '', role: 'SOLDIER', active: true },
  });

  useEffect(() => {
    if (!isNew && id) {
      supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single()
        .then(({ data, error }) => {
          if (error) { setError(error.message); return; }
          if (data) reset(data as FormData);
          setIsLoading(false);
        });
    }
  }, [id, isNew, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      if (isNew) {
        const { error } = await supabase.from('users').insert(data);
        if (error) throw error;
        setSnackMsg(t.userCreated);
      } else {
        const { error } = await supabase.from('users').update(data).eq('id', id!);
        if (error) throw error;
        setSnackMsg(t.userUpdated);
      }
      setTimeout(() => router.back(), 1500);
    } catch (e: unknown) {
      setError((e as Error).message);
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Controller
          control={control}
          name="full_name"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput
              label={t.fullName}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              mode="outlined"
              style={styles.input}
              textAlign="right"
              error={!!errors.full_name}
            />
          )}
        />
        <HelperText type="error" visible={!!errors.full_name}>
          {errors.full_name?.message}
        </HelperText>

        <Controller
          control={control}
          name="personal_id"
          render={({ field: { onChange, value, onBlur } }) => (
            <TextInput
              label={t.personalId}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              mode="outlined"
              style={styles.input}
              keyboardType="numeric"
              maxLength={7}
              textAlign="right"
              error={!!errors.personal_id}
              editable={isNew}
            />
          )}
        />
        <HelperText type="error" visible={!!errors.personal_id}>
          {errors.personal_id?.message}
        </HelperText>

        <Text variant="labelLarge" style={styles.label}>{t.roleLabel}</Text>
        <Controller
          control={control}
          name="role"
          render={({ field: { onChange, value } }) => (
            <SegmentedButtons
              value={value}
              onValueChange={(v) => onChange(v as UserRole)}
              buttons={[
                { value: 'ADMIN', label: t.roleAdmin },
                { value: 'COMMANDER', label: t.roleCommander },
                { value: 'SOLDIER', label: t.roleSoldier },
              ]}
              style={styles.segment}
            />
          )}
        />

        <View style={styles.switchRow}>
          <Text variant="bodyMedium">{t.activeUser}</Text>
          <Controller
            control={control}
            name="active"
            render={({ field: { onChange, value } }) => (
              <Switch value={value} onValueChange={onChange} />
            )}
          />
        </View>

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
        >
          {t.save}
        </Button>

        <Button mode="outlined" onPress={() => router.back()} style={styles.button}>
          {t.cancel}
        </Button>
      </ScrollView>

      <Snackbar visible={!!snackMsg} onDismiss={() => setSnackMsg('')} duration={3000}>
        {snackMsg}
      </Snackbar>
      <Snackbar visible={!!error} onDismiss={() => setError('')} duration={4000} style={styles.errorSnack}>
        {error}
      </Snackbar>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, gap: 4 },
  input: { textAlign: 'right' },
  label: { textAlign: 'right', marginTop: 8, marginBottom: 4, color: '#333' },
  segment: { marginBottom: 12 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  button: { marginTop: 8 },
  errorSnack: { backgroundColor: '#d32f2f' },
});
