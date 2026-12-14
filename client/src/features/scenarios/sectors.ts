export type Input = [
  label: string,
  base: number,
  proposed: number,
  max: number,
  step: number,
];
type Study = {
  id: string;
  name: string;
  title: string;
  metric: string;
  unit: string;
  formula: string;
  inputs: Input[];
  calculate: (values: number[]) => number;
  review: string[];
};
export const sectors: Study[] = [
  {
    id: "mixed-use",
    name: "Mixed use",
    title: "Balance residential and commercial space",
    metric: "Commercial floor area",
    unit: "ft²",
    inputs: [
      ["Gross floor area (ft²)", 180000, 210000, 2000000, 1000],
      ["Residential share (%)", 60, 70, 100, 1],
    ],
    formula: "Gross floor area × nonresidential share, assuming only two uses",
    calculate: ([a, b]) => (a * (100 - b)) / 100,
    review: [
      "Check use restrictions and minimum retail frontage",
      "Confirm treatment of shared circulation",
    ],
  },
  {
    id: "commercial",
    name: "Commercial",
    title: "Test a leasing plan",
    metric: "Occupied rentable area",
    unit: "ft²",
    inputs: [
      ["Rentable area (ft²)", 125000, 150000, 3000000, 1000],
      ["Occupancy (%)", 80, 85, 100, 1],
    ],
    formula: "Rentable area × occupancy",
    calculate: ([a, b]) => (a * b) / 100,
    review: [
      "Verify rentable area against the leasing plan",
      "Check lease dates and committed tenants",
    ],
  },
  {
    id: "industrial",
    name: "Industrial",
    title: "Compare warehouse layouts",
    metric: "Storage floor area",
    unit: "ft²",
    inputs: [
      ["Warehouse area (ft²)", 320000, 385000, 4000000, 1000],
      ["Storage allocation (%)", 65, 68, 100, 1],
    ],
    formula: "Warehouse floor area × storage allocation",
    calculate: ([a, b]) => (a * b) / 100,
    review: [
      "Review aisle and fire access with the operator",
      "Check loading yards and truck circulation",
    ],
  },
  {
    id: "planning",
    name: "City planning",
    title: "Compare public space allocations",
    metric: "Public space per resident",
    unit: "ft²/person",
    inputs: [
      ["Public space (acres)", 6, 9, 500, 0.5],
      ["Residents served", 4200, 5000, 500000, 100],
    ],
    formula: "Public acres × 43,560 ÷ residents served",
    calculate: ([a, b]) => (a * 43560) / b,
    review: [
      "Verify public access and usable acreage",
      "Confirm planning boundary and population vintage",
    ],
  },
  {
    id: "mining",
    name: "Mining",
    title: "Track progressive reclamation",
    metric: "Area awaiting reclamation",
    unit: "acres",
    inputs: [
      ["Disturbed area (acres)", 320, 350, 10000, 1],
      ["Reclaimed share (%)", 20, 40, 100, 1],
    ],
    formula: "Disturbed area × unreclaimed share",
    calculate: ([a, b]) => (a * (100 - b)) / 100,
    review: [
      "Reconcile dated surveys with the permit footprint",
      "Verify regulator acceptance of reclaimed acreage",
    ],
  },
  {
    id: "infrastructure",
    name: "Infrastructure",
    title: "Compare corridor footprints",
    metric: "Indicative corridor area",
    unit: "acres",
    inputs: [
      ["Route length (miles)", 8, 7.5, 500, 0.1],
      ["Average width (ft)", 80, 72, 500, 1],
    ],
    formula: "Miles × 5,280 × width ÷ 43,560, excluding overlaps and junctions",
    calculate: ([a, b]) => (a * 5280 * b) / 43560,
    review: [
      "Check rights of way and parcel crossings",
      "Identify utility conflicts and environmental constraints",
    ],
  },
  {
    id: "residential",
    name: "Multifamily",
    title: "Compare residential density",
    metric: "Gross density",
    unit: "units/acre",
    inputs: [
      ["Homes", 240, 300, 10000, 1],
      ["Gross site area (acres)", 25, 25, 500, 0.5],
    ],
    formula: "Homes ÷ gross acres",
    calculate: ([a, b]) => a / b,
    review: [
      "Verify survey acreage and net developable area",
      "Confirm density definition and service availability",
    ],
  },
  {
    id: "insurance",
    name: "Insurance",
    title: "Plan portfolio inspections",
    metric: "Locations pending inspection",
    unit: "sites",
    inputs: [
      ["Locations", 400, 480, 100000, 1],
      ["Inspected share (%)", 55, 75, 100, 1],
    ],
    formula: "Locations × uninspected share, rounded up to whole sites",
    calculate: ([a, b]) => Math.ceil((a * (100 - b)) / 100),
    review: [
      "Confirm location matches and inspection dates",
      "Review any hazard priorities with the insurer",
    ],
  },
];
