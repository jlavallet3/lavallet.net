export type ProjectStatus = "Live" | "In Progress" | "Planned";

export interface CostLine {
  piece: string;
  tier: string;
}

export interface Project {
  slug: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  stack: string[];
  liveUrl: string | null;
  repoUrl: string | null;
  architecture: {
    summary: string;
    flow: { title: string; detail: string }[];
    foundry: string;
    grounding: string;
    cost: CostLine[];
    costNote: string;
  };
}

/**
 * Flip `status` to "Live" and set `liveUrl` / `repoUrl` when a demo ships.
 * Empty URLs render as "Coming soon".
 */
export const projects: Project[] = [
  {
    slug: "meal-planner",
    name: "Family Meal & Grocery Planner",
    summary:
      "A weekly meal plan and consolidated grocery list for one household, generated from pantry counts and dietary constraints.",
    status: "In Progress",
    stack: ["FastAPI", "Azure Container Apps", "Azure SQL", "Microsoft Foundry"],
    liveUrl: null,
    repoUrl: null,
    architecture: {
      summary:
        "FastAPI on Container Apps owns the household data in Azure SQL. Microsoft Foundry drafts the week as structured JSON. The API validates that JSON before anything is stored.",
      flow: [
        {
          title: "Household client",
          detail: "A small web client for preferences, pantry counts, and the saved week. It never holds a model key.",
        },
        {
          title: "FastAPI on Container Apps",
          detail: "Consumption profile, scale to zero. Routes for pantry, plans, and grocery lines.",
        },
        {
          title: "Azure SQL",
          detail: "Households, constraints, recipes, pantry items, meal plans, and grocery lines.",
        },
        {
          title: "Microsoft Foundry",
          detail: "One grounded call returns a 7-day plan plus a merged grocery list matching a JSON schema.",
        },
      ],
      foundry:
        "Foundry is the planner, not a chat box. It reads the household rows the API selects and returns JSON the API can reject.",
      grounding:
        "Grounded in saved preferences, pantry quantities, and a short household brief. The model does not invent the inventory.",
      cost: [
        { piece: "Container Apps", tier: "Consumption free grant, scale to zero" },
        { piece: "Azure SQL", tier: "Free monthly allowance" },
        { piece: "Foundry", tier: "One cached plan per household per week" },
      ],
      costNote:
        "Hosting and the database are aimed at Azure free allowances. Foundry tokens are the metered piece, kept small by generating a week at a time and storing the result.",
    },
  },
  {
    slug: "warranty-vault",
    name: "Home Maintenance & Warranty Vault",
    summary:
      "Manuals, receipts, and warranty terms in one place, with answers cited from the household's own documents.",
    status: "Planned",
    stack: ["FastAPI", "Azure Container Apps", "Cosmos DB Vector Search", "Microsoft Foundry RAG"],
    liveUrl: null,
    repoUrl: null,
    architecture: {
      summary:
        "A document vault for a house. Chunks and embeddings live in Cosmos DB. Foundry answers only from the chunks vector search returns.",
      flow: [
        {
          title: "FastAPI on Container Apps",
          detail: "Upload, extract text, and ask a question. The browser talks only to this API.",
        },
        {
          title: "Cosmos DB",
          detail: "Asset records (model, vendor, warranty end) plus chunk embeddings for vector search.",
        },
        {
          title: "Retrieval",
          detail: "A question becomes a vector query. The top chunks, and only those chunks, go to the model.",
        },
        {
          title: "Microsoft Foundry RAG",
          detail: "The answer must cite the retrieved chunks. If retrieval is empty, the API says so.",
        },
      ],
      foundry: "Foundry writes the answer. It does not choose which documents are in scope. Retrieval does.",
      grounding: "Grounded in the household's manuals, receipts, and warranty text stored as Cosmos DB items.",
      cost: [
        { piece: "Container Apps", tier: "Consumption free grant, scale to zero" },
        { piece: "Cosmos DB", tier: "Free tier: 1,000 RU/s and 25 GB" },
        { piece: "Foundry", tier: "Short answers over a handful of chunks" },
      ],
      costNote:
        "Sized for one house, not a tenant catalog. Confirm vector indexing on the free Cosmos DB account before relying on it. Token use stays low because each question sends only the retrieved chunks.",
    },
  },
  {
    slug: "trip-board",
    name: "Family Trip & Weekend Board",
    summary:
      "Dates, travelers, reservations, and a weekend plan that can be regenerated without losing the bookings already saved.",
    status: "Planned",
    stack: [".NET Minimal API", "Azure Container Apps", "Azure SQL", "Microsoft Foundry"],
    liveUrl: null,
    repoUrl: null,
    architecture: {
      summary:
        "A .NET minimal API stores the trip as rows. Foundry drafts an itinerary from those rows and the API writes the draft back as data, not as a blob of prose.",
      flow: [
        {
          title: ".NET minimal API",
          detail: "Container Apps hosts a small ASP.NET app: trips, travelers, places, reservations.",
        },
        {
          title: "Azure SQL",
          detail: "The board is relational. A reservation is a row with a time, a place, and a status.",
        },
        {
          title: "Microsoft Foundry",
          detail: "Given the date range and saved places, Foundry returns a structured day-by-day plan.",
        },
        {
          title: "Write-back",
          detail: "The API validates the plan and stores it. Booked rows are not overwritten by a regen.",
        },
      ],
      foundry: "Foundry proposes the shape of the weekend. The database remains the source of what is actually booked.",
      grounding: "Grounded in the trip's travelers, dates, and saved places. Booked reservations are passed in as fixed.",
      cost: [
        { piece: "Container Apps", tier: "Consumption free grant, scale to zero" },
        { piece: "Azure SQL", tier: "Free monthly allowance, shared with other small apps where quotas allow" },
        { piece: "Foundry", tier: "A plan per trip, not a call per page view" },
      ],
      costNote:
        "The board is read from SQL on every page view. The model runs when someone asks for a new draft.",
    },
  },
  {
    slug: "sports-tracker",
    name: "Sports Meet & PR Tracker",
    summary:
      "Meets, events, and personal records, with a short read on what changed since the last start.",
    status: "Planned",
    stack: [".NET Minimal API", "Azure Container Apps", "Azure SQL", "Microsoft Foundry"],
    liveUrl: null,
    repoUrl: null,
    architecture: {
      summary:
        "Results live in Azure SQL. After a meet is entered, Foundry writes a short summary and a next focus, both tied to the new rows.",
      flow: [
        {
          title: ".NET minimal API",
          detail: "Athletes, meets, events, and marks. A mark either is a PR or it is not, computed in SQL.",
        },
        {
          title: "Azure SQL",
          detail: "History stays queryable: season bests, event lists, and the delta from the previous mark.",
        },
        {
          title: "Microsoft Foundry",
          detail: "The API sends the new meet plus the PR table. Foundry returns a summary and one next focus.",
        },
        {
          title: "Stored note",
          detail: "The note is saved with the meet id so the page does not call the model again to render it.",
        },
      ],
      foundry: "Foundry explains the meet in the athlete's own numbers. It does not invent marks.",
      grounding: "Grounded in the meet rows and the personal-record table. The prompt includes the calculated deltas.",
      cost: [
        { piece: "Container Apps", tier: "Consumption free grant, scale to zero" },
        { piece: "Azure SQL", tier: "Free monthly allowance" },
        { piece: "Foundry", tier: "One note per meet, cached on the meet row" },
      ],
      costNote:
        "A family season is a few meets, not a stream. The expensive call happens once per meet and the page reads SQL after that.",
    },
  },
];
