// Fictional design study. All lengths are in feet, including the scene coordinates.
export const buildings = [
  {
    name: "Residences",
    x: -74,
    z: -37,
    width: 104,
    depth: 70,
    floors: [14, 19],
    height: 11,
    question: "How would the added height affect afternoon shade in the plaza?",
  },
  {
    name: "Offices",
    x: 72,
    z: -35,
    width: 94,
    depth: 84,
    floors: [9, 7],
    height: 13,
    question:
      "Would a smaller office anchor change the space needed for parking?",
  },
  {
    name: "Market",
    x: 5,
    z: 65,
    width: 150,
    depth: 48,
    floors: [2, 2],
    height: 16,
    question:
      "Where can deliveries arrive without crossing the main pedestrian route?",
  },
];
export const plans = ["Base plan", "More housing"];
export const area = (b: (typeof buildings)[number], plan: number) =>
  b.width * b.depth * b.floors[plan];
export const total = (plan: number) =>
  buildings.reduce((sum, b) => sum + area(b, plan), 0);
export const format = (n: number) => n.toLocaleString("en-US");
