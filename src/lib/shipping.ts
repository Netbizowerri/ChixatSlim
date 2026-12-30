export interface ShippingRegion {
  id: string;
  group: string;
  label: string;
  fee: number;
}

export const SHIPPING_REGIONS: ShippingRegion[] = [
  // Nigeria
  { id: "west", group: "Nigeria", label: "West", fee: 5000 },
  { id: "north", group: "Nigeria", label: "North", fee: 7000 },
  { id: "east", group: "Nigeria", label: "East", fee: 3000 },
  { id: "middle-belt", group: "Nigeria", label: "Middle Belt", fee: 5000 },
  // International
  { id: "usa", group: "International", label: "USA", fee: 110000 },
  { id: "uk", group: "International", label: "UK", fee: 90000 },
  { id: "germany", group: "International", label: "Germany", fee: 130000 },
  { id: "france", group: "International", label: "France", fee: 120000 },
  { id: "other", group: "International", label: "Any other country", fee: 120000 },
];

export const SHIPPING_GROUPS = ["Nigeria", "International"];

export function getShippingRegion(id: string): ShippingRegion | undefined {
  return SHIPPING_REGIONS.find((r) => r.id === id);
}
