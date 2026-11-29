export const validOrder = {
  customer: { name: "Awa Diallo", email: "awa@example.com", phone: "+32 470 12 34 56" },
  zone: "brussels",
  address: { street: "Rue Royale 10", postalCode: "1000", city: "Bruxelles" },
  date: "2026-12-10",
  slot: "afternoon",
  promoCode: "",
  notes: "",
  acceptTerms: true,
  lines: [{ kind: "product", productId: "macaron", qty: 24 }],
};

export const validQuote = {
  contact: { name: "Awa Diallo", email: "awa@example.com", phone: "" },
  eventType: "wedding",
  eventDate: "2027-06-12",
  guests: 120,
  location: "Bruxelles",
  budget: "2500-5000",
  services: ["sweets", "decoration"],
  packageId: "prestige",
  cake: { type: "wedding", servings: 120, tiers: 3, flavors: ["vanilla", "passion"], frosting: "buttercream", style: "floral" },
  items: [{ kind: "product", productId: "macaron", qty: 120 }],
};
