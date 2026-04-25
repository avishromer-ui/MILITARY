import React from 'react';
import { Tabs, Redirect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../lib/store/useAuthStore';
import { LoadingScreen } from '../../components/shared/LoadingScreen';
import { t } from '../../i18n/he';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

function TabIcon({ name, color }: { name: IconName; color: string }) {
  return <MaterialCommunityIcons name={name} size={24} color={color} />;
}

export default function TabsLayout() {
  const { user, role, isLoading } = useAuthStore();

  if (isLoading) return <LoadingScreen />;
  if (!user) return <Redirect href="/(auth)/login" />;

  const isAdmin = role === 'ADMIN';
  const isCommander = role === 'COMMANDER';
  const isAdminOrCommander = isAdmin || isCommander;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#1a237e',
        tabBarInactiveTintColor: '#9e9e9e',
        tabBarStyle: { height: 60, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 11 },
        headerStyle: { backgroundColor: '#1a237e' },
        headerTintColor: '#fff',
        headerTitleAlign: 'center',
      }}
    >
      {/* Tab 1: Task Board — Admin + Commander only */}
      <Tabs.Screen
        name="board/index"
        options={{
          title: t.tabBoard,
          href: isAdminOrCommander ? undefined : null,
          tabBarIcon: ({ color }) => <TabIcon name="clipboard-list" color={color} />,
          headerTitle: t.taskBoard,
        }}
      />

      {/* Tab 2: My Schedule — all roles */}
      <Tabs.Screen
        name="my-schedule/index"
        options={{
          title: t.tabMySchedule,
          tabBarIcon: ({ color }) => <TabIcon name="calendar-account" color={color} />,
          headerTitle: t.mySchedule,
        }}
      />

      {/* Tab 3: Shortages Dashboard — Admin + Commander only */}
      <Tabs.Screen
        name="shortages/index"
        options={{
          title: t.tabShortages,
          href: isAdminOrCommander ? undefined : null,
          tabBarIcon: ({ color }) => <TabIcon name="alert-circle" color={color} />,
          headerTitle: t.shortagesDashboard,
        }}
      />

      {/* Tab 4: Assignment Management — Admin + Commander only */}
      <Tabs.Screen
        name="assignments/index"
        options={{
          title: t.tabAssignments,
          href: isAdminOrCommander ? undefined : null,
          tabBarIcon: ({ color }) => <TabIcon name="account-multiple-plus" color={color} />,
          headerTitle: t.assignmentManagement,
        }}
      />

      {/* Tab 5: Management — Admin only */}
      <Tabs.Screen
        name="management/index"
        options={{
          title: t.tabManagement,
          href: isAdmin ? undefined : null,
          tabBarIcon: ({ color }) => <TabIcon name="cog" color={color} />,
          headerTitle: t.tabManagement,
        }}
      />

      {/* Hidden nested screens */}
      <Tabs.Screen name="assignments/[taskId]/[date]" options={{ href: null, headerTitle: t.assignmentManagement, headerShown: true }} />
      <Tabs.Screen name="management/users/index" options={{ href: null, headerTitle: t.userManagement, headerShown: true }} />
      <Tabs.Screen name="management/users/[id]" options={{ href: null, headerTitle: t.editUser, headerShown: true }} />
      <Tabs.Screen name="management/matrix/index" options={{ href: null, headerTitle: t.competencyMatrix, headerShown: true }} />
      <Tabs.Screen name="management/task-types/index" options={{ href: null, headerTitle: t.taskTypes, headerShown: true }} />
      <Tabs.Screen name="management/task-types/[id]" options={{ href: null, headerTitle: t.editTaskType, headerShown: true }} />
      <Tabs.Screen name="management/availability/index" options={{ href: null, headerTitle: t.availability, headerShown: true }} />
      <Tabs.Screen name="management/settings/index" options={{ href: null, headerTitle: t.unitSettings, headerShown: true }} />
    </Tabs>
  );
}
