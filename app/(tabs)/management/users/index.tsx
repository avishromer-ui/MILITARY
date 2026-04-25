import React, { useEffect, useState, useMemo } from 'react';
import { FlatList, View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Surface, FAB, Chip, Searchbar, Snackbar } from 'react-native-paper';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RoleGuard } from '../../../../components/shared/RoleGuard';
import { LoadingScreen } from '../../../../components/shared/LoadingScreen';
import { EmptyState } from '../../../../components/shared/EmptyState';
import { supabase } from '../../../../lib/supabase';
import { t } from '../../../../i18n/he';
import type { User, UserRole } from '../../../../lib/types';

const ROLE_COLORS: Record<UserRole, string> = {
  ADMIN: '#d32f2f',
  COMMANDER: '#1565c0',
  SOLDIER: '#2e7d32',
};

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: t.roleAdmin,
  COMMANDER: t.roleCommander,
  SOLDIER: t.roleSoldier,
};

export default function UsersScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.from('users').select('*').order('full_name');
      if (error) throw error;
      setUsers((data as User[]) ?? []);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return users;
    return users.filter(
      (u) =>
        u.full_name.includes(search) ||
        u.personal_id.includes(search)
    );
  }, [users, search]);

  if (isLoading) return <LoadingScreen />;

  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <View style={styles.container}>
        <Searchbar
          placeholder={t.search}
          value={search}
          onChangeText={setSearch}
          style={styles.search}
          right={() => null}
        />
        <FlatList
          data={filtered}
          keyExtractor={(u) => u.id}
          renderItem={({ item }) => (
            <UserRow user={item} onPress={() => router.push(`/(tabs)/management/users/${item.id}` as never)} />
          )}
          ListEmptyComponent={<EmptyState message={t.noData} icon="account-off" />}
          contentContainerStyle={styles.list}
          onRefresh={loadUsers}
          refreshing={isLoading}
        />

        <FAB
          icon="plus"
          style={styles.fab}
          onPress={() => router.push('/(tabs)/management/users/new' as never)}
          label={t.newUser}
        />
      </View>

      <Snackbar visible={!!error} onDismiss={() => setError('')} duration={4000} style={styles.errorSnack}>
        {error}
      </Snackbar>
    </RoleGuard>
  );
}

function UserRow({ user, onPress }: { user: User; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress}>
      <Surface style={[styles.card, !user.active && styles.cardInactive]} elevation={1}>
        <View style={styles.cardContent}>
          <View style={styles.userInfo}>
            <Text variant="titleSmall" style={styles.name}>
              {user.full_name}
            </Text>
            <Text variant="bodySmall" style={styles.personalId}>
              {user.personal_id}
            </Text>
          </View>
          <View style={styles.right}>
            <Chip
              compact
              style={{ backgroundColor: ROLE_COLORS[user.role] + '22' }}
              textStyle={{ color: ROLE_COLORS[user.role], fontSize: 11 }}
            >
              {ROLE_LABELS[user.role]}
            </Chip>
            {!user.active && (
              <Text variant="labelSmall" style={styles.inactive}>
                לא פעיל
              </Text>
            )}
          </View>
          <MaterialCommunityIcons name="chevron-left" size={20} color="#bbb" />
        </View>
      </Surface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  search: { margin: 12, marginBottom: 0 },
  list: { padding: 12, paddingBottom: 100 },
  card: { borderRadius: 10, padding: 12, marginBottom: 8, backgroundColor: '#fff' },
  cardInactive: { opacity: 0.6 },
  cardContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userInfo: { flex: 1 },
  name: { textAlign: 'right', fontWeight: '600' },
  personalId: { textAlign: 'right', color: '#666' },
  right: { alignItems: 'flex-end', gap: 2 },
  inactive: { color: '#d32f2f' },
  fab: { position: 'absolute', bottom: 16, left: 16, backgroundColor: '#1a237e' },
  errorSnack: { backgroundColor: '#d32f2f' },
});
