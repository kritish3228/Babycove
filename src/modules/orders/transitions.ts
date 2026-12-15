import type { OrderStatus } from "@prisma/client";

const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  FULFILLED: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
) {
  return allowedTransitions[fromStatus].includes(toStatus);
}

export function isOrderCancellation(status: OrderStatus) {
  return status === "CANCELLED";
}

export function consumesOrderReservation(status: OrderStatus) {
  return status === "SHIPPED";
}
