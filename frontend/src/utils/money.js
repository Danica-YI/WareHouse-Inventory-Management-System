// Format a dollar amount with two decimals: 18.5 -> $18.50
export const money = (value) => `$${(Number(value) || 0).toFixed(2)}`;
