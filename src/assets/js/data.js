// Fixed demo content. Copy marked `approval` needs the client's sign-off.

export const PRODUCT = {
  id: "ube-powder",
  name: "Ube powder",
  packs: [
    { id: "100g", label: "100g", pouches: 1, price: 1299, contents: "1 x 100g pouch", photo: "One 100g pouch, front, on cream" },
    { id: "200g", label: "200g", pouches: 2, price: 2499, contents: "2 x 100g pouches", photo: "Two 100g pouches side by side" },
    { id: "300g", label: "300g", pouches: 3, price: 3699, contents: "3 x 100g pouches", photo: "Three 100g pouches, fanned" },
  ],
};

export const FILTERS = ["Drinks", "Bakes", "Desserts"];

// Method and amounts for the latte come from the client's own post (ubeba.co.uk, Dec 2025).
// The other five are listed for the grid; their full pages move over in the full build.
export const RECIPES = [
  {
    slug: "ube-latte",
    title: "Ube latte",
    filters: ["Drinks"],
    time: "5 min",
    timeISO: "PT5M",
    serves: 1,
    intro: "Hot or iced, with dairy or any plant milk. Make a smooth paste first, so the powder never clumps.",
    photo: "Iced ube latte in a clear glass, layers visible",
    ingredients: [
      { qty: [1], unit: "cup", item: "milk (skimmed, oat, almond, soy or coconut)" },
      { qty: [1, 2], unit: "tsp", item: "Ubeba ube powder" },
      { qty: [1, 2], unit: "tsp", item: "sweetener, optional: sugar, honey, maple syrup or vanilla extract" },
      { qty: null, unit: "", item: "a dash of warm water" },
      { qty: null, unit: "", item: "ice, for the iced version" },
    ],
    methods: {
      Hot: [
        "Put the ube powder in a small bowl and add a dash of warm water.",
        "Mix well with a whisk to make a smooth paste.",
        "Warm the milk in a milk frother, in a saucepan over a medium heat, or in your mug in the microwave. Warm it, do not boil it.",
        "Pour the paste into a mug with the warm milk and stir.",
        "Optional: top with whipped cream, or sweeten to taste.",
      ],
      Iced: [
        "Put the ube powder in a small bowl and add a dash of warm water.",
        "Mix well with a whisk to make a smooth paste.",
        "Fill a glass with ice.",
        "Pour cold milk over the ice.",
        "Stir in the ube paste until fully combined.",
        "Optional: top with whipped cream, or sweeten to taste.",
      ],
    },
    addons: [
      ["Coffee", "a shot, for a caffeine boost"],
      ["Matcha", "a tiny pinch, or matcha paste made like the ube paste, for layers"],
      ["Boba", "tapioca pearls or popping boba, for texture"],
      ["Syrups", "vanilla, caramel, chocolate or coconut"],
      ["Whipped cream", "dairy or non-dairy"],
      ["A dusting", "of ube powder or cinnamon"],
    ],
    full: true,
  },
  { slug: "marbled-cookies", title: "Marbled cookies", filters: ["Bakes"], time: "Makes 10", intro: "Swirls of ube through a soft vanilla cookie.", photo: "Ube marbled cookies on a tray" },
  { slug: "cupcakes", title: "Cupcakes with ube frosting", filters: ["Bakes", "Desserts"], time: "Makes 12", intro: "Purple sponge, purple frosting.", photo: "Ube cupcakes with piped frosting" },
  { slug: "brownies", title: "Ube brownies", filters: ["Bakes", "Desserts"], time: "Makes 16", intro: "A fudgy brownie with an ube twist.", photo: "Cut ube brownies, top view" },
  { slug: "bowls", title: "Smoothie, açaí and yogurt bowls", filters: ["Drinks"], time: "10 min", intro: "Blend it in, or swirl it through yogurt.", photo: "Ube smoothie bowl with toppings" },
  { slug: "pancakes", title: "Fluffy ube pancakes", filters: ["Bakes"], time: "20 min", intro: "A purple stack for a slow breakfast.", photo: "Stack of ube pancakes" },
];

export const SAMPLE_ACCOUNTS = [
  { email: "cafe@example.com", password: "demo-trade", role: "trade", name: "Sam Okafor", business: "Little Fern Café" },
  { email: "bakery@example.com", password: "demo-pending", role: "pending", name: "Jo Ramos", business: "Rise & Crumb Bakery" },
  { email: "home@example.com", password: "demo-home", role: "customer", name: "Priya Shah" },
];
