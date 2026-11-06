// Utility functions for role checks throughout the app
// Backend stores roles in lowercase (farmer, buyer, trader, fpo_admin, admin)
export const isAdmin = (role: string | undefined) => role === 'admin' || role === 'ADMIN';
export const isFarmer = (role: string | undefined) => role === 'farmer' || role === 'FARMER';
export const isTrader = (role: string | undefined) =>
  role === 'trader' || role === 'TRADER' || role === 'buyer' || role === 'BUYER';
export const isFpoAdmin = (role: string | undefined) => role === 'fpo_admin' || role === 'FPO_ADMIN';

