import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../lib/supabase';
import { Alert } from 'react-native';
import { registerForPushNotificationsAsync } from '../helpers/notificationHelper';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [session, setSession] = useState(null);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            if (session) {
                checkUserRole(session);
            } else {
                setLoading(false);
            }
        });

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('Auth event:', event);
            setSession(session);
            if (session) {
                checkUserRole(session);
                if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
                    handleRegisterToken(session);
                }
            } else {
                setUserData(null);
                setLoading(false);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const handleRegisterToken = async (session) => {
        try {
            const token = await registerForPushNotificationsAsync();
            if (token && session) {
                const EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL;

                await axios.put(`${EXPO_PUBLIC_API_URL}/api/workers/push-token`,
                    { pushToken: token },
                    { headers: { Authorization: `Bearer ${session.access_token}` } }
                );
                console.log('Push token registered successfully for worker');
            }
        } catch (error) {
            console.log('Error registering push token:', error);
        }
    };

    const checkUserRole = async (session) => {
        try {
            const { user } = session;
            const role = user.user_metadata?.role;

            // Fetch worker profile from 'workers' table
            await fetchWorkerProfile(user.id);

        } catch (error) {
            console.log('Error checking role:', error);
            setLoading(false);
        }
    };

    const fetchWorkerProfile = async (authUserId) => {
        try {
            const { data, error } = await supabase
                .from('workers')
                .select('*')
                .eq('auth_user_id', authUserId)
                .single();

            if (error && error.code !== 'PGRST116') {
                console.log('Error fetching worker profile:', error.message);
                Alert.alert('Error', 'Could not fetch worker profile.');
            }

            if (data) {
                setUserData(data);
            } else {
                // If role is worker but no profile exists
                Alert.alert('Error', 'No worker profile found for this user.');
                await logout();
            }
        } catch (error) {
            console.log('Unexpected error fetching profile:', error);
            setLoading(false);
        } finally {
            setLoading(false);
        }
    };

    const signIn = async (email, password) => {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password: password.trim(),
        });
        if (error) {
            console.log("Sign In Error:", error.message);
            throw error;
        }

        // Role check happens in onAuthStateChange
        return true;
    };

    const logout = async () => {
        try {
            if (session) {
                const EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL;
                await axios.put(`${EXPO_PUBLIC_API_URL}/api/workers/push-token`,
                    { pushToken: null },
                    { headers: { Authorization: `Bearer ${session.access_token}` } }
                );
                console.log('Push token cleared successfully for worker on logout');
            }
        } catch (error) {
            console.log('Error clearing push token for worker on logout:', error);
        }

        const { error } = await supabase.auth.signOut();
        if (error) console.log("Sign Out Error:", error.message);
    };

    return (
        <AuthContext.Provider value={{
            session,
            userData,
            loading,
            signIn,
            logout
        }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
