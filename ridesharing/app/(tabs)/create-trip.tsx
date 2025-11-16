import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

export default function CreateTripScreen() {
  const router = useRouter();

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState(''); // yyyy-mm-dd
  const [time, setTime] = useState(''); // HH:mm
  const [maxPeople, setMaxPeople] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Local picker support
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDateObj, setSelectedDateObj] = useState<Date | null>(null);
  const [selectedTimeObj, setSelectedTimeObj] = useState<Date | null>(null);

  function pad2(n: number) { return n.toString().padStart(2, '0'); }
  function fmtDate(d: Date) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function fmtTime(d: Date) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!from.trim()) e.from = 'Required';
    if (!to.trim()) e.to = 'Required';
    if (!date.trim()) e.date = 'Required';
    if (!time.trim()) e.time = 'Required';
    const mp = Number(maxPeople);
    if (!maxPeople.trim()) e.max = 'Required';
    else if (!Number.isInteger(mp) || mp < 1) e.max = 'Enter a positive whole number';
    return e;
  }, [from, to, date, time, maxPeople]);

  function getISODateTime(): string | null {
    if (errors.date || errors.time) return null;
    // Combine local date and time to ISO string
    try {
      const [y, m, d] = date.split('-').map(Number);
      const [hh, mm] = time.split(':').map(Number);
      const dt = new Date(y, (m - 1), d, hh, mm);
      return dt.toISOString();
    } catch {
      return null;
    }
  }

  // Handlers for pickers
  const onChangeDate = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (event.type === 'dismissed') return;
    if (selected) {
      setSelectedDateObj(selected);
      setDate(fmtDate(selected));
    }
  };

  const onChangeTime = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowTimePicker(false);
    if (event.type === 'dismissed') return;
    if (selected) {
      setSelectedTimeObj(selected);
      setTime(fmtTime(selected));
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(errors).length > 0) {
      Alert.alert('Check inputs', 'Please fix the highlighted fields.');
      return;
    }
    const iso = getISODateTime();
    if (!iso) {
      Alert.alert('Invalid date/time', 'Please check date and time formats.');
      return;
    }

    try {
      setSubmitting(true);
      // TODO: Replace with backend persistence (Appwrite/your API)
      // For now, show a confirmation and navigate back to Your Trips
      Alert.alert('Trip created', `From ${from} to ${to} on ${date} at ${time} for up to ${maxPeople} people.`);

      // Reset form
      setFrom('');
      setTo('');
      setDate('');
      setTime('');
      setMaxPeople('');
      setSelectedDateObj(null);
      setSelectedTimeObj(null);
      setShowDatePicker(false);
      setShowTimePicker(false);

      // Navigate to Your Trips tab
      try {
        router.push('/(tabs)/your-trips');
      } catch {}
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create trip.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-slate-50" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text className="text-2xl font-bold text-slate-900 mb-4">Create Trip</Text>

        <View className="mb-4">
          <Text className="text-slate-700 mb-1">From</Text>
          <TextInput
            value={from}
            onChangeText={setFrom}
            placeholder="Pickup location"
            className={`bg-white border rounded-lg px-3 py-3 ${errors.from ? 'border-rose-400' : 'border-slate-200'}`}
            autoCapitalize="words"
            returnKeyType="next"
          />
          {errors.from ? <Text className="text-rose-600 text-xs mt-1">{errors.from}</Text> : null}
        </View>

        <View className="mb-4">
          <Text className="text-slate-700 mb-1">To</Text>
          <TextInput
            value={to}
            onChangeText={setTo}
            placeholder="Drop-off location"
            className={`bg-white border rounded-lg px-3 py-3 ${errors.to ? 'border-rose-400' : 'border-slate-200'}`}
            autoCapitalize="words"
            returnKeyType="next"
          />
          {errors.to ? <Text className="text-rose-600 text-xs mt-1">{errors.to}</Text> : null}
        </View>

        <View className="flex-row gap-3 mb-4">
          <View className="flex-1">
            <Text className="text-slate-700 mb-1">Date</Text>
            <Pressable
              onPress={() => setShowDatePicker(true)}
              className={`bg-white border rounded-lg px-3 py-3 ${errors.date ? 'border-rose-400' : 'border-slate-200'}`}
            >
              <Text className={`text-base ${date ? 'text-slate-900' : 'text-slate-400'}`}>
                {date || new Date().toISOString().slice(0, 10)}
              </Text>
            </Pressable>
            {showDatePicker && Platform.OS !== 'web' ? (
              <DateTimePicker
                value={selectedDateObj ?? new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onChangeDate}
              />
            ) : null}
            {errors.date ? <Text className="text-rose-600 text-xs mt-1">{errors.date}</Text> : null}
          </View>
          <View className="flex-1">
            <Text className="text-slate-700 mb-1">Time</Text>
            <Pressable
              onPress={() => setShowTimePicker(true)}
              className={`bg-white border rounded-lg px-3 py-3 ${errors.time ? 'border-rose-400' : 'border-slate-200'}`}
            >
              <Text className={`text-base ${time ? 'text-slate-900' : 'text-slate-400'}`}>
                {time || '13:30'}
              </Text>
            </Pressable>
            {showTimePicker && Platform.OS !== 'web' ? (
              <DateTimePicker
                value={selectedTimeObj ?? new Date()}
                mode="time"
                is24Hour={true}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onChangeTime}
              />
            ) : null}
            {errors.time ? <Text className="text-rose-600 text-xs mt-1">{errors.time}</Text> : null}
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-slate-700 mb-1">Max people</Text>
          <TextInput
            value={maxPeople}
            onChangeText={(t) => setMaxPeople(t.replace(/[^0-9]/g, ''))}
            placeholder="e.g. 3"
            keyboardType="number-pad"
            className={`bg-white border rounded-lg px-3 py-3 ${errors.max ? 'border-rose-400' : 'border-slate-200'}`}
            maxLength={2}
          />
          {errors.max ? <Text className="text-rose-600 text-xs mt-1">{errors.max}</Text> : null}
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          className={`rounded-lg px-4 py-3 items-center ${submitting || Object.keys(errors).length > 0 ? 'bg-slate-300' : 'bg-blue-600'}`}
        >
          <Text className="text-white font-semibold">{submitting ? 'Creating...' : 'Create Trip'}</Text>
        </Pressable>

        <Text className="text-slate-500 text-xs mt-3">
          Tip: Tap the Date or Time fields to open the native picker.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
