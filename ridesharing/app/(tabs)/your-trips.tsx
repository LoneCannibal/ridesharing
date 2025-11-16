import React, { useMemo } from 'react';
import { View, Text, FlatList } from 'react-native';

// Type for a trip item
interface Trip {
  id: string;
  datetime: string; // ISO string
  from: string;
  to: string;
  membersJoined: number;
  membersMax: number;
}

// Simple date formatting without extra deps
function formatDate(dtISO: string) {
  const d = new Date(dtISO);
  const date = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return { date, time };
}

function TripCard({ trip }: { trip: Trip }) {
  const { date, time } = formatDate(trip.datetime);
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
    </View>
  );
}

export default function YourTripsScreen() {
  // Demo data. Replace with real data from your backend when ready.
  const trips: Trip[] = [
    {
      id: '1',
      datetime: new Date(Date.now() + 1000 * 60 * 60 * 2).toISOString(), // in 2 hours
      from: 'Downtown',
      to: 'Airport',
      membersJoined: 2,
      membersMax: 3,
    },
    {
      id: '2',
      datetime: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // yesterday
      from: 'City Center',
      to: 'University',
      membersJoined: 3,
      membersMax: 4,
    },
    {
      id: '3',
      datetime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString(), // in 3 days
      from: 'Mall',
      to: 'Stadium',
      membersJoined: 4,
      membersMax: 4,
    },
  ];

  const now = Date.now();
  const { upcoming, past } = useMemo(() => {
    const upcomingTrips = trips.filter(t => new Date(t.datetime).getTime() >= now)
      .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
    const pastTrips = trips.filter(t => new Date(t.datetime).getTime() < now)
      .sort((a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime());
    return { upcoming: upcomingTrips, past: pastTrips };
  }, [now, trips]);

  const renderItem = ({ item }: { item: Trip }) => <TripCard trip={item} />;
  const keyExtractor = (item: Trip) => item.id;

  return (
    <View className="flex-1 bg-slate-50">
      <View className="px-4 pt-4 pb-2">
        <Text className="text-2xl font-bold text-slate-900">Your Trips</Text>
      </View>

      <FlatList
        data={upcoming}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }}
        ListHeaderComponent={
          <Text className="text-slate-700 font-semibold mb-2">Upcoming</Text>
        }
        ListEmptyComponent={
          <Text className="text-slate-500 text-sm mb-4">No upcoming trips.</Text>
        }
      />

      <FlatList
        data={past}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 0, paddingBottom: 24 }}
        ListHeaderComponent={
          <Text className="text-slate-700 font-semibold mb-2 mt-2">Past</Text>
        }
        ListEmptyComponent={
          <Text className="text-slate-500 text-sm">No past trips.</Text>
        }
      />
    </View>
  );
}
