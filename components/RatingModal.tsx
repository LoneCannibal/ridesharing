import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ratingsService } from '@/services/ratings';
import { useAuth } from '@/contexts/AuthContext';

interface RatingModalProps {
  visible: boolean;
  onClose: () => void;
  tripId: string;
  tripDate: string;
  ratedUserId: string;
  ratedUserName: string;
  onRatingSubmitted?: () => void;
}

export default function RatingModal({
  visible,
  onClose,
  tripId,
  tripDate,
  ratedUserId,
  ratedUserName,
  onRatingSubmitted,
}: RatingModalProps) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Error', 'Please select a rating');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'You must be logged in to rate');
      return;
    }

    try {
      setLoading(true);

      await ratingsService.createRating(user.$id, user.name, {
        tripId,
        ratedUserId,
        ratedUserName,
        rating,
        comment: comment.trim(),
        tripDate,
      });

      Alert.alert('Success', 'Rating submitted successfully!');

      // Reset form
      setRating(0);
      setComment('');

      // Notify parent
      onRatingSubmitted?.();
      onClose();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to submit rating');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    setComment('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-6">
        <View className="bg-white rounded-2xl p-6 w-full max-w-md">
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-gray-800">
              Rate {ratedUserName}
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {/* Star Rating */}
          <View className="items-center mb-6">
            <Text className="text-sm text-gray-600 mb-3">Tap to rate</Text>
            <View className="flex-row gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRating(star)}
                  className="p-1"
                >
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={40}
                    color={star <= rating ? '#fbbf24' : '#d1d5db'}
                  />
                </TouchableOpacity>
              ))}
            </View>
            {rating > 0 && (
              <Text className="text-sm text-gray-600 mt-2">
                {rating} {rating === 1 ? 'star' : 'stars'}
              </Text>
            )}
          </View>

          {/* Comment */}
          <View className="mb-6">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Comment (optional)
            </Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3 text-base"
              placeholder="Share your experience..."
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={3}
              maxLength={200}
              textAlignVertical="top"
            />
            <Text className="text-xs text-gray-500 mt-1 text-right">
              {comment.length}/200
            </Text>
          </View>

          {/* Buttons */}
          <View className="flex-row gap-3">
            <TouchableOpacity
              className="flex-1 bg-gray-200 rounded-lg py-3"
              onPress={handleClose}
              disabled={loading}
            >
              <Text className="text-gray-700 text-center font-semibold">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-blue-600 rounded-lg py-3"
              onPress={handleSubmit}
              disabled={loading || rating === 0}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white text-center font-semibold">
                  Submit
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
