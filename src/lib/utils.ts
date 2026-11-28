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