/** Shape of GET /api/me (Spring's ProfileResponse). */
export interface Profile {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  city: string | null;
  role: "CUSTOMER" | "ORGANIZER" | "ADMIN";
  authProvider: "LOCAL" | "GOOGLE";
  hasPassword: boolean;
  googleLinked: boolean;
  emailVerified: boolean;
  notifications: { booking: boolean; onSale: boolean; reminder: boolean };
  memberSince: string;
}

export type NotificationKey = keyof Profile["notifications"];

export const CITIES = [
  "Colombo", "Kandy", "Galle", "Jaffna", "Negombo", "Kurunegala",
  "Matara", "Anuradhapura", "Batticaloa", "Trincomalee", "Other",
];
