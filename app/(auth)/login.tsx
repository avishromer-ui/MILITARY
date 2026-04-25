import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Text, TextInput, Button, HelperText, Snackbar } from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { router } from 'expo-router';
import { useAuthStore } from '../../lib/store/useAuthStore';
import { t } from '../../i18n/he';
import { StatusBar } from 'expo-status-bar';

const schema = z.object({
  personalId: z
    .string()
    .length(7, t.personalIdError)
    .regex(/^\d{7}$/, t.personalIdError),
});

type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const { signInWithPersonalId, isLoading, error, clearError, user } = useAuthStore();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { personalId: '' },
  });

  useEffect(() => {
    if (user) {
      router.replace('/(tabs)/board');
    }
  }, [user]);

  const onSubmit = async (data: FormData) => {
    await signInWithPersonalId(data.personalId);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text variant="displaySmall" style={styles.title}>
            {t.appName}
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            {t.loginSubtitle}
          </Text>
        </View>

        <View style={styles.card}>
          <Controller
            control={control}
            name="personalId"
            render={({ field: { onChange, value, onBlur } }) => (
              <TextInput
                label={t.personalId}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="numeric"
                maxLength={7}
                mode="outlined"
                style={styles.input}
                textAlign="right"
                placeholder={t.personalIdPlaceholder}
                error={!!errors.personalId}
                left={<TextInput.Icon icon="account" />}
                autoComplete="off"
              />
            )}
          />
          <HelperText type="error" visible={!!errors.personalId}>
            {errors.personalId?.message}
          </HelperText>

          <Button
            mode="contained"
            onPress={handleSubmit(onSubmit)}
            loading={isLoading}
            disabled={isLoading}
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            {t.loginButton}
          </Button>
        </View>
      </ScrollView>

      <Snackbar
        visible={!!error}
        onDismiss={clearError}
        duration={4000}
        style={styles.snackbar}
        action={{ label: t.close, onPress: clearError }}
      >
        {error}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#1a237e' },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 32,
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: '#fff',
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#90caf9',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    gap: 8,
    elevation: 4,
  },
  input: {
    textAlign: 'right',
    direction: 'rtl',
  },
  button: {
    marginTop: 8,
    borderRadius: 8,
  },
  buttonContent: {
    paddingVertical: 6,
  },
  snackbar: {
    backgroundColor: '#d32f2f',
  },
});
