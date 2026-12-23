import { categories } from "./items.js";
import { opening } from "./schema.js";
export function sampleItems() {
  const samples = [
    ["Wireless Mouse", "EL-001", 0, 24, 10],
    ["A5 Grid Notebook", "ST-002", 1, 6, 10],
    ["Desk Lamp", "FU-003", 2, 0, 4],
    ["USB-C Hub", "EL-004", 0, 16, 5],
    ["Coffee Beans", "KT-005", 3, 3, 5],
    ["Packing Tape", "SU-006", 4, 32, 10],
    ["Office Chair", "FU-007", 2, 8, 3],
    ["Ballpoint Pens", "ST-008", 1, 45, 20],
    ["HDMI Cable", "EL-009", 0, 0, 5],
    ["Paper Cups", "KT-010", 3, 90, 30],
    ["Monitor Stand", "FU-011", 2, 4, 4],
    ["Shipping Labels", "SU-012", 4, 72, 20],
  ];
  return samples.map(([name, sku, index, quantity, minimum]) =>
    opening({ name, sku, category: categories[index], quantity, minimum }),
  );
}
