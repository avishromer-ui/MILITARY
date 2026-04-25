import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../../lib/store/useAuthStore';
import type { UserRole } from '../../lib/types';
import { t } from '../../i18n/he';

interface Props {
  allowedRoles: UserRole[];
  children: React.ReactNode;
  redirectTo?: string;
}

export function RoleGuard({ allowedRoles, children, redirectTo }: Props) {
  const role = useAuthStore((s) => s.role);

  if (!role) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!allowedRoles.includes(role)) {
    if (redirectTo) {
      return <Redirect href={redirectTo as never} />;
    }
    return (
      <View style={styles.container}>
        <Text variant="headlineSmall" style={styles.text}>
          {t.accessDenied}
        </Text>
        <Text variant="bodyMedium" style={styles.sub}>
          {t.unauthorized}
        </Text>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  text: {
    color: '#d32f2f',
    textAlign: 'center',
    marginBottom: 8,
  },
  sub: {
    color: '#555',
    textAlign: 'center',
  },
});
