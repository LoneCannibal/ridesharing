import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Trip, formatTripDate, searchTripsLocal } from '../../services/trips';

function ResultCard({ trip, onRequest }: { trip: Trip; onRequest: (trip: Trip) => void }) {
  const { date, time } = formatTripDate(trip.datetime);
  const isFull = trip.membersJoined >= trip.membersMax;
  return (
    <View className="bg-white border border-slate-200 rounded-xl p-4 mb-3 shadow-sm">
      <View className="flex-row justify-between items-center">
        <Text className="text-slate-900 font-semibold">{trip.from} → {trip.to}</Text>
        <Text className={`text-xs ${isFull ? 'text-rose-600' : 'text-emerald-600'} font-medium`}>
          {trip.membersJoined}/{trip.membersMax}
        </Text>
      </View>
      <View className="mt-2">
        <Text className="text-slate-600 text-xs">{date}</Text>
        <Text className="text-slate-700 font-medium mt-0.5">{time}</Text>
      </View>
      <View className="mt-3">
        <TouchableOpacity
          className={`rounded-lg px-3 py-2 ${isFull ? 'bg-slate-200' : 'bg-blue-600'}`}
          disabled={isFull}
          onPress={() => onRequest(trip)}
        >
          <Text className={`text-center text-sm ${isFull ? 'text-slate-500' : 'text-white'} font-semibold`}>
            {isFull ? 'Full' : 'Request to join'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function FindTripScreen() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Trip[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onSearch = async () => {
    try {
      setError(null);
      setLoading(true);
      const data = await searchTripsLocal(from, to);
      setResults(data);
    } catch (e: any) {
      setError(e?.message || 'Failed to search trips');
    } finally {
      setLoading(false);
    }
  };

  const onClear = () => {
    setFrom('');
    setTo('');
    setResults([]);
    setError(null);
  };

  const onRequest = (trip: Trip) => {
    // Placeholder: wire to request/join flow later
    console.log('Request to join trip', trip.id);
  };

  const renderItem = ({ item }: { item: Trip }) => (
    <ResultCard trip={item} onRequest={onRequest} />
  );

  return (
    <View className="flex-1 bg-slate-50">
      <View className="px-4 pt-4 pb-2">
        <Text className="text-2xl font-bold text-slate-900">Find a Trip</Text>
      </View>

      <View className="px-4">
        <View className="bg-white border border-slate-200 rounded-xl p-3 mb-3">
          <Text className="text-slate-700 text-xs mb-1">From</Text>
          <TextInput
            className="border border-slate-200 rounded-lg px-3 py-2 mb-3"
            placeholder="Enter origin"
            value={from}
            onChangeText={setFrom}
            autoCapitalize="words"
            returnKeyType="next"
          />
          <Text className="text-slate-700 text-xs mb-1">To</Text>
          <TextInput
            className="border border-slate-200 rounded-lg px-3 py-2"
            placeholder="Enter destination"
            value={to}
            onChangeText={setTo}
            autoCapitalize="words"
            returnKeyType="search"
            onSubmitEditing={onSearch}
          />
          <View className="flex-row gap-3 mt-3">
            <TouchableOpacity className="flex-1 bg-blue-600 rounded-lg py-3" onPress={onSearch}>
              <Text className="text-center text-white font-semibold">Search</Text>
            </TouchableOpacity>
            <TouchableOpacity className="px-4 py-3 rounded-lg border border-slate-300 bg-white" onPress={onClear}>
              <Text className="text-slate-700 font-medium">Clear</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {loading && (
        <View className="px-4">
          <View className="bg-white border border-slate-200 rounded-xl p-4 mb-3 items-center">
            <ActivityIndicator />
            <Text className="text-slate-600 mt-2">Searching…</Text>
          </View>
        </View>
      )}

      {!!error && (
        <View className="px-4">
          <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-3">
            <Text className="text-rose-700 text-sm">{error}</Text>
          </View>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, paddingTop: 8 }}
        ListEmptyComponent={!loading && (
          <Text className="text-slate-500 text-sm px-4">No results. Enter From/To and tap Search.</Text>
        )}
      />
    </View>
  );
}
