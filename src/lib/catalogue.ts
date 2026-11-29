import type { Lang } from "./i18n";

export type Localized = Record<Lang, string>;

export const CATEGORIES = ["sweet", "savory", "mocktail", "drink"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Unit = "piece" | "glass" | "liter";

export interface Product {
  id: string;
  category: Category;
  /** Illustration only — not a photo of a real KEMATCH product. */
  emoji: string;
  name: Localized;
  description: Localized;
  /** Indicative price per unit, in integer cents (EUR). */
  priceCents: number;
  unit: Unit;
  minQty: number;
  alcoholic: boolean;
}

const p = (
  id: string,
  category: Category,
  emoji: string,
  priceCents: number,
  unit: Unit,
  minQty: number,
  name: Localized,
  description: Localized,
): Product => ({ id, category, emoji, priceCents, unit, minQty, name, description, alcoholic: false });

export const PRODUCTS: readonly Product[] = [
  // Sweet bites
  p("tartlet-strawberry", "sweet", "🍓", 180, "piece", 12,
    { fr: "Mini tartelette fraise", en: "Mini strawberry tartlet", nl: "Mini aardbeientaartje", es: "Mini tartaleta de fresa" },
    { fr: "Pâte sablée, crème vanille, fraises fraîches.", en: "Shortcrust, vanilla cream, fresh strawberries.", nl: "Zandtaartdeeg, vanilleroom, verse aardbeien.", es: "Masa quebrada, crema de vainilla, fresas frescas." }),
  p("eclair-chocolate", "sweet", "🍫", 170, "piece", 12,
    { fr: "Mini éclair chocolat", en: "Mini chocolate éclair", nl: "Mini chocolade-eclair", es: "Mini éclair de chocolate" },
    { fr: "Pâte à choux, crème pâtissière au chocolat noir.", en: "Choux pastry, dark chocolate custard.", nl: "Soezendeeg, banketbakkersroom met pure chocolade.", es: "Masa choux, crema pastelera de chocolate negro." }),
  p("macaron", "sweet", "🌈", 150, "piece", 12,
    { fr: "Macaron", en: "Macaron", nl: "Macaron", es: "Macaron" },
    { fr: "Parfums au choix : framboise, pistache, caramel.", en: "Flavours: raspberry, pistachio, caramel.", nl: "Smaken: framboos, pistache, karamel.", es: "Sabores: frambuesa, pistacho, caramelo." }),
  p("cheesecake-speculoos", "sweet", "🍰", 190, "piece", 12,
    { fr: "Mini cheesecake spéculoos", en: "Mini speculoos cheesecake", nl: "Mini speculaas-cheesecake", es: "Mini cheesecake de speculoos" },
    { fr: "Fond spéculoos, crème onctueuse au fromage frais.", en: "Speculoos base, creamy cheese filling.", nl: "Speculaasbodem, romige roomkaasvulling.", es: "Base de speculoos, crema suave de queso." }),
  p("verrine-tiramisu", "sweet", "☕", 250, "piece", 12,
    { fr: "Verrine tiramisu", en: "Tiramisu verrine", nl: "Tiramisu in glaasje", es: "Vasito de tiramisú" },
    { fr: "Mascarpone, biscuit imbibé au café, cacao.", en: "Mascarpone, coffee-soaked biscuit, cocoa.", nl: "Mascarpone, in koffie gedrenkt koekje, cacao.", es: "Mascarpone, bizcocho al café, cacao." }),
  p("cake-pop", "sweet", "🍭", 200, "piece", 12,
    { fr: "Cake pop", en: "Cake pop", nl: "Cake pop", es: "Cake pop" },
    { fr: "Bouchée de gâteau enrobée, couleurs de votre événement.", en: "Coated cake bite in your event colours.", nl: "Omhuld cakehapje in de kleuren van uw feest.", es: "Bocado de bizcocho bañado en los colores de su evento." }),
  // Savory bites
  p("burger-beef", "savory", "🍔", 350, "piece", 12,
    { fr: "Mini burger bœuf", en: "Mini beef burger", nl: "Mini rundvleesburger", es: "Mini hamburguesa de ternera" },
    { fr: "Bœuf haché, cheddar, sauce maison, pain brioché.", en: "Beef patty, cheddar, house sauce, brioche bun.", nl: "Rundvlees, cheddar, huissaus, briochebroodje.", es: "Ternera, cheddar, salsa de la casa, pan brioche." }),
  p("wrap-chicken", "savory", "🌯", 280, "piece", 12,
    { fr: "Mini wrap poulet", en: "Mini chicken wrap", nl: "Mini kipwrap", es: "Mini wrap de pollo" },
    { fr: "Poulet mariné, crudités, sauce yaourt.", en: "Marinated chicken, raw vegetables, yogurt sauce.", nl: "Gemarineerde kip, rauwkost, yoghurtsaus.", es: "Pollo marinado, verduras, salsa de yogur." }),
  p("samosa", "savory", "🥟", 150, "piece", 20,
    { fr: "Samoussa", en: "Samosa", nl: "Samosa", es: "Samosa" },
    { fr: "Feuilleté croustillant, bœuf ou légumes épicés.", en: "Crispy pastry, spiced beef or vegetables.", nl: "Krokant deeg, gekruid rundvlees of groenten.", es: "Hojaldre crujiente, ternera o verduras especiadas." }),
  p("quiche-cheese", "savory", "🥧", 160, "piece", 12,
    { fr: "Mini quiche fromage", en: "Mini cheese quiche", nl: "Mini kaasquiche", es: "Mini quiche de queso" },
    { fr: "Pâte brisée, appareil aux œufs et fromage.", en: "Shortcrust, egg and cheese filling.", nl: "Kruimeldeeg, vulling van ei en kaas.", es: "Masa quebrada, relleno de huevo y queso." }),
  p("skewer-chicken", "savory", "🍢", 220, "piece", 12,
    { fr: "Brochette de poulet", en: "Chicken skewer", nl: "Kippenspiesje", es: "Brocheta de pollo" },
    { fr: "Poulet grillé aux épices douces.", en: "Grilled chicken with mild spices.", nl: "Gegrilde kip met zachte kruiden.", es: "Pollo a la parrilla con especias suaves." }),
  p("canape-salmon", "savory", "🐟", 240, "piece", 12,
    { fr: "Canapé saumon fumé", en: "Smoked salmon canapé", nl: "Canapé met gerookte zalm", es: "Canapé de salmón ahumado" },
    { fr: "Pain de mie, fromage frais aux herbes, saumon fumé.", en: "Soft bread, herb cream cheese, smoked salmon.", nl: "Witbrood, kruidenroomkaas, gerookte zalm.", es: "Pan de molde, queso fresco a las hierbas, salmón ahumado." }),
  // Mocktails (no alcohol)
  p("virgin-mojito", "mocktail", "🍹", 450, "glass", 10,
    { fr: "Virgin Mojito", en: "Virgin Mojito", nl: "Virgin Mojito", es: "Virgin Mojito" },
    { fr: "Citron vert, menthe fraîche, sucre de canne, eau pétillante.", en: "Lime, fresh mint, cane sugar, sparkling water.", nl: "Limoen, verse munt, rietsuiker, bruiswater.", es: "Lima, menta fresca, azúcar de caña, agua con gas." }),
  p("virgin-pina-colada", "mocktail", "🥥", 500, "glass", 10,
    { fr: "Virgin Piña Colada", en: "Virgin Piña Colada", nl: "Virgin Piña Colada", es: "Virgin Piña Colada" },
    { fr: "Ananas, lait de coco, glace pilée.", en: "Pineapple, coconut milk, crushed ice.", nl: "Ananas, kokosmelk, crushed ijs.", es: "Piña, leche de coco, hielo picado." }),
  p("hibiscus-sunset", "mocktail", "🌺", 500, "glass", 10,
    { fr: "Hibiscus Sunset", en: "Hibiscus Sunset", nl: "Hibiscus Sunset", es: "Hibiscus Sunset" },
    { fr: "Infusion d'hibiscus, orange, touche de gingembre.", en: "Hibiscus infusion, orange, a hint of ginger.", nl: "Hibiscusthee, sinaasappel, vleugje gember.", es: "Infusión de hibisco, naranja, toque de jengibre." }),
  p("kematch-royal-dragon", "mocktail", "🐉", 650, "glass", 10,
    { fr: "KEMATCH Royal Dragon", en: "KEMATCH Royal Dragon", nl: "KEMATCH Royal Dragon", es: "KEMATCH Royal Dragon" },
    { fr: "Signature : fruit du dragon, litchi, citron vert.", en: "Signature: dragon fruit, lychee, lime.", nl: "Signature: drakenvrucht, lychee, limoen.", es: "Firma: pitahaya, lichi, lima." }),
  p("kematch-golden-passion", "mocktail", "✨", 600, "glass", 10,
    { fr: "KEMATCH Golden Passion", en: "KEMATCH Golden Passion", nl: "KEMATCH Golden Passion", es: "KEMATCH Golden Passion" },
    { fr: "Signature : fruit de la passion, mangue, vanille.", en: "Signature: passion fruit, mango, vanilla.", nl: "Signature: passievrucht, mango, vanille.", es: "Firma: maracuyá, mango, vainilla." }),
  p("pink-lemonade", "mocktail", "🍋", 400, "glass", 10,
    { fr: "Pink Lemonade", en: "Pink Lemonade", nl: "Pink Lemonade", es: "Pink Lemonade" },
    { fr: "Citron, framboise, eau pétillante.", en: "Lemon, raspberry, sparkling water.", nl: "Citroen, framboos, bruiswater.", es: "Limón, frambuesa, agua con gas." }),
  // Artisan drinks (per liter)
  p("bissap", "drink", "🌸", 900, "liter", 2,
    { fr: "Bissap", en: "Bissap (hibiscus juice)", nl: "Bissap (hibiscussap)", es: "Bissap (zumo de hibisco)" },
    { fr: "Jus de fleurs d'hibiscus, menthe, fait maison.", en: "Homemade hibiscus flower juice with mint.", nl: "Huisgemaakt hibiscussap met munt.", es: "Zumo casero de flor de hibisco con menta." }),
  p("ginger-juice", "drink", "🫚", 950, "liter", 2,
    { fr: "Jus de gingembre", en: "Ginger juice", nl: "Gembersap", es: "Zumo de jengibre" },
    { fr: "Gingembre frais pressé, citron, ananas.", en: "Freshly pressed ginger, lemon, pineapple.", nl: "Vers geperste gember, citroen, ananas.", es: "Jengibre fresco prensado, limón, piña." }),
  p("tamarind-juice", "drink", "🟤", 950, "liter", 2,
    { fr: "Jus de tamarin", en: "Tamarind juice", nl: "Tamarindesap", es: "Zumo de tamarindo" },
    { fr: "Tamarin, sucre de canne, épices douces.", en: "Tamarind, cane sugar, mild spices.", nl: "Tamarinde, rietsuiker, zachte kruiden.", es: "Tamarindo, azúcar de caña, especias suaves." }),
  p("mango-juice", "drink", "🥭", 1000, "liter", 2,
    { fr: "Jus de mangue", en: "Mango juice", nl: "Mangosap", es: "Zumo de mango" },
    { fr: "Mangues mûres mixées, sans colorant.", en: "Blended ripe mangoes, no colouring.", nl: "Gemixte rijpe mango's, zonder kleurstof.", es: "Mangos maduros triturados, sin colorantes." }),
  p("homemade-lemonade", "drink", "🍋", 800, "liter", 2,
    { fr: "Citronnade maison", en: "Homemade lemonade", nl: "Huisgemaakte limonade", es: "Limonada casera" },
    { fr: "Citrons pressés, menthe, sucre de canne.", en: "Pressed lemons, mint, cane sugar.", nl: "Geperste citroenen, munt, rietsuiker.", es: "Limones exprimidos, menta, azúcar de caña." }),
  p("tropical-punch", "drink", "🍍", 1100, "liter", 2,
    { fr: "Punch tropical sans alcool", en: "Alcohol-free tropical punch", nl: "Alcoholvrije tropische punch", es: "Ponche tropical sin alcohol" },
    { fr: "Ananas, mangue, passion, orange, grenadine.", en: "Pineapple, mango, passion fruit, orange, grenadine.", nl: "Ananas, mango, passievrucht, sinaasappel, grenadine.", es: "Piña, mango, maracuyá, naranja, granadina." }),
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((product) => product.id === id);
}

export function productsByCategory(category: Category | "all"): Product[] {
  return PRODUCTS.filter((product) => category === "all" || product.category === category);
}
