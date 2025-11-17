import React from 'react';
import { View, Text } from 'react-native';

export default function InboxScreen() {
    return (
        <View className="flex-1 items-center justify-center bg-white">
            <Text className="text-xl font-semibold">Inbox</Text>
            <Text className="text-slate-500 mt-2">Your Messages and Trip Request will appear here</Text>
        </View>
    );
}
