import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { tripsService } from '@/services/trips';
import { Trip, Participant } from '@/types/trip';
import { useAuth } from '@/contexts/AuthContext';
import { ratingsService } from '@/services/ratings';
import RatingModal from '@/components/RatingModal';

export default function YourTripsScreen() {
  const { user } = useAuth();
  const [createdTrips, setCreatedTrips] = useState<Trip[]>([]);
  const [joinedTrips, setJoinedTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'created' | 'joined'>('created');
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [selectedUserToRate, setSelectedUserToRate] = useState<{
    userId: string;
    userName: string;
    tripId: string;
    tripDate: string;
  } | null>(null);
  const [userRatings, setUserRatings] = useState<Map<string, { average: number; count: number }>>(new Map());
  const [expandedTrips, setExpandedTrips] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchTrips();
  }, []);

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

  const fetchTrips = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const [created, joined] = await Promise.all([
        tripsService.getUserTrips(user.$id),
        tripsService.getJoinedTrips(user.$id),
      ]);

      // Sort by departureDateTime - latest trips first
      const sortedCreated = created.sort((a, b) => {
        const dateA = new Date(a.departureDateTime);
        const dateB = new Date(b.departureDateTime);
        return dateB.getTime() - dateA.getTime();
      });

      const filteredJoined = joined.filter(trip => trip.creatorId !== user.$id);
      const sortedJoined = filteredJoined.sort((a, b) => {
        const dateA = new Date(a.departureDateTime);
        const dateB = new Date(b.departureDateTime);
        return dateB.getTime() - dateA.getTime();
      });

      setCreatedTrips(sortedCreated);
      setJoinedTrips(sortedJoined);

      // Fetch ratings for all unique users (creators and participants)
      const allTrips = [...created, ...joined];
      const uniqueUserIds = new Set<string>();

      allTrips.forEach(trip => {
        uniqueUserIds.add(trip.creatorId);
        trip.participants.forEach(p => uniqueUserIds.add(p.userId));
      });

      const ratingsMap = new Map<string, { average: number; count: number }>();

      await Promise.all(
        Array.from(uniqueUserIds).map(async (userId) => {
          try {
            const rating = await ratingsService.getUserRatings(userId);
            if (rating.totalRatings > 0) {
              ratingsMap.set(userId, {
                average: rating.averageRating,
                count: rating.totalRatings,
              });
            }
          } catch (error) {
            // If rating fetch fails, continue without it
            console.log(`No ratings for user ${userId}`);
          }
        })
      );

      setUserRatings(ratingsMap);
    } catch (error) {
      console.error('Error fetching trips:', error);
      Alert.alert('Error', 'Failed to load your trips');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrips();
    setRefreshing(false);
  };

  const handleAcceptRequest = async (tripId: string, userId: string) => {
    try {
      await tripsService.acceptJoinRequest(tripId, userId);
      Alert.alert('Success', 'Join request accepted!');
      fetchTrips();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to accept request');
    }
  };

  const handleRejectRequest = async (tripId: string, userId: string) => {
    Alert.alert(
      'Reject Request',
      'Are you sure you want to reject this join request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              await tripsService.rejectJoinRequest(tripId, userId);
              Alert.alert('Success', 'Join request rejected');
              fetchTrips();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to reject request');
            }
          },
        },
      ]
    );
  };

  const getPendingRequests = (trip: Trip): Participant[] => {
    return trip.participants.filter(p => p.status === 'pending');
  };

  const getAcceptedParticipants = (trip: Trip): Participant[] => {
    // Filter out the creator from participants list to avoid duplication
    return trip.participants.filter(p => p.status === 'accepted' && p.userId !== trip.creatorId);
  };

  const getParticipantStatus = (participant: Participant) => {
    if (participant.status === 'pending') return { text: 'Pending', color: 'text-yellow-600' };
    if (participant.status === 'accepted') return { text: 'Accepted', color: 'text-green-600' };
    return { text: 'Rejected', color: 'text-red-600' };
  };

  const getTripStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return { text: 'OPEN', bgColor: 'bg-green-100', textColor: 'text-green-700' };
      case 'in-progress':
        return { text: 'IN PROGRESS', bgColor: 'bg-blue-100', textColor: 'text-blue-700' };
      case 'completed':
        return { text: 'COMPLETED', bgColor: 'bg-gray-100', textColor: 'text-gray-700' };
      case 'cancelled':
        return { text: 'CANCELLED', bgColor: 'bg-red-100', textColor: 'text-red-700' };
      default:
        return { text: status.toUpperCase(), bgColor: 'bg-gray-100', textColor: 'text-gray-700' };
    }
  };

  const handleStartTrip = async (tripId: string) => {
    Alert.alert(
      'Start Trip',
      'Mark this trip as in progress?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: async () => {
            try {
              await tripsService.startTrip(tripId);
              Alert.alert('Success', 'Trip marked as in progress!');
              fetchTrips();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to start trip');
            }
          },
        },
      ]
    );
  };

  const handleCompleteTrip = async (tripId: string) => {
    Alert.alert(
      'Complete Trip',
      'Mark this trip as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              await tripsService.completeTrip(tripId);
              Alert.alert('Success', 'Trip completed!');
              fetchTrips();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to complete trip');
            }
          },
        },
      ]
    );
  };

  const handleCancelTrip = async (tripId: string) => {
    Alert.alert(
      'Cancel Trip',
      'Are you sure you want to cancel this trip? This cannot be undone.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await tripsService.cancelTrip(tripId);
              Alert.alert('Success', 'Trip cancelled');
              fetchTrips();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to cancel trip');
            }
          },
        },
      ]
    );
  };

  const handleRateUser = async (userId: string, userName: string, tripId: string, tripDate: string) => {
    if (!user) return;

    // Check if already rated
    const alreadyRated = await ratingsService.hasUserRatedForTrip(user.$id, tripId, userId);
    if (alreadyRated) {
      Alert.alert('Already Rated', 'You have already rated this user for this trip.');
      return;
    }

    setSelectedUserToRate({ userId, userName, tripId, tripDate });
    setRatingModalVisible(true);
  };

  const getRateableParticipants = (trip: Trip): Participant[] => {
    if (!user) return [];
    // Get all accepted participants except the current user
    return trip.participants.filter(
      p => p.status === 'accepted' && p.userId !== user.$id
    );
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

  const renderUserRating = (userId: string) => {
    const rating = userRatings.get(userId);
    if (!rating) {
      return null;
    }

    return (
      <View className="flex-row items-center ml-2">
        <Ionicons name="star" size={12} color="#fbbf24" />
        <Text className="text-xs font-semibold text-gray-600 ml-1">
          {rating.average.toFixed(1)}
        </Text>
      </View>
    );
  };

  const renderTripCard = (trip: Trip, isCreator: boolean) => {
    const pendingRequests = isCreator ? getPendingRequests(trip) : [];
    const userParticipant = user ? trip.participants.find(p => p.userId === user.$id) : null;
    const status = userParticipant ? getParticipantStatus(userParticipant) : null;

    return (
      <View key={trip.$id} className="bg-white rounded-lg p-4 mb-3 border border-gray-200">
        {/* Route */}
        <View className="flex-row items-center justify-between mb-3">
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
          {!isCreator && status && (
            <View className={`px-3 py-1 rounded-full bg-gray-100`}>
              <Text className={`text-sm font-semibold ${status.color}`}>
                {status.text}
              </Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <Ionicons name="calendar-outline" size={16} color="#64748b" />
            <Text className="ml-1 text-sm text-gray-600">
              {(() => {
                const dt = formatDateTime(trip.departureDateTime);
                return `${dt.date} at ${dt.time}`;
              })()}
            </Text>
          </View>
          <View className="flex-row items-center">
            <Ionicons name="cash-outline" size={16} color="#64748b" />
            <Text className="ml-1 text-sm font-semibold text-green-600">
              ₹{trip.costPerPerson}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Ionicons name="people-outline" size={16} color="#64748b" />
            <Text className="ml-1 text-sm text-gray-600">
              {trip.currentPassengers}/{trip.maxPassengers} seats filled
            </Text>
          </View>
          {(() => {
            const statusBadge = getTripStatusBadge(trip.status);
            return (
              <View className={`px-2 py-1 rounded ${statusBadge.bgColor}`}>
                <Text className={`text-xs font-semibold ${statusBadge.textColor}`}>
                  {statusBadge.text}
                </Text>
              </View>
            );
          })()}
        </View>

        {/* View Participants Section */}
        {getAcceptedParticipants(trip).length > 0 && (
          <View className="mt-4 pt-4 border-t border-gray-200">
            <TouchableOpacity
              className="flex-row items-center justify-between mb-2"
              onPress={() => toggleTripExpanded(trip.$id!)}
            >
              <Text className="text-sm font-semibold text-gray-700">
                Participants ({getAcceptedParticipants(trip).length + 1})
              </Text>
              <Ionicons
                name={expandedTrips.has(trip.$id!) ? 'chevron-up' : 'chevron-down'}
                size={20}
                color="#64748b"
              />
            </TouchableOpacity>

            {expandedTrips.has(trip.$id!) && (
              <View className="mt-2">
                {/* Trip Creator */}
                <View className="flex-row items-center bg-blue-50 rounded-lg p-3 mb-2">
                  <View className="flex-1">
                    <View className="flex-row items-center">
                      <Ionicons name="shield-checkmark" size={16} color="#2563eb" />
                      <Text className="ml-2 font-semibold text-gray-800">
                        {trip.creatorName}
                      </Text>
                      {renderUserRating(trip.creatorId)}
                    </View>
                    <Text className="text-xs text-gray-500 ml-6">Trip Creator</Text>
                  </View>
                  {trip.creatorId === user?.$id && (
                    <View className="bg-blue-600 px-2 py-1 rounded">
                      <Text className="text-xs text-white font-semibold">You</Text>
                    </View>
                  )}
                </View>

                {/* Accepted Passengers */}
                {getAcceptedParticipants(trip).map(participant => (
                  <View
                    key={participant.userId}
                    className="flex-row items-center bg-gray-50 rounded-lg p-3 mb-2"
                  >
                    <View className="flex-1">
                      <View className="flex-row items-center">
                        <Text className="font-semibold text-gray-800">
                          {participant.userName}
                        </Text>
                        {renderUserRating(participant.userId)}
                      </View>
                      <Text className="text-xs text-gray-500">{participant.userEmail}</Text>
                    </View>
                    {participant.userId === user?.$id && (
                      <View className="bg-blue-600 px-2 py-1 rounded">
                        <Text className="text-xs text-white font-semibold">You</Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Trip Chat Button - Show for accepted participants or trip creator */}
        {(isCreator || (userParticipant && userParticipant.status === 'accepted')) && (
          <TouchableOpacity
            className="mt-4 bg-green-600 rounded-lg py-3 flex-row items-center justify-center"
            onPress={() => router.push(`/chat/${trip.$id}`)}
          >
            <Ionicons name="chatbubbles" size={20} color="white" />
            <Text className="text-white font-semibold ml-2">Trip Chat</Text>
          </TouchableOpacity>
        )}

        {/* Pending Requests for Created Trips */}
        {isCreator && pendingRequests.length > 0 && (
          <View className="mt-4 pt-4 border-t border-gray-200">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Pending Requests ({pendingRequests.length})
            </Text>
            {pendingRequests.map(participant => (
              <View
                key={participant.userId}
                className="flex-row items-center justify-between bg-gray-50 rounded-lg p-3 mb-2"
              >
                <View className="flex-1">
                  <View className="flex-row items-center">
                    <Text className="font-semibold text-gray-800">{participant.userName}</Text>
                    {renderUserRating(participant.userId)}
                  </View>
                  <Text className="text-xs text-gray-500">{participant.userEmail}</Text>
                </View>
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    className="bg-green-600 px-3 py-2 rounded-lg"
                    onPress={() => handleAcceptRequest(trip.$id!, participant.userId)}
                  >
                    <Text className="text-white text-xs font-semibold">Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="bg-red-600 px-3 py-2 rounded-lg"
                    onPress={() => handleRejectRequest(trip.$id!, participant.userId)}
                  >
                    <Text className="text-white text-xs font-semibold">Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Status Management Buttons for Creator */}
        {isCreator && trip.status !== 'cancelled' && trip.status !== 'completed' && (
          <View className="mt-4 pt-4 border-t border-gray-200">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Trip Actions
            </Text>
            <View className="flex-row gap-2 flex-wrap">
              {trip.status === 'open' && (
                <TouchableOpacity
                  className="bg-blue-600 px-4 py-2 rounded-lg flex-1"
                  onPress={() => handleStartTrip(trip.$id!)}
                >
                  <Text className="text-white text-sm font-semibold text-center">Start Trip</Text>
                </TouchableOpacity>
              )}
              {trip.status === 'in-progress' && (
                <TouchableOpacity
                  className="bg-green-600 px-4 py-2 rounded-lg flex-1"
                  onPress={() => handleCompleteTrip(trip.$id!)}
                >
                  <Text className="text-white text-sm font-semibold text-center">Complete Trip</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                className="bg-red-600 px-4 py-2 rounded-lg flex-1"
                onPress={() => handleCancelTrip(trip.$id!)}
              >
                <Text className="text-white text-sm font-semibold text-center">Cancel Trip</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Rate Participants Section for Completed Trips */}
        {trip.status === 'completed' && getRateableParticipants(trip).length > 0 && (
          <View className="mt-4 pt-4 border-t border-gray-200">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Rate Participants
            </Text>
            {getRateableParticipants(trip).map(participant => (
              <View
                key={participant.userId}
                className="flex-row items-center justify-between bg-gray-50 rounded-lg p-3 mb-2"
              >
                <View className="flex-1">
                  <View className="flex-row items-center">
                    <Text className="font-semibold text-gray-800">{participant.userName}</Text>
                    {renderUserRating(participant.userId)}
                  </View>
                  {isCreator ? (
                    <Text className="text-xs text-gray-500">Passenger</Text>
                  ) : (
                    <Text className="text-xs text-gray-500">
                      {trip.creatorId === participant.userId ? 'Trip Creator' : 'Passenger'}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  className="bg-yellow-500 px-4 py-2 rounded-lg flex-row items-center"
                  onPress={() => handleRateUser(
                    participant.userId,
                    participant.userName,
                    trip.$id!,
                    formatDateTime(trip.departureDateTime).date
                  )}
                >
                  <Ionicons name="star" size={16} color="white" />
                  <Text className="text-white text-sm font-semibold ml-1">Rate</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Rate Trip Creator for Completed Joined Trips */}
        {!isCreator && trip.status === 'completed' && (
          <View className="mt-4 pt-4 border-t border-gray-200">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Rate Trip Creator
            </Text>
            <View className="flex-row items-center justify-between bg-gray-50 rounded-lg p-3">
              <View className="flex-1">
                <View className="flex-row items-center">
                  <Text className="font-semibold text-gray-800">{trip.creatorName}</Text>
                  {renderUserRating(trip.creatorId)}
                </View>
                <Text className="text-xs text-gray-500">Trip Creator</Text>
              </View>
              <TouchableOpacity
                className="bg-yellow-500 px-4 py-2 rounded-lg flex-row items-center"
                onPress={() => handleRateUser(
                  trip.creatorId,
                  trip.creatorName,
                  trip.$id!,
                  formatDateTime(trip.departureDateTime).date
                )}
              >
                <Ionicons name="star" size={16} color="white" />
                <Text className="text-white text-sm font-semibold ml-1">Rate</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-4">Loading your trips...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Rating Modal */}
      {selectedUserToRate && (
        <RatingModal
          visible={ratingModalVisible}
          onClose={() => {
            setRatingModalVisible(false);
            setSelectedUserToRate(null);
          }}
          tripId={selectedUserToRate.tripId}
          tripDate={selectedUserToRate.tripDate}
          ratedUserId={selectedUserToRate.userId}
          ratedUserName={selectedUserToRate.userName}
          onRatingSubmitted={() => {
            fetchTrips();
          }}
        />
      )}

      {/* Tabs */}
      <View className="bg-white flex-row border-b border-gray-200">
        <TouchableOpacity
          className={`flex-1 py-4 ${activeTab === 'created' ? 'border-b-2 border-blue-600' : ''}`}
          onPress={() => setActiveTab('created')}
        >
          <Text className={`text-center font-semibold ${
            activeTab === 'created' ? 'text-blue-600' : 'text-gray-500'
          }`}>
            Created ({createdTrips.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-4 ${activeTab === 'joined' ? 'border-b-2 border-blue-600' : ''}`}
          onPress={() => setActiveTab('joined')}
        >
          <Text className={`text-center font-semibold ${
            activeTab === 'joined' ? 'text-blue-600' : 'text-gray-500'
          }`}>
            Joined ({joinedTrips.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Trips List */}
      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="p-4">
          {activeTab === 'created' ? (
            createdTrips.length === 0 ? (
              <View className="items-center justify-center py-20">
                <Ionicons name="car-outline" size={64} color="#cbd5e1" />
                <Text className="text-gray-500 mt-4 text-center">
                  You haven't created any trips yet
                </Text>
                <Text className="text-gray-400 text-sm mt-1">
                  Create a trip from the Create Trip tab!
                </Text>
              </View>
            ) : (
              createdTrips.map(trip => renderTripCard(trip, true))
            )
          ) : (
            joinedTrips.length === 0 ? (
              <View className="items-center justify-center py-20">
                <Ionicons name="people-outline" size={64} color="#cbd5e1" />
                <Text className="text-gray-500 mt-4 text-center">
                  You haven't joined any trips yet
                </Text>
                <Text className="text-gray-400 text-sm mt-1">
                  Find a trip from the Find Trip tab!
                </Text>
              </View>
            ) : (
              joinedTrips.map(trip => renderTripCard(trip, false))
            )
          )}
        </View>
      </ScrollView>
    </View>
  );
}
