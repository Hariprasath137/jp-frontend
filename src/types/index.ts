// src/types/index.ts

export type PaymentMode = "cash" | "finance";

export interface Expense {
  id: string;
  description: string;
  amount: number;
  date: string;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  address?: string;
  idProofUrl?: string;
  documents?: BikeDocument[];
}

export interface BikeDocument {
  id: string;
  name: string;
  url: string;
}

export interface Bike {
  id?: string;

  // Basic Details
  make: string;
  model: string;
  year: string;
  regNo: string;
  kmDriven: number;
  ownershipCount?: number;
  pendingChallan: number;
  notes?: string;
  holdAmount?: number;
  holdCleared?: boolean;
  holdHistory?: HoldPayment[];

  // Purchase Details
  purchaseDate: string;
  purchasePrice: number;
  purchaseMode?: PaymentMode;
  sellerName: string;
  sellerPhone: string;

  // Stock Status
  status: "in-stock" | "sold" | "returned";
  expenses: Expense[];
  returnedDate?: string;
  returnReason?: string;

  // Media (Photos & Dynamic Docs)
  images: string[];
  documents?: BikeDocument[];

  // Legacy fields (Old bikes backward compatibility)
  rcFrontUrl?: string;
  rcBackUrl?: string;
  insuranceUrl?: string;
  sellerIdProofUrl?: string;

  // Sales Details
  soldDate?: string;
  soldPrice?: number;
  saleMode?: PaymentMode;
  financeProvider?: string;
  customer?: CustomerDetails;

  createdAt: number;
}

export interface HoldPayment {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export interface InvestmentEntry {
  id: string;
  type: "add" | "withdraw";
  amount: number;
  date: string; // Format: YYYY-MM-DD
  note?: string;
  createdAt: number;
}

export type MaintenanceCategory =
  | "Rent"
  | "Electricity"
  | "Salary"
  | "Water"
  | "Marketing"
  | "Maintenance"
  | "Other"
  | (string & {});

export interface MaintenanceExpense {
  id: string;
  category: MaintenanceCategory;
  title: string;
  amount: number;
  date: string; // Format: YYYY-MM-DD
  notes?: string;
  createdAt: number;
}
