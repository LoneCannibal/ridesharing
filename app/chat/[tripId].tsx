import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { messagesService } from '@/services/messages';
import { tripsService } from '@/services/trips';
import { Message } from '@/types/message';
import { Trip } from '@/types/trip';

export default function ChatScreen() {
  const { tripId } = useLocalSearchParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [trip, setTrip] = useState<Trip | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!user || !tripId) {
      router.back();
      return;
    }

    fetchTripAndMessages();

    // Auto-refresh messages every 3 seconds
    const interval = setInterval(() => {
      fetchMessages();
    }, 3000);
    setRefreshInterval(interval);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [tripId, user]);

  const fetchTripAndMessages = async () => {
    try {
      setLoading(true);
      const [tripData, messagesData] = await Promise.all([
        tripsService.getTripById(tripId as string),
        messagesService.getTripMessages(tripId as string),
      ]);
      setTrip(tripData);
      setMessages(messagesData);
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Failed to load chat');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const messagesData = await messagesService.getTripMessages(tripId as string);
      setMessages(messagesData);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !user) return;

    const messageText = newMessage.trim();
    setNewMessage('');

    try {
      setSending(true);
      await messagesService.sendMessage(user.$id, user.name, {
        tripId: tripId as string,
        message: messageText,
      });

      // Immediately fetch new messages
      await fetchMessages();

      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
      setNewMessage(messageText); // Restore message on error
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-4">Loading chat...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-blue-600">
      <KeyboardAvoidingView
        className="flex-1 bg-gray-50"
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
        <View className="bg-blue-600 px-4 pt-12 pb-3">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => router.back()} className="mr-3">
              <Ionicons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
            <View className="flex-1">
              <Text className="text-white text-lg font-semibold">
                Trip Chat
              </Text>
              {trip && (
                <Text className="text-blue-100 text-sm">
                  {trip.startLocation} → {trip.destination}
                </Text>
              )}
            </View>
          </View>
        </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        className="flex-1 px-4 py-4"
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 ? (
          <View className="flex-1 items-center justify-center py-20">
            <Ionicons name="chatbubbles-outline" size={64} color="#cbd5e1" />
            <Text className="text-gray-500 mt-4 text-center">
              No messages yet
            </Text>
            <Text className="text-gray-400 text-sm mt-1 text-center">
              Start the conversation!
            </Text>
          </View>
        ) : (
          messages.map((message) => {
            const isMyMessage = message.senderId === user?.$id;
            return (
              <View
                key={message.$id}
                className={`mb-3 ${isMyMessage ? 'items-end' : 'items-start'}`}
              >
                {!isMyMessage && (
                  <Text className="text-xs text-gray-500 mb-1 ml-2">
                    {message.senderName}
                  </Text>
                )}
                <View
                  className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                    isMyMessage
                      ? 'bg-blue-600'
                      : 'bg-white border border-gray-200'
                  }`}
                >
                  <Text
                    className={`text-base ${
                      isMyMessage ? 'text-white' : 'text-gray-800'
                    }`}
                  >
                    {message.message}
                  </Text>
                  <Text
                    className={`text-xs mt-1 ${
                      isMyMessage ? 'text-blue-100' : 'text-gray-400'
                    }`}
                  >
                    {formatMessageTime(message.timestamp)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

        {/* Input - Raised from bottom for better accessibility */}
        <View className="bg-white border-t border-gray-200 px-4 pt-3 pb-10">
          <View className="flex-row items-center mb-2">
            <TextInput
              className="flex-1 bg-gray-100 rounded-full px-4 py-3 text-base mr-2"
              placeholder="Type a message..."
              value={newMessage}
              onChangeText={setNewMessage}
              multiline
              maxLength={500}
              style={{ maxHeight: 100 }}
            />
            <TouchableOpacity
              className={`w-12 h-12 rounded-full items-center justify-center ${
                newMessage.trim() && !sending ? 'bg-blue-600' : 'bg-gray-300'
              }`}
              onPress={handleSendMessage}
              disabled={!newMessage.trim() || sending}
            >
              {sending ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Ionicons
                  name="send"
                  size={20}
                  color="white"
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
