import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { tripsService } from '@/services/trips';
import { CreateTripInput } from '@/types/trip';
import { useAuth } from '@/contexts/AuthContext';

export default function CreateTripScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateTripInput>({
    startLocation: '',
    destination: '',
    departureDateTime: '',
    maxPassengers: 1,
    costPerPerson: 0,
    description: '',
  });

  // DateTimePicker state
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const handleInputChange = (field: keyof CreateTripInput, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const formatDate = (date: Date): string => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatTime = (date: Date): string => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const combineDateAndTime = (date: Date, time: Date): string => {
    // Create a new date with the date from 'date' and time from 'time'
    const combined = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.getHours(),
      time.getMinutes(),
      0
    );
    return combined.toISOString();
  };

  const onDateChange = (event: any, newDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (newDate) {
      setSelectedDate(newDate);
      // Update the combined datetime
      const combinedDateTime = combineDateAndTime(newDate, selectedTime);
      handleInputChange('departureDateTime', combinedDateTime);
    }
  };

  const onTimeChange = (event: any, newTime?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (newTime) {
      setSelectedTime(newTime);
      // Update the combined datetime
      const combinedDateTime = combineDateAndTime(selectedDate, newTime);
      handleInputChange('departureDateTime', combinedDateTime);
    }
  };

  const validateForm = (): boolean => {
    if (!formData.startLocation.trim()) {
      Alert.alert('Error', 'Please enter a starting location');
      return false;
    }
    if (!formData.destination.trim()) {
      Alert.alert('Error', 'Please enter a destination');
      return false;
    }
    if (!formData.departureDateTime.trim()) {
      Alert.alert('Error', 'Please select departure date and time');
      return false;
    }
    if (formData.maxPassengers < 1 || formData.maxPassengers > 10) {
      Alert.alert('Error', 'Number of passengers must be between 1 and 10');
      return false;
    }
    if (formData.costPerPerson < 0) {
      Alert.alert('Error', 'Cost per person cannot be negative');
      return false;
    }
    return true;
  };

  const handleCreateTrip = async () => {
    if (!validateForm()) return;

    if (!user) {
      Alert.alert('Error', 'You must be logged in to create a trip');
      return;
    }

    setLoading(true);
    try {
      await tripsService.createTrip(formData, user.$id, user.name, user.email);

      Alert.alert(
        'Success',
        'Trip created successfully!',
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setFormData({
                startLocation: '',
                destination: '',
                departureDateTime: '',
                maxPassengers: 1,
                costPerPerson: 0,
                description: '',
              });
              setSelectedDate(new Date());
              setSelectedTime(new Date());
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create trip. Please try again.');
      console.error('Create trip error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-gray-50">
      <View className="p-6">
        <View className="mb-6">
          <Text className="text-2xl font-bold text-gray-800">Create a New Trip</Text>
          <Text className="text-gray-500 mt-1">Share your ride with fellow BITS students</Text>
        </View>

        {/* Starting Location */}
        <View className="mb-4">
          <Text className="text-sm font-semibold text-gray-700 mb-2">
            Starting Location <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-white rounded-lg border border-gray-300 px-4 py-3">
            <Ionicons name="location-outline" size={20} color="#64748b" />
            <TextInput
              className="flex-1 ml-3 text-base text-gray-800"
              placeholder="e.g., BITS Pilani Campus"
              value={formData.startLocation}
              onChangeText={(text) => handleInputChange('startLocation', text)}
            />
          </View>
        </View>

        {/* Destination */}
        <View className="mb-4">
          <Text className="text-sm font-semibold text-gray-700 mb-2">
            Destination <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-white rounded-lg border border-gray-300 px-4 py-3">
            <Ionicons name="flag-outline" size={20} color="#64748b" />
            <TextInput
              className="flex-1 ml-3 text-base text-gray-800"
              placeholder="e.g., Jaipur Railway Station"
              value={formData.destination}
              onChangeText={(text) => handleInputChange('destination', text)}
            />
          </View>
        </View>

        {/* Date and Time */}
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Date <Text className="text-red-500">*</Text>
            </Text>
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              className="flex-row items-center bg-white rounded-lg border border-gray-300 px-4 py-3"
            >
              <Ionicons name="calendar-outline" size={20} color="#64748b" />
              <Text className={`flex-1 ml-3 text-base ${formData.departureDateTime ? 'text-gray-800' : 'text-gray-400'}`}>
                {formData.departureDateTime ? formatDate(selectedDate) : 'DD/MM/YYYY'}
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Time <Text className="text-red-500">*</Text>
            </Text>
            <TouchableOpacity
              onPress={() => setShowTimePicker(true)}
              className="flex-row items-center bg-white rounded-lg border border-gray-300 px-4 py-3"
            >
              <Ionicons name="time-outline" size={20} color="#64748b" />
              <Text className={`flex-1 ml-3 text-base ${formData.departureDateTime ? 'text-gray-800' : 'text-gray-400'}`}>
                {formData.departureDateTime ? formatTime(selectedTime) : 'HH:MM'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* Time Picker */}
        {showTimePicker && (
          <DateTimePicker
            value={selectedTime}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onTimeChange}
          />
        )}

        {/* Max Passengers */}
        <View className="mb-4">
          <Text className="text-sm font-semibold text-gray-700 mb-2">
            Maximum Passengers <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-white rounded-lg border border-gray-300 px-4 py-3">
            <Ionicons name="people-outline" size={20} color="#64748b" />
            <TextInput
              className="flex-1 ml-3 text-base text-gray-800"
              placeholder="e.g., 4"
              keyboardType="numeric"
              value={formData.maxPassengers.toString()}
              onChangeText={(text) => handleInputChange('maxPassengers', parseInt(text) || 0)}
            />
          </View>
          <Text className="text-xs text-gray-500 mt-1">Including yourself</Text>
        </View>

        {/* Cost Per Person */}
        <View className="mb-4">
          <Text className="text-sm font-semibold text-gray-700 mb-2">
            Cost Per Person (₹) <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-white rounded-lg border border-gray-300 px-4 py-3">
            <Ionicons name="cash-outline" size={20} color="#64748b" />
            <TextInput
              className="flex-1 ml-3 text-base text-gray-800"
              placeholder="e.g., 200"
              keyboardType="numeric"
              value={formData.costPerPerson.toString()}
              onChangeText={(text) => handleInputChange('costPerPerson', parseFloat(text) || 0)}
            />
          </View>
          {formData.maxPassengers > 0 && formData.costPerPerson > 0 && (
            <Text className="text-xs text-blue-600 mt-1">
              Total trip cost: ₹{formData.maxPassengers * formData.costPerPerson}
            </Text>
          )}
        </View>

        {/* Description */}
        <View className="mb-6">
          <Text className="text-sm font-semibold text-gray-700 mb-2">
            Additional Details (Optional)
          </Text>
          <View className="bg-white rounded-lg border border-gray-300 px-4 py-3">
            <TextInput
              className="text-base text-gray-800 min-h-[80px]"
              placeholder="Any specific details about the trip..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={formData.description}
              onChangeText={(text) => handleInputChange('description', text)}
            />
          </View>
        </View>

        {/* Create Button */}
        <TouchableOpacity
          className={`rounded-lg py-4 ${loading ? 'bg-blue-400' : 'bg-blue-600'}`}
          onPress={handleCreateTrip}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white text-center text-base font-semibold">
              Create Trip
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
