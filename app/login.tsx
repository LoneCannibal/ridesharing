import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import { authService } from '@/services/auth';

export default function LoginScreen() {
  const { user, login, loginWithEmail, refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      router.replace('/(tabs)/find-trip');
    }
  }, [user]);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);

      await login();

      // After OAuth completes, refresh user
      setTimeout(async () => {
        await refreshUser();
        router.replace('/(tabs)/find-trip');
      }, 2000);
    } catch (error: any) {
      console.error('Google login error:', error);
      Alert.alert('Error', error.message || 'Failed to login with Google');
      setLoading(false);
    }
  };

  const validateBitsEmail = (email: string): boolean => {
    // Check if email ends with @bits-pilani.ac.in (for all campuses)
    const bitsEmailPattern = /@[a-z]+\.bits-pilani\.ac\.in$/i;
    return bitsEmailPattern.test(email);
  };

  const handleEmailAuth = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    if (isSignUp && !name) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    // Validate BITS email for sign up
    if (isSignUp && !validateBitsEmail(email)) {
      Alert.alert(
        'Invalid Email',
        'Please use your BITS Pilani email address.\nAccepted formats:\n• @pilani.bits-pilani.ac.in\n• @goa.bits-pilani.ac.in\n• @hyderabad.bits-pilani.ac.in\n• @dubai.bits-pilani.ac.in'
      );
      return;
    }

    try {
      setLoading(true);

      if (isSignUp) {
        // Sign up
        await authService.createAccount(email, password, name);
        Alert.alert('Success', 'Account created successfully!');
      } else {
        // Login
        await loginWithEmail(email, password);
      }

      router.replace('/(tabs)/find-trip');
    } catch (error: any) {
      Alert.alert('Error', error.message || `Failed to ${isSignUp ? 'sign up' : 'login'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-blue-600"
    >
      <ScrollView contentContainerClassName="flex-grow">
        <View className="flex-1 justify-center px-6">
          {/* Logo/Header */}
          <View className="items-center mb-8">
            <View className="bg-white rounded-full p-4 mb-4">
              <Ionicons name="car" size={48} color="#2563eb" />
            </View>
            <Text className="text-white text-3xl font-bold mb-2">
              BITS Rideshare
            </Text>
            <Text className="text-blue-100 text-center text-base">
              Share rides, save money, make friends
            </Text>
          </View>

          {/* Login Form */}
          <View className="bg-white rounded-2xl p-6 mb-4">
            <Text className="text-2xl font-bold text-gray-800 mb-6 text-center">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </Text>

            {isSignUp && (
              <View className="mb-4">
                <Text className="text-sm font-semibold text-gray-700 mb-2">
                  Full Name
                </Text>
                <TextInput
                  className="bg-gray-100 rounded-lg px-4 py-3 text-base"
                  placeholder="Enter your name"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View className="mb-4">
              <Text className="text-sm font-semibold text-gray-700 mb-2">
                Email {isSignUp && <Text className="text-xs text-gray-500">(BITS email required)</Text>}
              </Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-base"
                placeholder={isSignUp ? "name@pilani.bits-pilani.ac.in" : "your.email@pilani.bits-pilani.ac.in"}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              {isSignUp && (
                <Text className="text-xs text-gray-500 mt-1">
                  Use your BITS Pilani institutional email
                </Text>
              )}
            </View>

            <View className="mb-6">
              <Text className="text-sm font-semibold text-gray-700 mb-2">
                Password
              </Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3 text-base"
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            <TouchableOpacity
              className="bg-blue-600 rounded-lg py-4 mb-4"
              onPress={handleEmailAuth}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white text-center font-semibold text-base">
                  {isSignUp ? 'Sign Up' : 'Login'}
                </Text>
              )}
            </TouchableOpacity>

            {Platform.OS === 'web' && (
              <>
                <View className="flex-row items-center mb-4">
                  <View className="flex-1 h-px bg-gray-300" />
                  <Text className="mx-4 text-gray-500 text-sm">OR</Text>
                  <View className="flex-1 h-px bg-gray-300" />
                </View>

                <TouchableOpacity
                  className="bg-white border-2 border-gray-300 rounded-lg py-3 flex-row items-center justify-center"
                  onPress={handleGoogleLogin}
                  disabled={loading}
                >
                  <Ionicons name="logo-google" size={20} color="#DB4437" />
                  <Text className="ml-2 text-gray-700 font-semibold">
                    Continue with Google
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              className="mt-4"
              onPress={() => setIsSignUp(!isSignUp)}
            >
              <Text className="text-center text-gray-600">
                {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
                <Text className="text-blue-600 font-semibold">
                  {isSignUp ? 'Login' : 'Sign Up'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <Text className="text-blue-100 text-center text-sm">
            By continuing, you agree to our Terms of Service{'\n'}
            and Privacy Policy
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
