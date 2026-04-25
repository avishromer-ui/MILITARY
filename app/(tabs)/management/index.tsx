import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RoleGuard } from '../../../components/shared/RoleGuard';
import { t } from '../../../i18n/he';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const SECTIONS: Array<{ route: string; icon: IconName; title: string; subtitle: string }> = [
  {
    route: '/(tabs)/management/users',
    icon: 'account-group',
    title: t.userManagement,
    subtitle: 'יצירה, עריכה וניהול תפקידים',
  },
  {
    route: '/(tabs)/management/matrix',
    icon: 'grid',
    title: t.competencyMatrix,
    subtitle: 'הגדרת כשירות חיילים למשימות',
  },
  {
    route: '/(tabs)/management/task-types',
    icon: 'clipboard-list-outline',
    title: t.taskTypes,
    subtitle: 'סוגי משימות ומשמרות',
  },
  {
    route: '/(tabs)/management/availability',
    icon: 'calendar-remove',
    title: t.availability,
    subtitle: 'סימון אי-זמינות חיילים',
  },
  {
    route: '/(tabs)/management/settings',
    icon: 'cog-outline',
    title: t.unitSettings,
    subtitle: 'תאריך תחילת פעילות',
  },
];

export default function ManagementHub() {
  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {SECTIONS.map((section) => (
          <TouchableOpacity
            key={section.route}
            onPress={() => router.push(section.route as never)}
          >
            <Surface style={styles.card} elevation={1}>
              <View style={styles.iconBox}>
                <MaterialCommunityIcons name={section.icon} size={28} color="#1a237e" />
              </View>
              <View style={styles.textBox}>
                <Text variant="titleMedium" style={styles.cardTitle}>
                  {section.title}
                </Text>
                <Text variant="bodySmall" style={styles.cardSub}>
                  {section.subtitle}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-left" size={24} color="#9e9e9e" />
            </Surface>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, gap: 12 },
  card: {
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#e8eaf6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textBox: { flex: 1 },
  cardTitle: { fontWeight: '600', textAlign: 'right' },
  cardSub: { color: '#666', textAlign: 'right' },
});
