import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Colors } from "../styles/colors";

const OrderCard = ({ order, onStatusUpdate, isUpdating }) => {
  const navigation = useNavigation();

  const {
    id,
    status,
    scheduled_date,
    scheduled_time,
    users,
    vehicles,
    addresses,
    order_items,
  } = order;

  const customerName = users?.full_name || "Guest Customer";
  // const customerPhone = users?.phone;
  const vehicleText = vehicles
    ? `${vehicles.brand} ${vehicles.model} (${vehicles.number})`
    : "Vehicle info not available";
  const addressText = addresses
    ? [addresses.house, addresses.street, addresses.area, addresses.city]
      .filter(Boolean)
      .join(", ")
    : "Address not available";
  const serviceText =
    order_items?.map((item) => item.name).join(", ") || "Service";

  const getStatusColor = () => {
    const s = status?.trim();
    if (s === "Worker Assigned" || s === "Assigned") return Colors.warning;
    if (s === "Worker Reached Location" || s === "Reached Location") return Colors.primary;
    if (s === "Service Ongoing" || s === "Ongoing") return "#8B5CF6";
    if (s === "Completed") return Colors.success;
    if (s === "Cancelled") return Colors.error;
    return Colors.gray[500];
  };


  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => navigation.navigate("OrderDetails", { order })}
    >
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.orderIdContainer}>
            <Text style={styles.orderIdLabel}>Order ID</Text>
            <Text style={styles.orderId}>#{id.slice(0, 8).toUpperCase()}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor() + "15" },
            ]}
          >
            <Text style={[styles.statusText, { color: getStatusColor() }]}>
              {status}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Details */}
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <View style={styles.iconBox}>
              <Ionicons name="person" size={18} color={Colors.primary} />
            </View>
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Customer</Text>
              <Text style={styles.detailValue}>{customerName}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.iconBox}>
              <Ionicons name="car-sport" size={18} color={Colors.secondary} />
            </View>
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Vehicle & Service</Text>
              <Text style={styles.detailValue}>{vehicleText}</Text>
              <Text
                style={[
                  styles.detailValue,
                  { fontSize: 13, color: Colors.text.secondary },
                ]}
              >
                {serviceText}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.iconBox}>
              <Ionicons name="location" size={18} color={Colors.error} />
            </View>
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue} numberOfLines={3}>
                {addressText}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.iconBox}>
              <Ionicons name="calendar" size={18} color={Colors.warning} />
            </View>
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Schedule</Text>
              <Text style={styles.detailValue}>
                {new Date(scheduled_date).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}{" "}
                • {scheduled_time}
              </Text>
            </View>
          </View>

          {order.water_available && (
            <View style={styles.detailRow}>
              <View style={styles.iconBox}>
                <Ionicons name="water" size={18} color={Colors.primary} />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Water | Electricity</Text>
                <Text style={styles.detailValue}>
                  {order.water_available ? "Yes" : "No"} |{" "}
                  {order.electricity_available ? "Yes" : "No"}
                </Text>
              </View>
            </View>
          )}

          {(status?.toLowerCase().includes("assigned") || status === "Assigned") && (
            <TouchableOpacity
              style={[styles.reachedButton, isUpdating && styles.buttonDisabled]}
              onPress={() => onStatusUpdate(id, "Worker Reached Location")}
              activeOpacity={0.8}
              disabled={isUpdating}
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="location" size={18} color="#fff" />
                  <Text style={styles.reachedButtonText}>I Have Reached</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: Colors.card,
  },
  orderIdContainer: {
    flexDirection: "column",
  },
  orderIdLabel: {
    fontSize: 10,
    color: Colors.text.secondary,
    textTransform: "uppercase",
    fontWeight: "600",
  },
  orderId: {
    fontSize: 16,
    fontWeight: "bold",
    color: Colors.text.primary,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray[100],
    marginHorizontal: 16,
  },
  detailsContainer: {
    padding: 16,
    gap: 16,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.gray[50], // Very light gray background for icons
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.gray[100],
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text.primary,
    lineHeight: 20,
  },
  priceContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: Colors.text.secondary,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.primary,
  },
  reachedButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
    gap: 8,
  },
  reachedButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});

export default OrderCard;
