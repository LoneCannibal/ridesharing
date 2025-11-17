import { useEffect } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

export default function AuthCallback() {
  const { refreshUser } = useAuth();

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    try {
      // Wait a moment for the OAuth session to be created
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Refresh the user to get the session
      await refreshUser();

      // Navigate to the main app
      router.replace('/(tabs)/find-trip');
    } catch (error) {
      console.error('Auth callback error:', error);
      router.replace('/login');
    }
  };

  return (
    <View className="flex-1 items-center justify-center bg-gray-50">
      <ActivityIndicator size="large" color="#2563eb" />
      <Text className="text-gray-500 mt-4">Completing sign in...</Text>
    </View>
  );
}
