import { Redirect } from 'expo-router';
import { useAuthStore } from '../lib/store/useAuthStore';
import { LoadingScreen } from '../components/shared/LoadingScreen';

export default function Index() {
  const { user, isLoading } = useAuthStore();

  if (isLoading) return <LoadingScreen />;

  if (!user) return <Redirect href="/(auth)/login" />;

  return <Redirect href="/(tabs)/board" />;
}
