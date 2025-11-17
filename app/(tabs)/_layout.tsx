import React, { useEffect } from 'react';
import {Image, Platform} from 'react-native';
import {Tabs, router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {icons} from '@/constants/icons';
import { useAuth } from '@/contexts/AuthContext';

export default function TabsLayout() {
    const { user, loading } = useAuth();

    useEffect(() => {
        // Redirect to login if not authenticated
        if (!loading && !user) {
            router.replace('/login');
        }
    }, [user, loading]);

    // Show nothing while checking auth
    if (loading || !user) {
        return null;
    }

    return (
        <Tabs
            initialRouteName="your-trips"
            screenOptions={{
                headerShown: true,
                headerTitle: () => (
                    <Image
                        source={icons.logo}
                        style={{width: 120, height: 32, resizeMode: 'contain'}}
                    />
                ),
                headerTitleAlign: 'center',
                tabBarActiveTintColor: '#2563eb',
                tabBarInactiveTintColor: '#94a3b8',
            }}
            screenListeners={{
                tabPress: async () => {
                    if (Platform.OS !== 'web') {
                        try {
                            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        } catch {
                        }
                    }
                },
                tabLongPress: async () => {
                    if (Platform.OS !== 'web') {
                        try {
                            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        } catch {
                        }
                    }
                },
            }}
        >
            <Tabs.Screen
                name="your-trips"
                options={{
                    title: 'Your Trips',
                    tabBarIcon: ({color, size}) => (
                        <Ionicons name="list-outline" size={size ?? 22} color={color}/>
                    ),
                }}
            />

            <Tabs.Screen
                name="find-trip"
                options={{
                    title: 'Find a Trip',
                    tabBarIcon: ({color, size}) => (
                        <Ionicons name="search-outline" size={size ?? 22} color={color}/>
                    ),
                }}
            />

            <Tabs.Screen
                name="create-trip"
                options={{
                    title: 'Create Trip',
                    tabBarIcon: ({color, size}) => (
                        <Ionicons name="add-circle-outline" size={size ?? 22} color={color}/>
                    ),
                }}
            />

            <Tabs.Screen
                name="settings"
                options={{
                    title: 'Settings',
                    tabBarIcon: ({color, size}) => (
                        <Ionicons name="settings-outline" size={size ?? 22} color={color}/>
                    ),
                }}
            />

            <Tabs.Screen
                name="inbox"
                options={{
                    href: null,
                }}
            />
        </Tabs>
    );
}
