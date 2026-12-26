export type GlossaryCategory = 'basics' | 'speed' | 'reliability' | 'scale';

export interface GlossaryTerm {
  id: string;
  term: string;
  alsoKnownAs?: string;
  category: GlossaryCategory;
  simpleDefinition: string;
  realWorldAnalogy: string;
  whyItMatters: string;
  whatYouSacrifice: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'client',
    term: 'Client',
    alsoKnownAs: 'Browser, Mobile App, User Device',
    category: 'basics',
    simpleDefinition:
      'The phone, laptop, or app a real person uses to open your website or tap a button.',
    realWorldAnalogy: 'A customer walking into a restaurant and reading the menu.',
    whyItMatters: 'Every request in your system starts from a client and waits for a reply back.',
    whatYouSacrifice: 'You cannot control the client’s internet speed or prevent users from tapping reload repeatedly.',
  },
  {
    id: 'server',
    term: 'Server (App Server)',
    alsoKnownAs: 'Backend, Compute, API Server',
    category: 'basics',
    simpleDefinition:
      'A computer running 24/7 that receives requests from users, runs your app’s rules (like checking a password), and sends back an answer.',
    realWorldAnalogy: 'The chef in the kitchen who takes the order, cooks the dish, and sends it out.',
    whyItMatters: 'Without a server, there is no brain to run your app’s logic or talk to your database.',
    whatYouSacrifice: 'One computer can only handle so many people at once before it slows down or crashes.',
  },
  {
    id: 'database',
    term: 'Database',
    alsoKnownAs: 'Storage, SQL, Postgres, Permanent Memory',
    category: 'basics',
    simpleDefinition:
      'A specialized system that saves information permanently on disk so user accounts, posts, and orders are still there after a restart.',
    realWorldAnalogy: 'The restaurant’s permanent ledger book and pantry where every order and ingredient is recorded.',
    whyItMatters: 'If you only keep data in a server’s temporary memory, restarting the server wipes everything.',
    whatYouSacrifice: 'Reading and writing to disk is much slower than reading from temporary memory (RAM).',
  },
  {
    id: 'dns',
    term: 'DNS (Domain Name System)',
    alsoKnownAs: 'Internet Phonebook',
    category: 'basics',
    simpleDefinition:
      'The system that translates a human-friendly name like "shop.com" into the numeric IP address (like 142.250.80.14) where your server actually lives.',
    realWorldAnalogy: 'Your phone’s contacts app: you tap "Mom" and it dials her actual phone number.',
    whyItMatters: 'Without DNS, users would have to memorize numbers instead of website names. Smart DNS can also send users to the closest country server.',
    whatYouSacrifice: 'DNS answers are cached (saved) for a while, so if a server moves or dies, some users keep calling the old address until the timer expires.',
  },
  {
    id: 'rps-qps',
    term: 'Requests Per Second (RPS / QPS)',
    alsoKnownAs: 'Traffic Volume, Throughput',
    category: 'basics',
    simpleDefinition:
      'How many clicks, page loads, or actions hit your servers every single second. QPS ("Queries Per Second") means the same thing.',
    realWorldAnalogy: 'How many customers walk through your coffee shop door every minute.',
    whyItMatters: 'Knowing your RPS tells you whether 1 small computer is plenty or if you need 20 computers working together.',
    whatYouSacrifice: 'Designing for 100,000 RPS when you only have 50 RPS wastes a fortune in unused servers.',
  },
  {
    id: 'latency',
    term: 'Latency (Milliseconds / P99)',
    alsoKnownAs: 'Wait Time, Response Time',
    category: 'speed',
    simpleDefinition:
      'How long a user waits after clicking before they see a result, measured in milliseconds (1,000 ms = 1 second). P99 means the wait time for the slowest 1% of users.',
    realWorldAnalogy: 'How long you wait in line for your coffee. Average wait might be 1 minute, but P99 is the unlucky person stuck behind a 12-drink order waiting 6 minutes.',
    whyItMatters: 'If P99 gets above 1–2 seconds, real users think the app is broken and leave.',
    whatYouSacrifice: 'Chasing ultra-low latency (under 20 ms) usually requires caching and extra servers, which costs more money and adds complexity.',
  },
  {
    id: 'scaling-vertical-horizontal',
    term: 'Vertical vs. Horizontal Scaling',
    alsoKnownAs: 'Bigger Machine vs. More Machines',
    category: 'scale',
    simpleDefinition:
      'Vertical scaling means upgrading 1 computer to have a faster CPU and more RAM. Horizontal scaling means adding more computers side-by-side to share the work.',
    realWorldAnalogy: 'Vertical = hiring one super-fast chef. Horizontal = hiring five normal chefs working side-by-side.',
    whyItMatters: 'One super-computer eventually hits a hardware ceiling and is a Single Point of Failure. Multiple computers let you grow almost endlessly.',
    whatYouSacrifice: 'Horizontal scaling requires a Load Balancer and stateless servers, which is more complex than just clicking "upgrade server size."',
  },
  {
    id: 'load-balancer',
    term: 'Load Balancer',
    alsoKnownAs: 'Traffic Distributor, L4 / L7 Proxy',
    category: 'scale',
    simpleDefinition:
      'A traffic cop that sits in front of multiple servers and spreads incoming users evenly across them. If one server crashes, it stops sending users there.',
    realWorldAnalogy: 'A restaurant host who sees 3 open tables and seats new guests at whichever waiter is least busy.',
    whyItMatters: 'It lets you add more servers without users knowing, and prevents one crash from taking down the whole site.',
    whatYouSacrifice: 'Adds a tiny bit of extra hop time (a few milliseconds) and monthly cost.',
  },
  {
    id: 'stateless',
    term: 'Stateless vs. Stateful',
    alsoKnownAs: 'Shared Memory vs. Local Memory',
    category: 'scale',
    simpleDefinition:
      'A stateless server forgets who you are after each request and keeps login/session info in a shared database or cache. A stateful server keeps your info in its own private memory.',
    realWorldAnalogy: 'Stateless = any cashier can ring you up using the shared computer register. Stateful = only the one cashier who wrote your tab on a napkin in their pocket can help you.',
    whyItMatters: 'Load Balancers only work smoothly when servers are stateless, because any server can handle your next click.',
    whatYouSacrifice: 'Stateless servers have to fetch your session from a shared store (like Redis) instead of keeping it locally.',
  },
  {
    id: 'cache',
    term: 'Cache (Redis / In-Memory)',
    alsoKnownAs: 'Fast Temporary Memory, Key-Value Cache',
    category: 'speed',
    simpleDefinition:
      'An ultra-fast memory store (RAM) that keeps copies of frequently requested answers so your server does not have to ask the slower database every time.',
    realWorldAnalogy: 'Keeping the 10 most popular menu prices on a sticky note next to the register instead of walking to the back-office filing cabinet every time.',
    whyItMatters: 'Can answer requests 10x–50x faster than a database and protects the database from melting during read spikes.',
    whatYouSacrifice: 'Cached data can become slightly outdated ("stale"), and RAM is much more expensive than disk storage.',
  },
  {
    id: 'cdn',
    term: 'CDN (Content Delivery Network)',
    alsoKnownAs: 'Edge Cache',
    category: 'speed',
    simpleDefinition:
      'A worldwide network of servers placed near users that stores static files like images, videos, CSS, and JavaScript so requests never have to travel to your main servers.',
    realWorldAnalogy: 'Instead of shipping every pizza from one kitchen in New York, you put local franchise stores in every city.',
    whyItMatters: 'Cuts load times for global users dramatically and removes 50%–80% of static file traffic from your servers.',
    whatYouSacrifice: 'When you update an image or file, old versions may still appear for a short time until the CDN timer (TTL) refreshes.',
  },
  {
    id: 'rate-limiter',
    term: 'Rate Limiter',
    alsoKnownAs: 'Throttling, Token Bucket',
    category: 'reliability',
    simpleDefinition:
      'A gatekeeper that counts how many requests one user or IP sends per second and blocks or slows down anyone flooding your system.',
    realWorldAnalogy: 'A nightclub bouncer who lets normal guests walk in smoothly, but stops one person trying to push through the door 500 times a second.',
    whyItMatters: 'Stops spam bots, accidental infinite loops, and denial-of-service floods before they crash your servers and database.',
    whatYouSacrifice: 'If set too strict, legitimate users sharing a Wi-Fi network (like a school or office) might accidentally get blocked.',
  },
  {
    id: 'api-gateway',
    term: 'API Gateway',
    alsoKnownAs: 'Front Desk Proxy',
    category: 'basics',
    simpleDefinition:
      'A single front door that checks login tokens, enforces rate limits, and routes each request to the right internal service.',
    realWorldAnalogy: 'A hospital reception desk that checks your ID, verifies insurance, and sends you to the right department.',
    whyItMatters: 'Prevents every backend service from having to repeat security and routing code.',
    whatYouSacrifice: 'Adds another hop in front of your servers and becomes a critical component you must keep healthy.',
  },
  {
    id: 'sql-vs-nosql',
    term: 'SQL vs. NoSQL Databases',
    alsoKnownAs: 'Relational Tables vs. Document / Key-Value Stores',
    category: 'basics',
    simpleDefinition:
      'SQL databases store data in strict tables with rules and relationships (great for money, orders, inventory). NoSQL stores flexible documents or key-value pairs that spread easily across many machines.',
    realWorldAnalogy: 'SQL = a strict accounting spreadsheet where every column must match. NoSQL = a stack of flexible index cards where each card can hold whatever fields you want.',
    whyItMatters: 'Picking the wrong one either causes data corruption (NoSQL for bank balances) or scaling headaches (SQL for massive unstructured logs).',
    whatYouSacrifice: 'SQL is harder to split across 50 servers; NoSQL often gives up strict multi-row transactions.',
  },
  {
    id: 'acid',
    term: 'ACID (Strict Data Guarantees)',
    alsoKnownAs: 'Transactions, All-or-Nothing Writes',
    category: 'reliability',
    simpleDefinition:
      'A promise from a database that a multi-step action (like taking $50 from Account A and adding $50 to Account B) either finishes 100% cleanly or rolls back completely—never half-done.',
    realWorldAnalogy: 'A bank transfer where money cannot vanish from your account without arriving in your friend’s account.',
    whyItMatters: 'Essential for payments, ticket bookings, and inventory counts where partial or duplicate writes are unacceptable.',
    whatYouSacrifice: 'Strict coordination locks rows briefly, which limits how many writes per second one machine can handle.',
  },
  {
    id: 'read-replica',
    term: 'Read Replica & Replication Lag',
    alsoKnownAs: 'Database Copies, Primary-Replica',
    category: 'scale',
    simpleDefinition:
      'Read Replicas are copycat databases that receive changes from the main (Primary) database and answer read requests. Replication Lag is the tiny delay (often milliseconds) before a copy catches up.',
    realWorldAnalogy: 'One master recipe book where new recipes are written, plus 3 photocopied binders that staff read from.',
    whyItMatters: 'Lets you scale read-heavy apps (like news feeds) and gives you a backup if the primary database crashes.',
    whatYouSacrifice: 'In fast "async" mode, a user who just updated their profile might refresh and briefly see their old info. In "sync" mode, every write waits for copies to confirm, slowing writes down.',
  },
  {
    id: 'message-queue',
    term: 'Message Queue (Async Work)',
    alsoKnownAs: 'Job Queue, Background Worker Queue',
    category: 'reliability',
    simpleDefinition:
      'A waiting line where your server drops slow tasks (like sending emails, resizing videos, or processing receipts) so the user gets an instant "Got it!" while workers finish the job in the background.',
    realWorldAnalogy: 'A restaurant order ticket rail: the cashier hands you a buzzer immediately while chefs work through the tickets at a steady pace.',
    whyItMatters: 'Prevents sudden checkout or upload rushes from crashing your database and keeps user wait times fast.',
    whatYouSacrifice: 'The result is not finished instantaneously—you have to design your UI for "Processing..." states and handle retries.',
  },
  {
    id: 'dlq',
    term: 'Dead Letter Queue (DLQ)',
    alsoKnownAs: 'Quarantine Queue for Failed Jobs',
    category: 'reliability',
    simpleDefinition:
      'A separate side-queue where broken background jobs go after failing multiple retries, so they do not block healthy jobs behind them.',
    realWorldAnalogy: 'A post office "undeliverable mail" bin so one unreadable envelope does not stop the entire mail truck.',
    whyItMatters: 'Without a DLQ, one buggy message can crash workers in an infinite loop forever.',
    whatYouSacrifice: 'Someone (or an automated script) needs to inspect and replay items in the DLQ later.',
  },
  {
    id: 'sharding',
    term: 'Sharding (Partitioning) & Hot Shard',
    alsoKnownAs: 'Horizontal Database Splitting',
    category: 'scale',
    simpleDefinition:
      'Splitting one giant database into smaller independent databases ("shards"), each holding a slice of the users or data. A "Hot Shard" happens when one slice gets way more traffic than the others.',
    realWorldAnalogy: 'Splitting a massive 26-volume encyclopedia into A–F, G–M, N–S, T–Z. If everyone only looks up "Taylor Swift", the T–Z book gets torn apart while A–F sits idle.',
    whyItMatters: 'When a single database gets too big or has too many writes for one machine, sharding is how you scale writes.',
    whatYouSacrifice: 'Joining data across different shards is slow and complex, and choosing a bad split rule (like by date) creates hot shards.',
  },
  {
    id: 'circuit-breaker',
    term: 'Circuit Breaker',
    alsoKnownAs: 'Fast-Fail Protection',
    category: 'reliability',
    simpleDefinition:
      'A safety switch that notices when a partner service is hanging or broken, stops calling it for a short cooldown, and immediately returns a safe fallback instead of letting your whole app freeze.',
    realWorldAnalogy: 'The electrical breaker box in your house: when one faulty toaster shorts out, one switch flips off so the whole house does not catch fire.',
    whyItMatters: 'Stops one slow third-party service (like a frozen payment or recommendation API) from tying up all your servers and causing a site-wide crash.',
    whatYouSacrifice: 'While the breaker is open, that specific feature shows a degraded fallback (like "Recommendations temporarily unavailable").',
  },
  {
    id: 'observability',
    term: 'Observability (Logs, Metrics & Traces)',
    alsoKnownAs: 'Monitoring, Dashboards & Alerts',
    category: 'reliability',
    simpleDefinition:
      'The dashboards, error logs, and request timers that tell you what is breaking inside your system right now and which exact component is slow.',
    realWorldAnalogy: 'The speed, fuel, and engine-temperature gauges on a car dashboard.',
    whyItMatters: 'Once a system has 5+ moving parts, guessing why users see errors wastes hours during an outage.',
    whatYouSacrifice: 'Collecting and storing metrics/logs adds a small extra cloud bill and tiny CPU overhead.',
  },
  {
    id: 'spof',
    term: 'Single Point of Failure (SPOF)',
    alsoKnownAs: 'No Backup Component',
    category: 'reliability',
    simpleDefinition:
      'Any single server or database that, if it crashes or restarts, takes your entire app offline because there is no second copy.',
    realWorldAnalogy: 'A bridge held up by one wooden pillar—if that one pillar cracks, the whole bridge falls.',
    whyItMatters: 'Identifying SPOFs is the #1 skill for making a system reliable.',
    whatYouSacrifice: 'Removing a SPOF always means paying for at least 2 copies of that component.',
  },
  {
    id: 'cap-theorem',
    term: 'CAP Theorem (Consistency vs. Availability)',
    alsoKnownAs: 'What Happens When Network Cables Break',
    category: 'scale',
    simpleDefinition:
      'When the network connection between two data centers breaks (a Partition), you must choose: either pause writes so nobody sees conflicting data (Consistency), or let both sides keep working even if data temporarily differs (Availability).',
    realWorldAnalogy: 'Two coffee shop branches lose phone/internet between them. Either both stop selling limited gift cards until the line is fixed (Consistency), or both keep selling and fix any overlap later (Availability).',
    whyItMatters: 'Explains why banking systems pause rather than double-spend, while social feeds stay online even if a like count is slightly behind.',
    whatYouSacrifice: 'You can never have 100% instant consistency AND 100% uptime during a network split—you must pick which one matters more for your app.',
  },
  {
    id: 'multi-region',
    term: 'Multi-Region Architecture',
    alsoKnownAs: 'Active-Active / Active-Passive Data Centers',
    category: 'scale',
    simpleDefinition:
      'Running complete copies of your app in two or more distant geographic regions (like US-East and Europe) so users get faster local responses and stay online if an entire region loses power.',
    realWorldAnalogy: 'Having full kitchens in both New York and London: if New York has a blackout, London keeps serving customers.',
    whyItMatters: 'Protects against rare region-wide cloud outages and cuts travel time for global users.',
    whatYouSacrifice: 'Doubles (or more) infrastructure cost and makes keeping databases in sync across oceans much harder.',
  },
];
