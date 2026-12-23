export const categories = [
  "Electronics",
  "Stationery",
  "Furniture",
  "Kitchen",
  "Supplies",
];
export const limit = 999999;
export function status({ quantity, minimum }) {
  return quantity === 0
    ? "Out of stock"
    : quantity <= minimum
      ? "Low stock"
      : "In stock";
}
