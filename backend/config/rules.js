export const BLOCKS = ["A", "B", "C", "D"];
export const ROLES = ["student", "warden", "guard", "admin"];

export const PASS_TYPES = {
  day: { label: "Day outing", maxDays: 0, returnHour: 21 },
  overnight: { label: "Overnight", maxDays: 2 },
  home: { label: "Home leave", maxDays: 15 },
  emergency: { label: "Emergency", maxDays: 3 },
};

export const EARLY_EXIT_MINUTES = 30;
export const LATE_WARNING_COUNT = 3;
export const LATE_WARNING_DAYS = 30;
