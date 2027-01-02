export type ProjectStatus = "Live" | "Preview" | "In Progress" | "Planned";

export interface CostLine {
  piece: string;
  tier: string;
}

export interface Project {
  slug: string;
  name: string;
  summary: string;
  /** How a non-family reviewer tries the full app without the family's real rows. */
  demoMode: string;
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
 * Flip `status` to "Preview" or "Live" and set `liveUrl` / `repoUrl` when a demo ships.
 * Empty URLs render as "Coming soon".
 */
export const projects: Project[] = [
  {
    slug: "meal-planner",
    name: "Family Meal & Grocery Planner",
    summary:
      "A weekly meal plan and grocery list one household actually cooks from, generated from the pantry and the family's constraints.",
    demoMode:
      "One click opens a pre-seeded sample kitchen — preferences, pantry counts, and a saved week — in a separate household row. Planning, editing, and regenerating stay in that row. The real kitchen is never read or written.",
    status: "Preview",
    stack: ["FastAPI", "React", "SQLite", "Azure Container Apps"],
    liveUrl: "https://meals.lavallet.net",
    repoUrl: "https://github.com/jlavallet3/meal-planner",
    architecture: {
      summary:
        "A planner the household uses each week. FastAPI on Container Apps serves the React client and keeps the kitchen in SQLite. Demo Mode is a second household, seeded once, so a guest can run the same screens. Azure SQL and Microsoft Foundry are later slices.",
      flow: [
        {
          title: "Household client",
          detail: "A React client for preferences, pantry counts, the saved week, and the grocery list. It never holds a model key.",
        },
        {
          title: "FastAPI on Container Apps",
          detail: "Consumption profile, scale to zero. Routes for pantry, plans, and grocery lines.",
        },
        {
          title: "SQLite",
          detail: "Households, constraints, recipes, pantry items, meal plans, and grocery lines. Azure SQL can replace this later behind the same data-access boundary.",
        },
        {
          title: "Planner rules",
          detail: "Dietary toggles, pantry subtraction, and aisle grouping produce the grocery list. Microsoft Foundry stays off in this preview.",
        },
      ],
      foundry:
        "Foundry is off in this preview. The planner already works without it. A later slice can add structured suggestions the API can reject.",
      grounding:
        "Grounded in saved preferences, pantry quantities, dietary toggles, and the saved week. The grocery list does not invent inventory.",
      cost: [
        { piece: "Container Apps", tier: "Consumption free grant, scale to zero" },
        { piece: "SQLite", tier: "Stored in the container for this preview" },
      ],
      costNote:
        "Hosting is aimed at the Azure Container Apps free grant. SQLite lives in the replica, so a restart reseeds Demo Mode. Azure SQL and Foundry are future work.",
    },
  },
  {
    slug: "warranty-vault",
    name: "Home Maintenance & Warranty Vault",
    summary:
      "A vault one house actually uses for manuals, receipts, and warranty dates, with answers cited from those documents.",
    demoMode:
      "One click mounts a pre-seeded sample house — a few manuals, receipts, and warranty records — in its own Cosmos partition. Questions and uploads in Demo Mode never land in the family's partition.",
    status: "Planned",
    stack: ["FastAPI", "Azure Container Apps", "Cosmos DB Vector Search", "Microsoft Foundry RAG"],
    liveUrl: null,
    repoUrl: null,
    architecture: {
      summary:
        "The household's own document vault, not a sample deck. Chunks and embeddings live in Cosmos DB. Foundry answers only from the chunks vector search returns. Demo Mode points retrieval at a seeded partition instead.",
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
    slug: "trivia-host",
    name: "Family Game Night Trivia Host",
    summary:
      "A host the family actually plays: age-tuned rounds over WebSockets, with open-ended answers graded in the room.",
    demoMode:
      "One click starts a pre-seeded game — sample players, a deck, and a finished round — under a demo room id. Hosting, buzzing, and grading write only to that room. The family's nights and players stay in their own SQL rows and Cosmos documents.",
    status: "Planned",
    stack: ["FastAPI", "WebSockets", "Azure Container Apps", "Azure SQL", "Cosmos DB", "Microsoft Foundry"],
    liveUrl: null,
    repoUrl: null,
    architecture: {
      summary:
        "The app the family opens on game night. FastAPI on Container Apps holds the room over WebSockets. Scores and players live in Azure SQL. The question bank and open-answer traces live in Cosmos DB. Microsoft Foundry writes age-tuned rounds and grades open-ended answers against a stored rubric.",
      flow: [
        {
          title: "Family room",
          detail: "Host and players join from the browser. The room is the product: buzzers, round clock, and the scoreboard the family keeps.",
        },
        {
          title: "FastAPI and WebSockets",
          detail: "Container Apps serves the API and the socket. Room events fan out on the connection. The app scales to zero between nights.",
        },
        {
          title: "Azure SQL and Cosmos DB",
          detail: "SQL holds players, nights, rounds, and scores. Cosmos DB holds the question bank and the open-answer traces used for grading.",
        },
        {
          title: "Microsoft Foundry",
          detail: "One call builds a round for the ages in the room. A second grades an open answer against that question's rubric and returns a score plus a short reason.",
        },
      ],
      foundry:
        "Foundry writes the round and grades the open answers. Both come back as JSON the scoreboard can store. It does not invent the players or the night's categories.",
      grounding:
        "Round generation is grounded in the ages and categories on the room. Grading is grounded in the rubric stored with the question, not a free-form opinion.",
      cost: [
        { piece: "Container Apps", tier: "Consumption free grant, scale to zero between game nights" },
        { piece: "Azure SQL", tier: "Free monthly allowance for players, nights, and scores" },
        { piece: "Cosmos DB", tier: "Free tier: 1,000 RU/s and 25 GB for the question bank" },
        { piece: "Foundry", tier: "One generation and a handful of grades per round, cached on the round" },
      ],
      costNote:
        "A family night is a few rounds. The socket is idle the rest of the week. Demo Mode uses the same free tiers with a seeded room, so a walkthrough does not add a second bill.",
    },
  },
  {
    slug: "sports-tracker",
    name: "Sports Meet & PR Tracker",
    summary:
      "A season log the family actually keeps: meets, marks, and personal records, with a short read on what changed.",
    demoMode:
      "One click loads a pre-seeded sample season — athletes, meets, and marks — into a separate athlete set. Browsing, entering a result, and reading the note stay in that set. The real personal records are not queried.",
    status: "Planned",
    stack: [".NET Minimal API", "Azure Container Apps", "Azure SQL", "Microsoft Foundry"],
    liveUrl: null,
    repoUrl: null,
    architecture: {
      summary:
        "The family's own season book. Results live in Azure SQL. After a meet is entered, Foundry writes a short summary and a next focus, both tied to the new rows. Demo Mode is a second set of athletes, seeded, so the same screens run on sample marks.",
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
