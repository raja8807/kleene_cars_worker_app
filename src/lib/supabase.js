import { AppState } from 'react-native';
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Access environment variables directly if using Expo, or fallback to placeholders
const updateSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://qvrcnwysdmzysggaaipz.supabase.co';
const updateSupabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF2cmNud3lzZG16eXNnZ2FhaXB6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA2MjQ2OTgsImV4cCI6MjA4NjIwMDY5OH0.gZrWBqXgt_EHRcdVKX7PZ3Xhq4KeTV2WNobDKMCLsHo';

export const supabase = createClient(updateSupabaseUrl, updateSupabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

// Tells Supabase Auth to continuously refresh the session automatically
// if the app is in the foreground. When this is added, you will continue
// to receive `onAuthStateChange` events with the `TOKEN_REFRESHED` or
// `SIGNED_OUT` event if the user's session is terminated. This should
// only be registered once.
AppState.addEventListener('change', (state) => {
    if (state === 'active') {
        supabase.auth.startAutoRefresh();
    } else {
        supabase.auth.stopAutoRefresh();
    }
});
