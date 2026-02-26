import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useRef,
} from "react";
import * as Location from "expo-location";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";
import { Alert } from "react-native";

const LocationContext = createContext();

export const useLocation = () => useContext(LocationContext);

export const LocationProvider = ({ children }) => {
  const { userData } = useAuth();
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const subscriberRef = useRef(null);

  useEffect(() => {
    if (userData?.id) {
      startTracking();
    }
  }, [userData]);

  const startTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied");
        Alert.alert(
          "Permission Denied",
          "Allow location access to track your work.",
        );
        return;
      }

      setIsTracking(true);
      subscriberRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 10000,
          distanceInterval: 10,
        },
        (newLocation) => {
          setLocation(newLocation);
          updateWorkerLocation(newLocation.coords);
        },
      );
    } catch (err) {
      console.log("Error starting tracking:", err);
      setIsTracking(false);
    }
  };

  const stopTracking = () => {
    if (subscriberRef.current) {
      subscriberRef.current.remove();
      subscriberRef.current = null;
    }
    setIsTracking(false);
  };

  const updateWorkerLocation = async (coords) => {
    if (!userData?.id) return;

    try {
      const { error } = await supabase
        .from("workers")
        .update({
          latitude: coords.latitude,
          longitude: coords.longitude,
        })
        .eq("id", userData.id);

      if (error) {
        console.log("Error updating location in DB:", error);
      }
    } catch (err) {
      console.log("Error in updateWorkerLocation:", err);
    }
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        errorMsg,
        isTracking,
        startTracking,
        stopTracking,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};
