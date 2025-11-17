import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import { ratingsService } from '@/services/ratings';
import { UserRatingSummary } from '@/types/rating';

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const [ratingSummary, setRatingSummary] = useState<UserRatingSummary | null>(null);

  useEffect(() => {
    if (user) {
      fetchRatings();
    }
  }, [user]);

  const fetchRatings = async () => {
    if (!user) return;
    try {
      const summary = await ratingsService.getUserRatings(user.$id);
      setRatingSummary(summary);
    } catch (error) {
      console.error('Error fetching ratings:', error);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <View className="flex-row">
        {[1, 2, 3, 4, 5].map((star) => (
          <Ionicons
            key={star}
            name={star <= Math.round(rating) ? 'star' : 'star-outline'}
            size={16}
            color="#fbbf24"
          />
        ))}
      </View>
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              router.replace('/login');
            } catch (error) {
              Alert.alert('Error', 'Failed to logout');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView className="flex-1 bg-gray-50">
      {/* Profile Section */}
      <View className="bg-white px-6 py-8 mb-4">
        <View className="items-center">
          <View className="bg-blue-100 rounded-full w-20 h-20 items-center justify-center mb-4">
            <Ionicons name="person" size={40} color="#2563eb" />
          </View>
          <Text className="text-2xl font-bold text-gray-800 mb-1">
            {user?.name || 'User'}
          </Text>
          <Text className="text-gray-500 mb-3">{user?.email || 'email@example.com'}</Text>

          {/* Rating Display */}
          {ratingSummary && ratingSummary.totalRatings > 0 ? (
            <View className="items-center mt-2">
              <View className="flex-row items-center gap-2">
                {renderStars(ratingSummary.averageRating)}
                <Text className="text-lg font-semibold text-gray-800 ml-1">
                  {ratingSummary.averageRating.toFixed(1)}
                </Text>
              </View>
              <Text className="text-sm text-gray-500 mt-1">
                {ratingSummary.totalRatings} {ratingSummary.totalRatings === 1 ? 'rating' : 'ratings'}
              </Text>
            </View>
          ) : (
            <View className="items-center mt-2">
              <Text className="text-sm text-gray-500">No ratings yet</Text>
            </View>
          )}
        </View>
      </View>

      {/* Account Settings */}
      <View className="bg-white px-6 py-4 mb-4">
        <Text className="text-sm font-semibold text-gray-500 mb-3">ACCOUNT</Text>

        <TouchableOpacity className="flex-row items-center justify-between py-4 border-b border-gray-100">
          <View className="flex-row items-center">
            <Ionicons name="person-outline" size={22} color="#64748b" />
            <Text className="ml-3 text-base text-gray-800">Edit Profile</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center justify-between py-4 border-b border-gray-100">
          <View className="flex-row items-center">
            <Ionicons name="notifications-outline" size={22} color="#64748b" />
            <Text className="ml-3 text-base text-gray-800">Notifications</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center justify-between py-4">
          <View className="flex-row items-center">
            <Ionicons name="shield-outline" size={22} color="#64748b" />
            <Text className="ml-3 text-base text-gray-800">Privacy & Security</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>
      </View>

      {/* App Settings */}
      <View className="bg-white px-6 py-4 mb-4">
        <Text className="text-sm font-semibold text-gray-500 mb-3">APP</Text>

        <TouchableOpacity className="flex-row items-center justify-between py-4 border-b border-gray-100">
          <View className="flex-row items-center">
            <Ionicons name="help-circle-outline" size={22} color="#64748b" />
            <Text className="ml-3 text-base text-gray-800">Help & Support</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center justify-between py-4 border-b border-gray-100">
          <View className="flex-row items-center">
            <Ionicons name="document-text-outline" size={22} color="#64748b" />
            <Text className="ml-3 text-base text-gray-800">Terms & Conditions</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center justify-between py-4">
          <View className="flex-row items-center">
            <Ionicons name="information-circle-outline" size={22} color="#64748b" />
            <Text className="ml-3 text-base text-gray-800">About</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <View className="px-6 py-4">
        <TouchableOpacity
          className="bg-red-600 rounded-lg py-4 flex-row items-center justify-center"
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color="white" />
          <Text className="ml-2 text-white font-semibold text-base">Logout</Text>
        </TouchableOpacity>
      </View>

      {/* App Version */}
      <View className="items-center py-6">
        <Text className="text-gray-400 text-sm">Version 1.0.0</Text>
      </View>
    </ScrollView>
  );
}
