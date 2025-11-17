import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tripsService } from '@/services/trips';
import { Trip } from '@/types/trip';
import { useAuth } from '@/contexts/AuthContext';
import { ratingsService } from '@/services/ratings';
import { UserRatingSummary } from '@/types/rating';

export default function FindTripScreen() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [filteredTrips, setFilteredTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [creatorRatings, setCreatorRatings] = useState<Map<string, UserRatingSummary>>(new Map());
  const [expandedTrips, setExpandedTrips] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchTrips();
  }, []);

  useEffect(() => {
    filterTrips();
  }, [searchQuery, trips]);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const fetchedTrips = await tripsService.getAllTrips();
      // Filter only open trips
      const openTrips = fetchedTrips.filter(trip => trip.status === 'open');
      // Sort by departureDateTime - latest trips first
      const sortedTrips = openTrips.sort((a, b) => {
        const dateA = new Date(a.departureDateTime);
        const dateB = new Date(b.departureDateTime);
        return dateB.getTime() - dateA.getTime();
      });
      setTrips(sortedTrips);
      setFilteredTrips(sortedTrips);

      // Fetch ratings for all unique users (creators and participants)
      const uniqueUserIds = new Set<string>();
      openTrips.forEach(trip => {
        uniqueUserIds.add(trip.creatorId);
        trip.participants.forEach(p => {
          if (p.status === 'accepted') {
            uniqueUserIds.add(p.userId);
          }
        });
      });

      const ratingsMap = new Map<string, UserRatingSummary>();

      await Promise.all(
        Array.from(uniqueUserIds).map(async (userId) => {
          try {
            const rating = await ratingsService.getUserRatings(userId);
            ratingsMap.set(userId, rating);
          } catch (error) {
            // If rating fetch fails, continue without it
            console.log(`No ratings for user ${userId}`);
          }
        })
      );

      setCreatorRatings(ratingsMap);
    } catch (error) {
      console.error('Error fetching trips:', error);
      Alert.alert('Error', 'Failed to load trips');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrips();
    setRefreshing(false);
  };

  const filterTrips = () => {
    if (!searchQuery.trim()) {
      setFilteredTrips(trips);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = trips.filter(
      trip =>
        trip.startLocation.toLowerCase().includes(query) ||
        trip.destination.toLowerCase().includes(query) ||
        trip.creatorName.toLowerCase().includes(query)
    );
    setFilteredTrips(filtered);
  };

  const formatDateTime = (dateTimeStr: string) => {
    const date = new Date(dateTimeStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return {
      date: `${day}/${month}/${year}`,
      time: `${hours}:${minutes}`
    };
  };

  const getAvailableSeats = (trip: Trip) => {
    return trip.maxPassengers - trip.currentPassengers;
  };

  const renderCreatorRating = (creatorId: string) => {
    const rating = creatorRatings.get(creatorId);
    if (!rating || rating.totalRatings === 0) {
      return null;
    }

    return (
      <View className="flex-row items-center ml-2">
        <Ionicons name="star" size={14} color="#fbbf24" />
        <Text className="text-xs font-semibold text-gray-700 ml-1">
          {rating.averageRating.toFixed(1)}
        </Text>
        <Text className="text-xs text-gray-500 ml-1">
          ({rating.totalRatings})
        </Text>
      </View>
    );
  };

  const renderUserRating = (userId: string) => {
    const rating = creatorRatings.get(userId);
    if (!rating || rating.totalRatings === 0) {
      return null;
    }

    return (
      <View className="flex-row items-center ml-2">
        <Ionicons name="star" size={12} color="#fbbf24" />
        <Text className="text-xs font-semibold text-gray-600 ml-1">
          {rating.averageRating.toFixed(1)}
        </Text>
      </View>
    );
  };

  const toggleTripExpanded = (tripId: string) => {
    setExpandedTrips(prev => {
      const newSet = new Set(prev);
      if (newSet.has(tripId)) {
        newSet.delete(tripId);
      } else {
        newSet.add(tripId);
      }
      return newSet;
    });
  };

  const getAcceptedParticipants = (trip: Trip) => {
    // Filter out the creator from participants list to avoid duplication
    return trip.participants.filter(p => p.status === 'accepted' && p.userId !== trip.creatorId);
  };

  const handleJoinRequest = async (trip: Trip) => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to join a trip');
      return;
    }

    // Check if user is the creator
    if (trip.creatorId === user.$id) {
      Alert.alert('Info', 'You cannot join your own trip');
      return;
    }

    // Check if already requested
    const alreadyRequested = trip.participants.some(p => p.userId === user.$id);
    if (alreadyRequested) {
      const participant = trip.participants.find(p => p.userId === user.$id);
      if (participant?.status === 'pending') {
        Alert.alert('Info', 'You have already requested to join this trip');
      } else if (participant?.status === 'accepted') {
        Alert.alert('Info', 'You have already joined this trip');
      }
      return;
    }

    Alert.alert(
      'Join Trip',
      `Do you want to request to join this trip?\n\nFrom: ${trip.startLocation}\nTo: ${trip.destination}\nCost: ₹${trip.costPerPerson}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Request',
          onPress: async () => {
            try {
              await tripsService.requestToJoinTrip(
                trip.$id!,
                user.$id,
                user.name,
                user.email
              );
              Alert.alert('Success', 'Your join request has been sent to the trip creator!');
              // Refresh trips list
              fetchTrips();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to send join request');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-4">Loading trips...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Search Bar */}
      <View className="bg-white px-4 py-3 border-b border-gray-200">
        <View className="flex-row items-center bg-gray-100 rounded-lg px-3 py-2">
          <Ionicons name="search-outline" size={20} color="#64748b" />
          <TextInput
            className="flex-1 ml-2 text-base text-gray-800"
            placeholder="Search by location or creator..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Trips List */}
      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="p-4">
          {filteredTrips.length === 0 ? (
            <View className="items-center justify-center py-20">
              <Ionicons name="car-outline" size={64} color="#cbd5e1" />
              <Text className="text-gray-500 mt-4 text-center">
                {searchQuery
                  ? 'No trips found matching your search'
                  : 'No trips available at the moment'}
              </Text>
              <Text className="text-gray-400 text-sm mt-1">
                Check back later or create a trip!
              </Text>
            </View>
          ) : (
            <>
              <Text className="text-sm text-gray-600 mb-3">
                {filteredTrips.length} {filteredTrips.length === 1 ? 'trip' : 'trips'} available
              </Text>
              {filteredTrips.map(trip => (
                <TouchableOpacity
                  key={trip.$id}
                  className="bg-white rounded-lg p-4 mb-3 border border-gray-200"
                  onPress={() => setSelectedTrip(trip)}
                >
                  {/* Route */}
                  <View className="flex-row items-center mb-3">
                    <View className="flex-1">
                      <View className="flex-row items-center mb-2">
                        <Ionicons name="location" size={18} color="#2563eb" />
                        <Text className="ml-2 text-base font-semibold text-gray-800">
                          {trip.startLocation}
                        </Text>
                      </View>
                      <View className="flex-row items-center">
                        <Ionicons name="flag" size={18} color="#dc2626" />
                        <Text className="ml-2 text-base font-semibold text-gray-800">
                          {trip.destination}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Date & Time */}
                  <View className="flex-row items-center mb-3">
                    <Ionicons name="calendar-outline" size={16} color="#64748b" />
                    <Text className="ml-2 text-sm text-gray-600">
                      {(() => {
                        const dt = formatDateTime(trip.departureDateTime);
                        return `${dt.date} at ${dt.time}`;
                      })()}
                    </Text>
                  </View>

                  {/* Creator Info with Rating */}
                  <View className="flex-row items-center mb-3">
                    <Ionicons name="person-outline" size={16} color="#64748b" />
                    <Text className="ml-1 text-sm text-gray-600">
                      {trip.creatorName}
                    </Text>
                    {renderCreatorRating(trip.creatorId)}
                  </View>

                  {/* Info Row */}
                  <View className="flex-row items-center justify-between mb-3">
                    <View className="flex-row items-center">
                      <Ionicons name="people-outline" size={16} color="#64748b" />
                      <Text className="ml-1 text-sm text-gray-600">
                        {getAvailableSeats(trip)}/{trip.maxPassengers} left
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      <Ionicons name="cash-outline" size={16} color="#64748b" />
                      <Text className="ml-1 text-sm font-semibold text-green-600">
                        ₹{trip.costPerPerson}
                      </Text>
                    </View>
                  </View>

                  {/* View Participants Section - Always show (at least the creator) */}
                  <View className="mt-3 pt-3 border-t border-gray-200">
                    <TouchableOpacity
                      className="flex-row items-center justify-between"
                      onPress={() => toggleTripExpanded(trip.$id!)}
                    >
                      <Text className="text-sm font-semibold text-gray-700">
                        View Participants ({getAcceptedParticipants(trip).length + 1})
                      </Text>
                      <Ionicons
                        name={expandedTrips.has(trip.$id!) ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color="#64748b"
                      />
                    </TouchableOpacity>

                    {expandedTrips.has(trip.$id!) && (
                      <View className="mt-2">
                        {/* Trip Creator */}
                        <View className="flex-row items-center bg-blue-50 rounded-lg p-2 mb-2">
                          <Ionicons name="shield-checkmark" size={14} color="#2563eb" />
                          <Text className="ml-2 text-sm font-semibold text-gray-800">
                            {trip.creatorName}
                          </Text>
                          {renderUserRating(trip.creatorId)}
                          <Text className="ml-2 text-xs text-gray-500">(Creator)</Text>
                        </View>

                        {/* Accepted Passengers */}
                        {getAcceptedParticipants(trip).map(participant => (
                          <View
                            key={participant.userId}
                            className="flex-row items-center bg-gray-50 rounded-lg p-2 mb-2"
                          >
                            <Text className="text-sm font-semibold text-gray-800">
                              {participant.userName}
                            </Text>
                            {renderUserRating(participant.userId)}
                          </View>
                        ))}
                      </View>
                    )}
                  </View>

                  {/* Description Preview */}
                  {trip.description && (
                    <Text className="text-sm text-gray-500 italic mt-3" numberOfLines={2}>
                      "{trip.description}"
                    </Text>
                  )}

                  {/* Join Button */}
                  <TouchableOpacity
                    className="bg-blue-600 rounded-lg py-3 mt-3"
                    onPress={() => handleJoinRequest(trip)}
                  >
                    <Text className="text-white text-center font-semibold">
                      Request to Join
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
