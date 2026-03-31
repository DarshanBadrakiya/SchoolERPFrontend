import { format, formatDistanceToNow } from "date-fns";

export const formatDate = (date, fmt = "dd MMM yyyy") => {
  if (!date) return "—";
  return format(new Date(date), fmt);
};

export const formatDateTime = (date) => {
  if (!date) return "—";
  return format(new Date(date), "dd MMM yyyy, hh:mm a");
};

export const formatRelativeTime = (date) => {
  if (!date) return "—";
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const formatCurrency = (amount, currency = "INR") => {
  if (amount === null || amount === undefined) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatPercentage = (value) => {
  if (value === null || value === undefined) return "—";
  return `${value}%`;
};

export const getInitials = (firstName, lastName) => {
  return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
};