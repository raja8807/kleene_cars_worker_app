/**
 * Calculates the price breakdown for an order based on its items and resource availability.
 * @param {Object} order - The order object containing order_items.
 * @returns {Object} - An object with subtotal, resourceCharges, and totalAmount.
 */
export const calculateOrderPrice = (order) => {
    let resourceCharges = 0;
    let baseSubtotal = 0;

    order?.order_items?.forEach((item) => {
        // Use price from order_item (locked at time of order)
        const itemBasePrice = Number(item.price || 0);
        baseSubtotal += itemBasePrice;

        // If it's a service and we have the service details (ServiceDetail from Supabase)
        if (item.item_type === "service" && item.ServiceDetail) {
            if (item.ServiceDetail.water_required && !item.water_available) {
                resourceCharges += Number(item.ServiceDetail.water_price || 0);
            }
            if (
                item.ServiceDetail.electricity_required &&
                !item.electricity_available
            ) {
                resourceCharges += Number(item.ServiceDetail.electricity_price || 0);
            }
        }
    });

    const subtotal = baseSubtotal;
    const totalAmount = subtotal + resourceCharges;

    return { subtotal, resourceCharges, totalAmount };
};
