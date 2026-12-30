// src/lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getBikeExpensesTotal = (bike: {
  expenses?: { amount: number }[];
  expense?: number;
}): number =>
  Array.isArray(bike.expenses)
    ? bike.expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0)
    : Number(bike.expense || 0);

export const getBikeTotalCost = (bike: {
  purchasePrice?: number;
  pendingChallan?: number;
  expenses?: { amount: number }[];
  expense?: number;
}): number =>
  Number(bike.purchasePrice || 0) +
  Number(bike.pendingChallan || 0) +
  getBikeExpensesTotal(bike);

  export type BikeSortOption =
  | "date-desc"
  | "date-asc"
  | "price-desc"
  | "price-asc"
  | "name-asc"
  | "name-desc";

export const sortBikes = <
  T extends {
    make?: string;
    model?: string;
    purchaseDate?: string;
    createdAt?: number;
    purchasePrice?: number;
    pendingChallan?: number;
    expenses?: { amount: number }[];
    expense?: number;
  }
>(
  list: T[],
  sortBy: BikeSortOption = "date-desc"
): T[] => {
  return [...list].sort((a, b) => {
    if (sortBy === "price-desc") {
      return getBikeTotalCost(b) - getBikeTotalCost(a);
    }
    if (sortBy === "price-asc") {
      return getBikeTotalCost(a) - getBikeTotalCost(b);
    }
    if (sortBy === "name-asc" || sortBy === "name-desc") {
      const nameA = `${a.make || ""} ${a.model || ""}`.trim();
      const nameB = `${b.make || ""} ${b.model || ""}`.trim();
      const cmp = nameA.localeCompare(nameB, undefined, { sensitivity: "base" });
      return sortBy === "name-asc" ? cmp : -cmp;
    }

    // Default: Date (Latest to Oldest / Oldest to Latest)
    const dateA = new Date(a.purchaseDate || 0).getTime() || 0;
    const dateB = new Date(b.purchaseDate || 0).getTime() || 0;
    if (dateA !== dateB) {
      return sortBy === "date-asc" ? dateA - dateB : dateB - dateA;
    }
    // Same date-la 2 bikes vaangiruntha, latest createdAt first varum
    const createdDiff = (b.createdAt || 0) - (a.createdAt || 0);
    return sortBy === "date-asc" ? -createdDiff : createdDiff;
  });
};

export const formatOwnership = (count?: number): string => {
  if (!count || count < 1) return "";
  if (count === 1) return "1st Owner";
  if (count === 2) return "2nd Owner";
  if (count === 3) return "3rd Owner";
  if (count === 4) return "4th Owner";
  return `${count}th+ Owner`;
};