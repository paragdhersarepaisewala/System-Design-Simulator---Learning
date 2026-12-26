import type {
  ArchEdge,
  ArchEdgeData,
  ArchNode,
  ComponentType,
  CurriculumModule,
  NodeConfig,
} from '../types/system';

function node(
  id: string,
  componentType: ComponentType,
  label: string,
  x: number,
  y: number,
  config: NodeConfig = {}
): ArchNode {
  return {
    id,
    type: 'archNode',
    position: { x, y },
    data: {
      componentType,
      label,
      config,
    },
  };
}

function edge(
  id: string,
  source: string,
  target: string,
  protocol: ArchEdgeData['protocol'] = 'http',
  label?: string
): ArchEdge {
  return {
    id,
    source,
    target,
    data: {
      protocol,
      ...(label ? { label } : {}),
    },
  };
}

export const CURRICULUM_MODULES: CurriculumModule[] = [
  // ============================================================================
  // MODULE 1: HOW WEBSITES ACTUALLY WORK (ZERO JARGON)
  // ============================================================================
  {
    id: 1,
    title: 'How Websites Actually Work (Zero Jargon)',
    subtitle:
      'Start from scratch! Learn the 4 basic building blocks behind every website or app, and why wait time matters.',
    outcomes: [
      'Explain what happens when you type a website address and press Enter.',
      'Know the job of the 4 core pieces: Client, DNS, Server, and Database.',
      'Understand Requests Per Second (busy-ness) and Latency (wait time) in plain English.',
      'Fix a broken starter website by connecting a Database and passing your first test.',
    ],
    lessons: [
      {
        id: 'm1-l1',
        moduleId: 1,
        title: 'What Happens When You Open a Website?',
        durationMinutes: 8,
        summary:
          'Every app—from a simple blog to Instagram—starts with four simple pieces: a phone/browser, an internet phonebook, a computer running code, and a permanent notebook.',
        toolsCovered: ['client', 'dns', 'app-server', 'sql-db'],
        sections: [
          {
            heading: 'The 4 Basic Building Blocks',
            body: 'When you type "myshop.com" into your phone and tap Go, four things work together behind the scenes in less than a second:',
            bullets: [
              '1. Client (Your Phone or Browser): The screen you tap on. It asks for pages and displays them.',
              '2. DNS (The Internet Phonebook): Computers find each other using number addresses (like 142.250.80.46), not names. DNS looks up "myshop.com" and gives your phone the right number address.',
              '3. Server (The Chef / Computer Running Code): A computer sitting in a data center that receives your request, checks what you asked for, and prepares the answer.',
              '4. Database (The Permanent Notebook): A special program that saves user accounts, orders, and posts on a hard drive so nothing is forgotten if the server restarts.',
            ],
            analogy: {
              title: 'Ordering Pizza by Phone',
              text: 'Your phone is the Client. Looking up "Joe’s Pizza" in your contacts to get the phone number is DNS. The chef who answers the phone and makes your pizza is the Server. The kitchen’s permanent order ledger where every customer’s address and receipt is written down is the Database.',
            },
            tradeoffCard: {
              gain: [
                'Simple to understand and cheap to run (only a few pieces to manage).',
                'Easy for a small team to build and launch quickly.',
              ],
              sacrifice: [
                'If you only have 1 Server and 1 Database, a huge crowd can slow them down.',
                'If that single Server or Database crashes, the whole website goes offline.',
              ],
              bestWhen: 'You are launching a brand-new website, school project, or startup with steady everyday visitors.',
              avoidWhen: 'Millions of people are visiting at the exact same second (we will learn how to handle that in Module 2!).',
            },
          },
          {
            heading: 'Why a Server Needs a Database',
            body: 'A Server is great at thinking and running rules (like checking if a password is right), but its short-term memory wipes clean whenever it restarts or updates. If you store user profiles only inside the Server, everyone’s account disappears the next time you update your app. That is why the Server always writes important facts into the Database.',
            callout: {
              type: 'example',
              title: 'What Happens Without a Database?',
              text: 'Imagine a coffee shop where the barista remembers your loyalty points in their head instead of writing them in a notebook. As soon as their shift ends, your free coffee points are gone!',
            },
          },
          {
            heading: 'Where Does Every Box Go? (Left-to-Right Flow)',
            body: 'Whenever you feel unsure where to drop a new box on the canvas, read your diagram from left to right in 3 simple zones: Before Server → App Server → Behind Server.',
            bullets: [
              'Zone 1 — Before Server (The Front Door): Tools that greet users, block bots, cache static files, or split traffic before it hits your code (Users, DNS, CDN, Rate Limiter, Load Balancer, API Gateway).',
              'Zone 2 — App Server (The Brain): Your Application Servers (and WebSocket Gateways) running your business logic in the middle.',
              'Zone 3 — Behind Server (Memory & Storage): Caches, Databases, Queues, and Workers that store data or finish slow work after your App Server asks for help.',
            ],
            callout: {
              type: 'tip',
              title: 'The Single Universal Rule',
              text: 'Put a node IN FRONT OF what it protects, speeds up, or splits traffic for. For example: a Rate Limiter goes in front of your App Server to block bots early; a Redis Cache goes in front of your Database (behind your App Server) to catch repeat reads.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm1-l1-q1',
            question: 'When a user types "myshop.com" in their browser, what exact problem does DNS solve before any page can load?',
            context: 'Your website is hosted on a server in a data center, and a new visitor opens it for the first time.',
            options: [
              {
                id: 'a',
                label: 'It checks the user’s password and creates a temporary login session before letting them reach the server.',
                isCorrect: false,
                consequence: 'Checking passwords is the App Server’s job. DNS never sees user logins—it only translates the site name into a network address.',
              },
              {
                id: 'b',
                label: 'It translates the human-readable website name into the server’s numerical IP address so the browser knows where to connect.',
                isCorrect: true,
                consequence: 'Exactly right! Computers route traffic using numerical addresses, so DNS acts like the internet’s phonebook.',
              },
              {
                id: 'c',
                label: 'It downloads and stores a full copy of the website’s database closer to the user’s city.',
                isCorrect: false,
                consequence: 'DNS only returns a server address (and caches that lookup briefly); it never stores or copies your database.',
              },
              {
                id: 'd',
                label: 'It splits incoming user clicks evenly across multiple servers so none of them get overloaded.',
                isCorrect: false,
                consequence: 'While DNS can point to different regions, evenly splitting live traffic across servers is the job of a Load Balancer, not basic DNS lookup.',
              },
            ],
          },
          {
            id: 'm1-l1-q2',
            question: 'Your team wants to save money on a new app by storing user profiles in the App Server’s own memory instead of adding a Database. What breaks first?',
            context: 'You are launching a note-taking app where users sign up, save notes, and come back days later.',
            options: [
              {
                id: 'a',
                label: 'The App Server will refuse to start because web code cannot run without a SQL Database attached.',
                isCorrect: false,
                consequence: 'An App Server can run code without a database—the real danger is losing all saved data whenever the server restarts.',
              },
              {
                id: 'b',
                label: 'DNS will stop resolving your website name because it requires a Database health check.',
                isCorrect: false,
                consequence: 'DNS only points browsers to your server’s address; it does not check whether your server has a database.',
              },
              {
                id: 'c',
                label: 'Every time you deploy an update or the server restarts, all user accounts and notes in memory are wiped clean.',
                isCorrect: true,
                consequence: 'Spot on! Server memory is temporary; a Database writes data to permanent storage so it survives restarts and updates.',
              },
              {
                id: 'd',
                label: 'Browsers will reject the connection because HTML pages can only be sent directly from a Database.',
                isCorrect: false,
                consequence: 'Browsers talk to the App Server, not directly to the Database. The App Server reads from the Database and sends the page back.',
              },
            ],
          },
        ],
      },
      {
        id: 'm1-l2',
        moduleId: 1,
        title: 'Why Speed Matters (Clicks per Second & Wait Time)',
        durationMinutes: 8,
        summary:
          'Learn the two simple numbers every system designer watches: how many visitors arrive each second, and how long they have to wait.',
        toolsCovered: ['app-server', 'sql-db'],
        sections: [
          {
            heading: 'Two Simple Numbers: Traffic & Wait Time',
            body: 'You do not need advanced math to understand website health. Just watch two everyday numbers:',
            bullets: [
              'Requests Per Second (RPS): How many clicks or page loads arrive every single second. Think of it as customers walking through your shop door per second.',
              'Wait Time (Latency): How many milliseconds (thousandths of a second) a visitor waits for an answer. 200ms feels instant; 3,000ms (3 seconds) feels broken.',
              'P99 Wait Time: Instead of only checking the "average" wait time, we check the slowest 1 out of 100 visitors (P99). If 99 people are happy but 1 person waits 10 seconds, that person leaves angry!',
              'Right-Sizing Tiers (Small / Medium / Large): Both App Servers and SQL Databases come in Small, Medium, and Large sizes. Pick Small or Medium when traffic is modest so you don’t blow your monthly budget.',
            ],
            analogy: {
              title: 'The Coffee Shop Line',
              text: 'If 2 customers walk in per second and your barista takes 1 second per drink, a line forms fast! Average wait time might look okay at first, but the last person in line (P99) ends up waiting way too long.',
            },
            tradeoffCard: {
              gain: [
                'Watching P99 wait time catches slowdowns before users quit your app.',
                'Knowing your normal Requests Per Second lets you pick a right-sized server without overpaying.',
              ],
              sacrifice: [
                'Making every single request super fast (low P99) usually costs more money or extra parts.',
                'Chasing 10ms speed when 200ms is already fine wastes budget.',
              ],
              bestWhen: 'You want a clear rule of thumb for whether your website feels snappy and healthy.',
              avoidWhen: 'Never ignore wait time—even a small site feels broken if pages take 3+ seconds to load.',
            },
          },
          {
            heading: 'What Happens When Too Many People Click at Once?',
            body: 'Every Server and Database has a limit to how many requests it can handle per second. When more requests arrive than it can handle, three bad things happen: wait times shoot up, requests start getting dropped (errors), and the computer can crash.',
            callout: {
              type: 'tip',
              title: 'You Don’t Need Fancy Math Yet',
              text: 'In this simulator, you can simply watch the utilization bar on each box. Green means comfortable; yellow or red means that box is getting overwhelmed!',
            },
          },
        ],
        quizzes: [
          {
            id: 'm1-l2-q1',
            question: 'Your dashboard shows 400 Requests Per Second (RPS), and your single App Server is rated for 450 RPS. Why is this risky?',
            context: 'Traffic is steady at 400 RPS, and your team thinks "we are under 450, so we have plenty of room."',
            options: [
              {
                id: 'a',
                label: 'Because RPS measures how many gigabytes of data are saved on disk, so 400 RPS means the hard drive is nearly full.',
                isCorrect: false,
                consequence: 'RPS measures incoming requests per second, not disk space. The problem is that running near 90% capacity causes wait times to spike.',
              },
              {
                id: 'b',
                label: 'Because DNS automatically blocks any website that goes above 400 requests per second.',
                isCorrect: false,
                consequence: 'DNS does not throttle your traffic at 400 RPS; the slowdown happens inside your overloaded App Server.',
              },
              {
                id: 'c',
                label: 'Because a server’s monthly cost doubles automatically whenever it passes 80% of its RPS capacity.',
                isCorrect: false,
                consequence: 'Server pricing does not double at 80% load—what spikes is user wait time (latency) as requests queue up.',
              },
              {
                id: 'd',
                label: 'Because running near maximum capacity creates a waiting line, causing latency (wait time) to shoot up sharply on small bursts.',
                isCorrect: true,
                consequence: 'Correct! Just like a coffee shop at 90% capacity, even a tiny burst of extra visitors creates a long line and slow responses.',
              },
            ],
          },
          {
            id: 'm1-l2-q2',
            question: 'Your website’s average wait time is a snappy 90ms, yet customer support is flooded with "your site is freezing" complaints. Which metric explains this?',
            context: '99% of requests finish in 70ms, while 1% of requests get stuck waiting 4,200ms (4.2 seconds).',
            options: [
              {
                id: 'a',
                label: 'P99 wait time (the slowest 1% of requests) is 4,200ms—averages hide painful slowdowns experienced by real users.',
                isCorrect: true,
                consequence: 'Yes! On a busy site, 1% of thousands of clicks is still dozens of angry users staring at a frozen screen every minute.',
              },
              {
                id: 'b',
                label: 'Average wait time only measures Database speed and ignores the App Server completely.',
                isCorrect: false,
                consequence: 'Average wait time includes the whole trip; it just gets mathematically pulled down by the 99% of fast requests.',
              },
              {
                id: 'c',
                label: 'Requests Per Second (RPS) is too low, which makes browsers wait 4 seconds before sending the next click.',
                isCorrect: false,
                consequence: 'Low RPS means fewer visitors, which makes servers faster, not slower.',
              },
              {
                id: 'd',
                label: 'The monthly cloud budget is too high, which causes servers to pause requests until billing resets.',
                isCorrect: false,
                consequence: 'Budget is a cost constraint, not a runtime pause; P99 latency is what exposes those 4.2-second stalls.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm1-c1',
      moduleId: 1,
      title: 'Lab 1: Build Your First Working Website',
      brief:
        'You are starting from a blank canvas with only Users (Browser). Build your first working website by adding DNS, an App Server, and a SQL Database while staying under $420/mo and 180ms P99.',
      difficulty: 'foundations',
      xpReward: 150,
      starterProblem:
        'Your canvas currently has only Users (Browser) with no DNS, no App Server, and no Database—so 100% of requests fail!',
      stepByStepGuide: [
        'Run the "Normal" scenario to confirm that Users alone cannot serve requests.',
        'Add a DNS Phonebook, an App Server, and a SQL Database from the Component Palette.',
        'Wire them together: Users (Browser) -> DNS -> App Server -> SQL Database, and right-size the App Server to "small" to fit the $420/mo budget.',
        'Re-run the simulation to confirm all SLA checks pass.',
      ],
      profile: {
        baseRps: 400,
        readRatio: 0.8,
        staticRatio: 0.1,
        avgPayloadKb: 12,
        strictAcidRequired: false,
        realTimeRequired: false,
        globalUsers: false,
        budgetMonthly: 420,
        targetP99Ms: 180,
        targetAvailability: 0.99,
        targetErrorRate: 0.01,
      },
      requiredScenarios: ['normal'],
      starterNodes: [
        node('m1-client', 'client', 'Users (Browser)', 80, 200),
      ],
      starterEdges: [],
      hints: [
        'Symptom: Requests fail immediately because there is no DNS, App Server, or Database to handle them.',
        'Concept: Every basic web app needs a flow: Users -> DNS Phonebook -> App Server -> SQL Database.',
        'Trade-off: Choose a "small" App Server and "small" SQL Database—they easily handle 400 RPS while staying well under the $420/mo budget.',
      ],
      recommendedComponents: ['client', 'dns', 'app-server', 'sql-db'],
      tasks: [
        {
          id: 'm1-t1',
          label: 'Place a DNS Phonebook to resolve user requests',
          check: { type: 'has-component', componentType: 'dns' },
        },
        {
          id: 'm1-t2',
          label: 'Wire App Server -> SQL Database',
          check: { type: 'has-edge-between', fromType: 'app-server', toType: 'sql-db' },
        },
        {
          id: 'm1-t3',
          label: 'Right-size App Server tier to "small"',
          check: {
            type: 'config-check',
            componentType: 'app-server',
            configKey: 'tier',
            expectedValue: 'small',
          },
        },
        {
          id: 'm1-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },

  // ============================================================================
  // MODULE 2: YOUR SITE WENT VIRAL! (SCALING & LOAD BALANCERS)
  // ============================================================================
  {
    id: 2,
    title: 'Your Site Went Viral! (Scaling & Load Balancers)',
    subtitle:
      'Learn what happens when thousands of people visit at once, and how to add more servers without chaos.',
    outcomes: [
      'Understand the difference between buying one bigger computer vs. adding more computers.',
      'Explain what a Load Balancer does using a simple restaurant host analogy.',
      'Understand why servers should be "stateless" so any server can help any user.',
      'Scale a single-server site to survive an 8x viral traffic spike.',
    ],
    lessons: [
      {
        id: 'm2-l1',
        moduleId: 2,
        title: 'Bigger Computer vs. More Computers',
        durationMinutes: 9,
        summary:
          'When your single server gets too slow, you have two choices: upgrade to a giant expensive computer, or add several normal computers working as a team.',
        toolsCovered: ['app-server', 'load-balancer'],
        sections: [
          {
            heading: 'Two Ways to Grow: Vertical vs. Horizontal Scaling',
            body: 'Imagine your website suddenly gets featured on TV and 8x more people show up. Your small App Server starts choking. You can fix this in two ways:',
            bullets: [
              'Bigger Computer (Vertical Scaling): Upgrade your server from "small" to "large" with a faster CPU and more memory. Super easy—you don’t have to change how your app works!',
              'More Computers (Horizontal Scaling): Instead of 1 giant server, run 3 or 4 normal servers side by side. If one breaks, the other 3 keep working!',
            ],
            analogy: {
              title: 'One Giant Truck vs. A Fleet of Delivery Vans',
              text: 'Vertical scaling is buying a bigger and bigger truck to carry more boxes. Eventually, the truck won’t fit down city streets—and if it gets a flat tire, zero boxes get delivered. Horizontal scaling is hiring 4 regular vans: if one van breaks down, the other 3 keep delivering!',
            },
            tradeoffCard: {
              gain: [
                'Adding more computers (horizontal) lets you grow almost without limit.',
                'If one server crashes, the others keep your website online.',
              ],
              sacrifice: [
                'You now need a traffic director (a Load Balancer) to split visitors across the servers.',
                'Upgrading one server (vertical) is simpler at first, but hits a ceiling quickly.',
              ],
              bestWhen: 'Traffic is growing fast or you cannot afford your whole site going down if one machine restarts.',
              avoidWhen: 'You have tiny traffic and want the simplest possible setup for a weekend project.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm2-l1-q1',
            question: 'Your team is debating whether to upgrade your single App Server to a giant machine (vertical scaling) or run 3 smaller App Servers (horizontal scaling). What critical problem does the single giant machine still have?',
            context: 'You are preparing for a busy weekend sale and want the site to stay online 24/7.',
            options: [
              {
                id: 'a',
                label: 'A giant server cannot connect to a SQL Database, so user orders would fail.',
                isCorrect: false,
                consequence: 'A giant server connects to a SQL Database just fine—the real issue is having no backup if it goes down.',
              },
              {
                id: 'b',
                label: 'A giant server slows down DNS lookups for every visitor.',
                isCorrect: false,
                consequence: 'DNS lookup speed depends on DNS, not the size of your App Server.',
              },
              {
                id: 'c',
                label: 'It remains a single point of failure—if that one machine crashes or needs a reboot, the entire website goes offline.',
                isCorrect: true,
                consequence: 'Exactly! Even the biggest computer can crash or need updates. Multiple servers let the others keep serving users.',
              },
              {
                id: 'd',
                label: 'Vertical scaling always costs more per request than running 100 tiny servers.',
                isCorrect: false,
                consequence: 'At small-to-medium scale, one bigger server can actually be cheaper to manage—the fatal flaw is zero redundancy and hitting a hardware ceiling.',
              },
            ],
          },
          {
            id: 'm2-l1-q2',
            question: 'Your traffic is 500 RPS during the day, 50 RPS at 3 AM, and occasionally jumps to 3,500 RPS for 20 minutes. Which scaling setup avoids both crashing during spikes and overpaying at night?',
            context: 'You have a tight monthly cloud budget.',
            options: [
              {
                id: 'a',
                label: 'Run 1 huge server sized for 4,000 RPS all month long so you never have to worry about spikes.',
                isCorrect: false,
                consequence: 'You will waste most of your budget paying for idle power 23 hours a day—and still crash if that 1 server reboots.',
              },
              {
                id: 'b',
                label: 'Run 2 medium servers as your baseline with Auto-Scaling enabled so extra servers spin up during spikes and shut down afterward.',
                isCorrect: true,
                consequence: 'Spot on! Baseline redundancy keeps you safe from a single crash, while Auto-Scaling handles spikes without wasting money at 3 AM.',
              },
              {
                id: 'c',
                label: 'Run 1 small server and rely on DNS to hold extra visitors in a waiting line during spikes.',
                isCorrect: false,
                consequence: 'DNS does not queue or hold user requests—it only hands out server addresses.',
              },
              {
                id: 'd',
                label: 'Turn off the SQL Database at night and keep user data in the App Server’s memory.',
                isCorrect: false,
                consequence: 'Turning off the Database breaks persistence and loses data; you want to scale compute, not shut down storage.',
              },
            ],
          },
        ],
      },
      {
        id: 'm2-l2',
        moduleId: 2,
        title: 'What Is a Load Balancer & Stateless Servers?',
        durationMinutes: 9,
        summary:
          'When you have 3 servers, how does a user’s phone know which one to talk to? Meet the Load Balancer—and learn why servers shouldn’t keep private notes in their pockets.',
        toolsCovered: ['load-balancer', 'app-server'],
        sections: [
          {
            heading: 'The Load Balancer: Your Website’s Front-Door Host',
            body: 'A Load Balancer sits in front of your App Servers. Every visitor arrives at the Load Balancer first, and it hands each request to whichever App Server is least busy. If one App Server crashes, the Load Balancer stops sending people there until it recovers.',
            bullets: [
              'Round Robin: Sends visitor 1 to Server A, visitor 2 to Server B, visitor 3 to Server C, and repeats.',
              'Least Connections: Checks which server is currently juggling the fewest visitors and sends the next person there.',
              'IP Hash: Pins each visitor’s IP address to one specific server. Useful if an app isn’t stateless yet, but it can overload one server if thousands of users share one office or mobile network.',
              'Auto-Scaling: Automatically turns on extra servers when traffic spikes, and turns them off at night to save money.',
            ],
            analogy: {
              title: 'The Restaurant Host',
              text: 'When you walk into a busy restaurant, you don’t wander into the kitchen picking a random chef. A host greets you at the door and seats you at a section where the server isn’t overwhelmed.',
            },
            callout: {
              type: 'tip',
              title: 'Not Just at the Front Door: Where Else Can a Load Balancer Go?',
              text: 'An External Load Balancer sits in front of your App Servers to greet incoming user traffic. Later, as your system grows, you can also place an Internal Load Balancer between your App Servers and a group of Microservices—or in front of multiple Read Replicas—to spread internal requests evenly.',
            },
          },
          {
            heading: 'Why Servers Must Be "Stateless"',
            body: 'If Server A keeps your shopping cart only in its own memory, and the Load Balancer sends your next click to Server B, Server B will say "Who are you? Your cart is empty!" To make multiple servers work smoothly, keep servers "stateless"—meaning they store carts and logins in the shared Database (or shared Cache), never in their own private memory.',
            tradeoffCard: {
              gain: [
                'Any server can handle any user’s click, making it easy to add or remove servers anytime.',
                'If one server restarts, nobody loses their shopping cart.',
              ],
              sacrifice: [
                'Servers must fetch user session info from a shared store (like a Database or Cache) instead of local RAM.',
                'Adds one extra network hop through the Load Balancer (only a few milliseconds).',
              ],
              bestWhen: 'You run 2 or more App Servers behind a Load Balancer.',
              avoidWhen: 'Only specialized live-connection servers (like multiplayer game servers) need to hold active connections in memory.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm2-l2-q1',
            question: 'You added a second App Server, and suddenly 20% of shoppers complain that items disappear from their cart when they click Checkout. What is the most likely cause?',
            context: 'A Load Balancer is alternating each user’s clicks between Server A and Server B.',
            options: [
              {
                id: 'a',
                label: 'Server A stored the shopping cart in its own local memory instead of a shared Database, so Server B cannot see it.',
                isCorrect: true,
                consequence: 'Spot on! When servers are not stateless, switching servers mid-visit loses the user’s session or cart.',
              },
              {
                id: 'b',
                label: 'The Load Balancer is using Least Connections instead of Round Robin, which deletes cart data.',
                isCorrect: false,
                consequence: 'Neither Round Robin nor Least Connections deletes data; the bug is storing user state inside one server’s private RAM.',
              },
              {
                id: 'c',
                label: 'DNS is pointing half your users to the wrong website name.',
                isCorrect: false,
                consequence: 'Users are reaching your Load Balancer fine—the problem happens between your two App Servers.',
              },
              {
                id: 'd',
                label: 'SQL Databases only allow one App Server to read from them at a time.',
                isCorrect: false,
                consequence: 'A SQL Database handles connections from many App Servers at once; that is exactly how stateless servers share data.',
              },
            ],
          },
          {
            id: 'm2-l2-q2',
            question: 'Your Load Balancer is sending traffic equally to 4 App Servers, but 1 server is stuck doing heavy report exports while the other 3 are idle. Which balancing rule fixes this?',
            context: 'Right now the Load Balancer uses Round Robin (1, 2, 3, 4, repeat).',
            options: [
              {
                id: 'a',
                label: 'Remove the Load Balancer and let DNS send all users to Server 1 first.',
                isCorrect: false,
                consequence: 'Removing the Load Balancer makes overload worse and removes automatic health checks.',
              },
              {
                id: 'b',
                label: 'Switch the Load Balancer to IP Hash so each user is permanently pinned to one server.',
                isCorrect: false,
                consequence: 'IP Hash pins users to a server regardless of how busy it is, which can make uneven load even worse.',
              },
              {
                id: 'c',
                label: 'Turn off Auto-Scaling so all 4 servers stay at the exact same CPU speed.',
                isCorrect: false,
                consequence: 'Disabling Auto-Scaling does not change how the Load Balancer picks which server gets the next request.',
              },
              {
                id: 'd',
                label: 'Switch the Load Balancer to Least Connections so new requests go to whichever server is currently juggling the fewest active requests.',
                isCorrect: true,
                consequence: 'Yes! Least Connections avoids piling new work onto a server that is already busy with slow requests.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm2-c1',
      moduleId: 2,
      title: 'Lab 2: Survive Your First Viral Rush',
      brief:
        'Your Lab 1 site runs on a single "small" App Server and "small" SQL Database with no Load Balancer. Under an 8x Viral Spike, it saturates and drops requests—and your budget is capped at $820/mo.',
      difficulty: 'foundations',
      xpReward: 200,
      starterProblem:
        'A single small App Server and small SQL Database cannot handle an 8x viral spike, and there is no Load Balancer to distribute traffic across multiple servers.',
      stepByStepGuide: [
        'Run both "Normal" and "Viral Spike" scenarios to see where your Lab 1 architecture passes and where it fails.',
        'Add a Load Balancer between DNS and your App Server.',
        'Scale your App Server horizontally (2+ medium instances with Auto-Scaling enabled) and upgrade your SQL Database to "large" within the $820/mo budget.',
        'Re-run all required scenarios to confirm every SLA check passes.',
      ],
      profile: {
        baseRps: 380,
        readRatio: 0.8,
        staticRatio: 0.25,
        avgPayloadKb: 12,
        strictAcidRequired: true,
        realTimeRequired: false,
        globalUsers: false,
        budgetMonthly: 820,
        targetP99Ms: 220,
        targetAvailability: 0.99,
        targetErrorRate: 0.01,
      },
      requiredScenarios: ['normal', 'viral-spike'],
      starterNodes: [
        node('m2-client', 'client', 'Users (Browser)', 60, 200),
        node('m2-dns', 'dns', 'DNS Phonebook', 260, 200, { dnsRouting: 'simple' }),
        node('m2-app', 'app-server', 'App Server', 520, 200, {
          instances: 1,
          tier: 'small',
          autoScale: false,
        }),
        node('m2-db', 'sql-db', 'SQL Database', 800, 200, {
          tier: 'small',
          replicationMode: 'none',
        }),
      ],
      starterEdges: [
        edge('m2-e1', 'm2-client', 'm2-dns', 'http'),
        edge('m2-e2', 'm2-dns', 'm2-app', 'http'),
        edge('m2-e3', 'm2-app', 'm2-db', 'tcp'),
      ],
      hints: [
        'Symptom: During "Viral Spike" (3,040 RPS), the single small App Server and small SQL DB hit 100% capacity and drop requests.',
        'Concept: Horizontal scaling with multiple stateless servers behind a Load Balancer (plus Auto-Scaling) handles spikes without a single point of failure.',
        'Trade-off: 2 "medium" auto-scaling App Servers ($240) + a Load Balancer ($45) + a "large" SQL DB gives plenty of burst capacity well under $820/mo.',
      ],
      recommendedComponents: ['client', 'dns', 'load-balancer', 'app-server', 'sql-db'],
      tasks: [
        {
          id: 'm2-t1',
          label: 'Add a Load Balancer to distribute traffic',
          check: { type: 'has-component', componentType: 'load-balancer' },
        },
        {
          id: 'm2-t2',
          label: 'Wire Load Balancer -> App Server',
          check: { type: 'has-edge-between', fromType: 'load-balancer', toType: 'app-server' },
        },
        {
          id: 'm2-t3',
          label: 'Enable Auto-Scaling on App Server',
          check: {
            type: 'config-check',
            componentType: 'app-server',
            configKey: 'autoScale',
            expectedValue: true,
          },
        },
        {
          id: 'm2-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },

  // ============================================================================
  // MODULE 3: MAKING IT FAST WITHOUT MELTING YOUR DATABASE (CACHING & CDNs)
  // ============================================================================
  {
    id: 3,
    title: 'Making It Fast Without Melting Your Database',
    subtitle:
      'Discover why Databases get slow when everyone reads the same thing, and how Caches & CDNs speed everything up.',
    outcomes: [
      'Understand how a Cache works using the "sticky note on your desk" analogy.',
      'Know the difference between a Cache Hit and a Cache Miss.',
      'Avoid beginner caching traps: stale data, risky write-back, and Cache Stampedes.',
      'Use a CDN and Object Storage to serve images fast without stressing your servers.',
    ],
    lessons: [
      {
        id: 'm3-l1',
        moduleId: 3,
        title: 'The Sticky Note Trick (What Is a Cache?)',
        durationMinutes: 9,
        summary:
          'Databases save data safely on hard drives, which takes time to read. A Cache keeps popular answers in ultra-fast memory so you don’t have to ask the Database every time.',
        toolsCovered: ['redis-cache', 'local-cache'],
        sections: [
          {
            heading: 'Cache Hit vs. Cache Miss',
            body: 'In almost every app, thousands of people ask for the exact same thing (like the homepage or top 10 products). Asking your SQL Database to look up the same answer 2,000 times per second wastes effort. Instead, we put a fast memory store like Redis Cache in front of the Database:',
            bullets: [
              'Cache Hit: The Server checks the Cache first, finds the answer immediately, and replies in ~2 milliseconds. The Database isn’t bothered at all!',
              'Cache Miss: The answer isn’t in the Cache yet. The Server asks the Database, sends the answer to the user, and saves a copy in the Cache for the next visitor.',
              'Eviction Policies (LRU, LFU, TTL-Only): Memory is smaller than a hard drive, so when the Cache fills up, it evicts old items—either Least Recently Used (LRU), Least Frequently Used (LFU), or strictly when their TTL timer expires.',
              'In-Process Local Cache: For tiny, rarely changing settings (like feature flags), an App Server can also keep a Local Cache inside its own RAM (~0.5ms), though servers won’t share updates until the local TTL expires.',
            ],
            analogy: {
              title: 'The Sticky Note on Your Desk',
              text: 'Your Database is a giant filing cabinet in the basement—safe, organized, but slow to walk down and search. A Cache is a sticky note right on your desk with the 10 phone numbers everyone keeps asking for. Checking the sticky note takes 1 second; walking to the basement takes 2 minutes.',
            },
            tradeoffCard: {
              gain: [
                'Makes popular pages 10x–50x faster for users.',
                'Protects your Database from melting under heavy read traffic.',
              ],
              sacrifice: [
                'Costs extra money for fast memory (RAM).',
                'You have to decide when to update or expire the cached copy so it doesn’t stay outdated.',
              ],
              bestWhen: 'Far more people are reading data than changing it (like news feeds, product pages, or leaderboards).',
              avoidWhen: 'Every single request is unique and never repeated, or you need 100% live bank-account balances.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm3-l1-q1',
            question: 'Your product page is viewed 10,000 times per minute, while sellers only update prices once an hour. Where should your App Servers read the product details from?',
            context: 'Your SQL Database is at 95% CPU from repeating the exact same product lookup.',
            options: [
              {
                id: 'a',
                label: 'Store the product catalog inside each App Server’s local variable and never expire it.',
                isCorrect: false,
                consequence: 'If sellers update a price, every App Server would hold stale data forever—and each server would have to fetch it separately.',
              },
              {
                id: 'b',
                label: 'Put a shared Redis Cache in front of the Database so App Servers get repeat reads from fast memory in ~2ms.',
                isCorrect: true,
                consequence: 'Correct! A shared Cache serves thousands of repeat reads from fast RAM without hammering your SQL Database.',
              },
              {
                id: 'c',
                label: 'Increase DNS TTL so browsers don’t have to ask for the website address as often.',
                isCorrect: false,
                consequence: 'DNS only caches the server’s IP address, not your product database rows—your SQL Database would still get slammed.',
              },
              {
                id: 'd',
                label: 'Add a second Load Balancer in front of the SQL Database to split the queries.',
                isCorrect: false,
                consequence: 'A Load Balancer cannot answer queries itself or reduce database work if there is still only one SQL Database behind it.',
              },
            ],
          },
          {
            id: 'm3-l1-q2',
            question: 'When a user requests an item that is NOT in the Redis Cache yet (a "Cache Miss"), what should happen in a Cache-Aside setup?',
            context: 'A brand-new product was just added, and the first shopper clicks on it.',
            options: [
              {
                id: 'a',
                label: 'The App Server immediately returns a "404 Not Found" error until a background job warms the cache.',
                isCorrect: false,
                consequence: 'Returning an error on a cache miss would break every brand-new page! The Cache is just a shortcut, not the source of truth.',
              },
              {
                id: 'b',
                label: 'The Load Balancer retries the request on a different App Server hoping that server has it.',
                isCorrect: false,
                consequence: 'Redis is a shared cache across all App Servers, so another App Server would see the exact same miss.',
              },
              {
                id: 'c',
                label: 'The Cache creates a blank placeholder record and waits for the user to fill it in.',
                isCorrect: false,
                consequence: 'The Cache never invents data; the real record lives in the permanent Database.',
              },
              {
                id: 'd',
                label: 'The App Server fetches the item from the Database, saves a copy into the Cache for next time, and returns it to the user.',
                isCorrect: true,
                consequence: 'Spot on! Only the first visitor pays the slower Database trip; everyone after gets a fast Cache Hit.',
              },
            ],
          },
        ],
      },
      {
        id: 'm3-l2',
        moduleId: 3,
        title: 'Caching Trade-Offs (Stale Data, Write-Back Risk & CDNs)',
        durationMinutes: 10,
        summary:
          'Caching feels like magic, but it has real trade-offs: slightly old data, stampedes when a timer expires, and why CDNs handle images better than your servers.',
        toolsCovered: ['redis-cache', 'cdn', 'object-storage'],
        sections: [
          {
            heading: '3 Common Caching Traps (And How to Avoid Them)',
            body: 'Once you add a Cache, three sneaky problems can show up if you aren’t careful:',
            bullets: [
              '1. Stale Data (Old Sticky Notes): If a seller changes a product price in the Database, the Cache might still show the old price until its timer (TTL = Time To Live) runs out.',
              '2. Caching Strategies (Cache-Aside, Read-Through, Write-Through vs. Write-Back): In Cache-Aside (or Read-Through), reads check Redis first and writes go safely to the Database. Write-Through updates both together. Write-Back saves ONLY to Redis first and flushes later—if Redis crashes before flushing, that new data is lost forever!',
              '3. Cache Stampede & Single-Node Risk: If a popular item’s TTL expires at 12:00 PM, 1,000 users can miss at once and slam the Database—unless Stampede Protection (single-flight locking) is enabled. Also run 2+ Redis nodes so one node crash doesn’t wipe your entire cache.',
            ],
            callout: {
              type: 'warning',
              title: 'What If the Cache Crashes?',
              text: 'If your Cache goes down, all traffic suddenly hits your Database directly. Always keep your Database strong enough (or use Stampede Protection) so a cache hiccup doesn’t knock over your whole site.',
            },
          },
          {
            heading: 'CDNs & Object Storage: Serving Photos Around the World',
            body: 'Should your App Server and SQL Database send big product photos or videos? No! Save photos and videos in Object Storage (a giant cloud warehouse for files), and put a CDN (Content Delivery Network) in front of it. A CDN keeps copies of your images in hundreds of local cities worldwide so users download them from nearby instead of across an ocean.',
            analogy: {
              title: 'Local Grocery Stores vs. One Faraway Farm',
              text: 'Instead of making every shopper in Tokyo fly to New York to buy milk, a CDN puts local neighborhood stores in Tokyo, London, and New York. Shoppers get their images from the store down the street!',
            },
            tradeoffCard: {
              gain: [
                'CDNs slash page load times for users far away and take huge bandwidth load off your servers.',
                'Stampede Protection prevents thousands of simultaneous misses from crashing your Database.',
              ],
              sacrifice: [
                'Cached pages or CDN images can take a few seconds or minutes (TTL) to show updates.',
                'Adding a CDN and Object Storage adds monthly cost and extra pieces to configure.',
              ],
              bestWhen: 'You serve images, videos, or popular read-only pages to lots of users.',
              avoidWhen: 'Private, real-time financial data that changes every millisecond shouldn’t be cached on a public CDN.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm3-l2-q1',
            question: 'An engineer enables "Write-Back" caching on Redis so user profile updates feel instant. Why does this create a serious durability risk?',
            context: 'Redis is running in memory, and a power blip or out-of-memory crash hits the Redis node.',
            options: [
              {
                id: 'a',
                label: 'Write-Back caching forces every write to go through the CDN first, which slows down saves.',
                isCorrect: false,
                consequence: 'CDNs cache static files at the edge; Write-Back is between your App Server, Redis, and Database.',
              },
              {
                id: 'b',
                label: 'Write-Back caching disables TTL expiration, so old items can never be evicted when RAM fills up.',
                isCorrect: false,
                consequence: 'Eviction still works; the real danger is that recent writes exist ONLY in volatile RAM before reaching the Database.',
              },
              {
                id: 'c',
                label: 'Updates are acknowledged to the user while sitting only in Redis memory—if Redis crashes before flushing to the Database, those writes are lost.',
                isCorrect: true,
                consequence: 'Exactly! RAM is temporary. If you cannot afford to lose recent saves, use Cache-Aside or Write-Through instead.',
              },
              {
                id: 'd',
                label: 'Write-Back caching prevents the Load Balancer from routing traffic to multiple App Servers.',
                isCorrect: false,
                consequence: 'Load Balancing still works normally; the risk is data loss on a cache crash.',
              },
            ],
          },
          {
            id: 'm3-l2-q2',
            question: 'Every day at 12:00 PM, your homepage cache expires and 3,000 users hit the Database at the exact same millisecond. Which setting stops this "Cache Stampede"?',
            context: 'You already have Redis Cache connected, and normal traffic is fast—until TTL expires.',
            options: [
              {
                id: 'a',
                label: 'Enable Stampede Protection (single-flight locking) so only 1 request queries the Database while the other 2,999 share that fresh result.',
                isCorrect: true,
                consequence: 'Yes! Coalescing simultaneous misses protects your Database from sudden thundering-herd spikes.',
              },
              {
                id: 'b',
                label: 'Set the Cache TTL to 1 second so expired items refresh more frequently.',
                isCorrect: false,
                consequence: 'A 1-second TTL actually causes stampedes 60 times a minute instead of once an hour!',
              },
              {
                id: 'c',
                label: 'Switch the Cache from Cache-Aside to Write-Back so reads skip the Database.',
                isCorrect: false,
                consequence: 'Write-Back changes how writes are saved, not what happens when 3,000 reads miss an expired key at once.',
              },
              {
                id: 'd',
                label: 'Put a CDN in front of the SQL Database so the Database never receives read queries.',
                isCorrect: false,
                consequence: 'CDNs cache static assets (images, CSS, JS) at the edge—they do not sit behind App Servers to protect SQL queries.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm3-c1',
      moduleId: 3,
      title: 'Lab 3: Speed Up Slow Reads Without Losing Data',
      brief:
        'Your Lab 2 site now faces 1,200 RPS (90% reads), Cache Stampedes, and Cache Node Crashes—with no Cache or CDN yet! Add caching and static-asset offloading under $1,450/mo.',
      difficulty: 'foundations',
      xpReward: 250,
      starterProblem:
        'Without a Redis Cache or CDN, every read hits your SQL Database directly, causing slow P99 latency and overloading the database.',
      stepByStepGuide: [
        'Run all three required scenarios ("Normal", "Cache Stampede", and "Cache Node Crash") to see how your Lab 2 architecture performs.',
        'Add a CDN in front of the Load Balancer to offload static assets, and add a Redis Cache wired to your App Servers.',
        'Configure Redis with 2+ instances, "cache-aside" strategy, and Stampede Protection enabled within the $1,450/mo budget.',
        'Re-run all three scenarios to verify zero data loss and passing SLAs.',
      ],
      profile: {
        baseRps: 1200,
        readRatio: 0.9,
        staticRatio: 0.25,
        avgPayloadKb: 18,
        strictAcidRequired: true,
        realTimeRequired: false,
        globalUsers: false,
        budgetMonthly: 1450,
        targetP99Ms: 180,
        targetAvailability: 0.99,
        targetErrorRate: 0.015,
      },
      requiredScenarios: ['normal', 'cache-stampede', 'cache-node-crash'],
      starterNodes: [
        node('m3-client', 'client', 'Users (Browser)', 60, 200),
        node('m3-dns', 'dns', 'DNS Phonebook', 240, 200, { dnsRouting: 'simple' }),
        node('m3-lb', 'load-balancer', 'Load Balancer', 440, 200, { lbAlgorithm: 'least-conn' }),
        node('m3-app', 'app-server', 'App Servers', 660, 200, {
          instances: 2,
          tier: 'medium',
          autoScale: true,
        }),
        node('m3-db', 'sql-db', 'SQL Database', 900, 200, {
          tier: 'large',
          replicationMode: 'none',
        }),
      ],
      starterEdges: [
        edge('m3-e1', 'm3-client', 'm3-dns', 'http'),
        edge('m3-e2', 'm3-dns', 'm3-lb', 'http'),
        edge('m3-e3', 'm3-lb', 'm3-app', 'http'),
        edge('m3-e4', 'm3-app', 'm3-db', 'tcp'),
      ],
      hints: [
        'Symptom: Without caching, 1,200 RPS of reads hammers the SQL Database and pushes P99 latency over target.',
        'Concept: A CDN offloads static files, while Redis Cache with Stampede Protection, 2+ nodes, and Cache-Aside protects the DB safely.',
        'Trade-off: Cache-Aside writes to SQL first (zero data loss on cache crash) and 2 Redis nodes survive a single cache node failure under $1,450/mo.',
      ],
      recommendedComponents: [
        'client',
        'dns',
        'cdn',
        'load-balancer',
        'app-server',
        'redis-cache',
        'sql-db',
      ],
      tasks: [
        {
          id: 'm3-t1',
          label: 'Add a Redis Cache to absorb hot reads',
          check: { type: 'has-component', componentType: 'redis-cache' },
        },
        {
          id: 'm3-t2',
          label: 'Wire App Server -> Redis Cache',
          check: { type: 'has-edge-between', fromType: 'app-server', toType: 'redis-cache' },
        },
        {
          id: 'm3-t3',
          label: 'Enable Stampede Protection on Redis Cache',
          check: {
            type: 'config-check',
            componentType: 'redis-cache',
            configKey: 'stampedeProtection',
            expectedValue: true,
          },
        },
        {
          id: 'm3-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },

  // ============================================================================
  // MODULE 4: PROTECTING THE FRONT DOOR (RATE LIMITERS & API GATEWAYS)
  // ============================================================================
  {
    id: 4,
    title: 'Protecting the Front Door (Rate Limiters & API Gateways)',
    subtitle:
      'Keep spam bots and traffic floods from knocking your app offline, and organize your front door cleanly.',
    outcomes: [
      'Understand how a Rate Limiter blocks spam bots before they reach your servers.',
      'Compare Token Bucket vs. Fixed Window rate limiting in plain English.',
      'Know what an API Gateway does as your app’s organized front desk.',
      'Defend an app against a 6x Bot DDoS flood without blocking real users.',
    ],
    lessons: [
      {
        id: 'm4-l1',
        moduleId: 4,
        title: 'Stopping Spam Bots & Floods (Rate Limiting)',
        durationMinutes: 8,
        summary:
          'Sometimes traffic isn’t real customers—it’s automated bots trying to scrape data or guess passwords. A Rate Limiter stops them at the door.',
        toolsCovered: ['rate-limiter'],
        sections: [
          {
            heading: 'A Polite Bouncer at the Front Door',
            body: 'A Rate Limiter counts how many requests each visitor (or IP address) sends. If someone sends 500 requests in 1 second, it is almost certainly a bot—so the Rate Limiter politely blocks the extra requests ("Too Many Requests") before they waste your App Server or Database power.',
            bullets: [
              'Fixed Window: Resets the counter every minute (e.g., max 60 clicks per minute). Simple, though a clever bot could send 60 clicks at 12:00:59 and 60 more at 12:01:01 (a 2x boundary spike).',
              'Sliding Window: Tracks a rolling time window so bots cannot exploit clock resets with a double burst.',
              'Token Bucket: Gives each user a bucket of tokens that refills steadily (e.g., 1 token per second). Allows a small normal burst of clicks while blocking nonstop floods.',
            ],
            analogy: {
              title: 'The Club Bouncer with a Clicker',
              text: 'Instead of letting one loud person push past the door 100 times a minute and crowd the bar, the bouncer says: "You get 10 entries per minute—everyone else waits or gets turned away." Real guests barely notice; spammers get stopped outside.',
            },
            tradeoffCard: {
              gain: [
                'Stops spam bots and accidental infinite loops from crashing your Database.',
                'Saves huge amounts of server CPU and cloud money during attacks.',
              ],
              sacrifice: [
                'If you set the limit too low, real power-users or people sharing one office Wi-Fi might get blocked by mistake.',
                'Adds a tiny check (1–3ms) to incoming requests.',
              ],
              bestWhen: 'You have public login pages, search bars, or checkout buttons that bots love to attack.',
              avoidWhen: 'Never skip rate limiting on a public website—even a tiny bug in someone’s browser can accidentally flood you.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm4-l1-q1',
            question: 'Your login page is being hammered by 2,500 automated bot requests per second. Why is putting a Rate Limiter at the front door better than rejecting bad logins inside your App Server code?',
            context: 'Your App Servers and SQL Database are already busy serving real customers.',
            options: [
              {
                id: 'a',
                label: 'Because App Servers cannot count how many requests a single user sends.',
                isCorrect: false,
                consequence: 'App Servers can count requests, but by the time a request reaches the App Server, it has already consumed server CPU and connections.',
              },
              {
                id: 'b',
                label: 'Because a Rate Limiter permanently bans bot IP addresses at the DNS level.',
                isCorrect: false,
                consequence: 'Rate Limiters shed excess requests at the edge/gateway layer; DNS does not block individual requests.',
              },
              {
                id: 'c',
                label: 'Because Rate Limiters automatically cache login pages so bots never need to hit the server.',
                isCorrect: false,
                consequence: 'Rate Limiters throttle and reject excess traffic—they do not cache personalized login attempts.',
              },
              {
                id: 'd',
                label: 'Because shedding bot traffic at the edge stops fake requests before they consume App Server threads and Database connections.',
                isCorrect: true,
                consequence: 'Yes! Blocking abusive traffic early protects your expensive compute and storage tiers from collapsing.',
              },
            ],
          },
          {
            id: 'm4-l1-q2',
            question: 'Your team sets a strict Rate Limiter cap of 200 RPS to stop bots—even though real users send 600 RPS at lunchtime. What happens to real customers?',
            context: 'You are reviewing error logs during normal lunchtime traffic.',
            options: [
              {
                id: 'a',
                label: 'Real users wait in a smooth line behind the Rate Limiter until lunchtime ends.',
                isCorrect: false,
                consequence: 'A Rate Limiter rejects excess requests immediately (HTTP 429) rather than holding them in a long queue.',
              },
              {
                id: 'b',
                label: 'Only bots get blocked because Rate Limiters automatically tell bots and humans apart.',
                isCorrect: false,
                consequence: 'If the global traffic cap is set below legitimate traffic, the Rate Limiter drops real users too!',
              },
              {
                id: 'c',
                label: 'Two-thirds of real customer requests get rejected with "Too Many Requests" errors because the cap is below normal peak traffic.',
                isCorrect: true,
                consequence: 'Spot on! Always size your Rate Limiter cap above legitimate peak RPS, and prefer Token Bucket or Sliding Window for bursts.',
              },
              {
                id: 'd',
                label: 'The Rate Limiter forwards the extra 400 RPS straight to the SQL Database.',
                isCorrect: false,
                consequence: 'A Rate Limiter drops excess traffic; it never bypasses App Servers straight to the Database.',
              },
            ],
          },
        ],
      },
      {
        id: 'm4-l2',
        moduleId: 4,
        title: 'One Organized Front Desk (API Gateway)',
        durationMinutes: 8,
        summary:
          'As your app grows, you don’t want every backend server checking logins, counting requests, and routing traffic. Put one organized front desk in charge.',
        toolsCovered: ['api-gateway', 'rate-limiter'],
        sections: [
          {
            heading: 'What Does an API Gateway Do?',
            body: 'An API Gateway is the single organized front door for your backend. When a mobile app or browser asks for `/login`, `/orders`, or `/profile`, the API Gateway handles common chores in one place before passing the request along:',
            bullets: [
              'Checks IDs (Authentication): Verifies the user is logged in before letting them reach private servers.',
              'Routes to the Right Team: Sends `/orders` requests to your Order servers and `/search` requests to Search.',
              'Enforces Safety Rules: Works hand-in-hand with Rate Limiting (with its own Gateway Throttle Limit) and blocks malformed requests.',
              'L4 (TCP) vs. L7 (HTTP/gRPC) Load Balancing: An L4 Load Balancer forwards raw TCP packets super fast without reading URLs. An L7 Load Balancer (and API Gateway) understands HTTP URLs, headers, and HTTPS, letting you route `/api` differently from `/images`.',
            ],
            analogy: {
              title: 'A Hotel Front Desk',
              text: 'When you arrive at a large hotel, you don’t knock on random doors looking for housekeeping or the gym. You stop at the Front Desk: they check your ID, hand you a keycard, and point you to the exact elevator you need.',
            },
            tradeoffCard: {
              gain: [
                'Keeps security, login checks, and routing clean in one place instead of repeating code everywhere.',
                'Makes it easy to split your backend into smaller services later without confusing the mobile app.',
              ],
              sacrifice: [
                'Adds a small amount of monthly cost and a few milliseconds of wait time.',
                'If the API Gateway is misconfigured, it can block legitimate users.',
              ],
              bestWhen: 'Your app has multiple features/routes, user logins, or mobile + web clients.',
              avoidWhen: 'A tiny single-page static website with no logins or backend APIs.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm4-l2-q1',
            question: 'Your app now has separate backend servers for Login, Orders, and Search. Why add an API Gateway in front of them?',
            context: 'Right now, every backend server has to verify login tokens and handle routing rules on its own.',
            options: [
              {
                id: 'a',
                label: 'It centralizes login checks, request routing, and basic throttling in one organized front door.',
                isCorrect: true,
                consequence: 'Exactly! One front desk keeps security consistent and lets backend teams focus on business logic.',
              },
              {
                id: 'b',
                label: 'It replaces your Load Balancer, Redis Cache, and SQL Database with a single cheaper box.',
                isCorrect: false,
                consequence: 'An API Gateway only handles front-door routing and auth; you still need Load Balancers, Caches, and Databases behind it.',
              },
              {
                id: 'c',
                label: 'It eliminates all network latency so requests reach your Database in 0ms.',
                isCorrect: false,
                consequence: 'An API Gateway actually adds a small hop (~8ms) in exchange for cleaner security and routing.',
              },
              {
                id: 'd',
                label: 'It automatically scales your SQL Database when order traffic spikes.',
                isCorrect: false,
                consequence: 'An API Gateway routes and throttles HTTP requests; it does not scale your Database.',
              },
            ],
          },
          {
            id: 'm4-l2-q2',
            question: 'What is the main risk if you route 100% of your public traffic through an API Gateway without sizing or protecting it?',
            context: 'A sudden bot flood hits your website.',
            options: [
              {
                id: 'a',
                label: 'The API Gateway will accidentally convert all SQL data into static files.',
                isCorrect: false,
                consequence: 'API Gateways only forward requests and check auth; they never touch your database format.',
              },
              {
                id: 'b',
                label: 'If the API Gateway itself gets overwhelmed, every single backend route behind it stalls at once.',
                isCorrect: true,
                consequence: 'Right! A single front door must be paired with a Rate Limiter and enough capacity so it never becomes a bottleneck.',
              },
              {
                id: 'c',
                label: 'Browsers will bypass the API Gateway and connect directly to the Redis Cache.',
                isCorrect: false,
                consequence: 'Browsers cannot reach internal caches directly; they hit whatever public entry point DNS points to.',
              },
              {
                id: 'd',
                label: 'Users will be forced to re-enter their password on every image load.',
                isCorrect: false,
                consequence: 'Static images should be served via a CDN, and login tokens are checked automatically in headers.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm4-c1',
      moduleId: 4,
      title: 'Lab 4: Block a Spam Bot Flood',
      brief:
        'Your Lab 3 architecture has no Rate Limiter at the front door. Under a 6x Bot DDoS flood, malicious traffic overwhelms your origin servers! Add and tune perimeter protection under $1,500/mo.',
      difficulty: 'intermediate',
      xpReward: 250,
      starterProblem:
        'Without a Rate Limiter at the perimeter, a 6x Bot DDoS flood passes straight through to your Load Balancer and App Servers, saturating the origin!',
      stepByStepGuide: [
        'Run both "Normal" and "Bot DDoS" scenarios to observe how bot traffic overwhelms your unprotected origin.',
        'Add a Rate Limiter between the CDN and Load Balancer.',
        'Configure it with Token Bucket and a cap above 1,500 RPS (e.g., 1,500–2,000 RPS) so real users pass while bots are shed under $1,500/mo.',
        'Re-run both required scenarios to verify every SLA check passes.',
      ],
      profile: {
        baseRps: 950,
        readRatio: 0.85,
        staticRatio: 0.2,
        avgPayloadKb: 15,
        strictAcidRequired: true,
        realTimeRequired: false,
        globalUsers: false,
        budgetMonthly: 1500,
        targetP99Ms: 200,
        targetAvailability: 0.995,
        targetErrorRate: 0.02,
      },
      requiredScenarios: ['normal', 'bot-ddos'],
      starterNodes: [
        node('m4-client', 'client', 'Users & Bots', 50, 200),
        node('m4-dns', 'dns', 'DNS Phonebook', 220, 200, { dnsRouting: 'simple' }),
        node('m4-cdn', 'cdn', 'CDN', 390, 200, { cdnTtlSec: 3600 }),
        node('m4-lb', 'load-balancer', 'Load Balancer', 570, 200, { lbAlgorithm: 'least-conn' }),
        node('m4-app', 'app-server', 'App Servers', 760, 200, {
          instances: 2,
          tier: 'medium',
          autoScale: true,
        }),
        node('m4-cache', 'redis-cache', 'Redis Cache', 980, 110, {
          instances: 2,
          cacheStrategy: 'cache-aside',
          stampedeProtection: true,
          cacheTtlSec: 300,
        }),
        node('m4-db', 'sql-db', 'SQL Database', 980, 290, {
          tier: 'large',
          replicationMode: 'none',
        }),
      ],
      starterEdges: [
        edge('m4-e1', 'm4-client', 'm4-dns', 'http'),
        edge('m4-e2', 'm4-dns', 'm4-cdn', 'http'),
        edge('m4-e3', 'm4-cdn', 'm4-lb', 'http'),
        edge('m4-e4', 'm4-lb', 'm4-app', 'http'),
        edge('m4-e5', 'm4-app', 'm4-cache', 'tcp'),
        edge('m4-e6', 'm4-app', 'm4-db', 'tcp'),
      ],
      hints: [
        'Symptom: During "Bot DDoS" (5,700 RPS), bots flood your Load Balancer and App Servers.',
        'Concept: Placing a Rate Limiter before the Load Balancer sheds excess bot requests before they reach your App Servers or Database.',
        'Trade-off: Set the Rate Limiter cap comfortably above legitimate burst RPS (e.g., 1,500–2,000 RPS) with Token Bucket so legitimate users never get blocked.',
      ],
      recommendedComponents: [
        'client',
        'dns',
        'cdn',
        'rate-limiter',
        'api-gateway',
        'load-balancer',
        'app-server',
        'redis-cache',
        'sql-db',
      ],
      tasks: [
        {
          id: 'm4-t1',
          label: 'Add a Rate Limiter at the perimeter',
          check: { type: 'has-component', componentType: 'rate-limiter' },
        },
        {
          id: 'm4-t2',
          label: 'Wire Rate Limiter -> Load Balancer',
          check: { type: 'has-edge-between', fromType: 'rate-limiter', toType: 'load-balancer' },
        },
        {
          id: 'm4-t3',
          label: 'Set Rate Limiter cap to at least 1,000 RPS',
          check: {
            type: 'config-check',
            componentType: 'rate-limiter',
            configKey: 'rateLimitRps',
            minNumber: 1000,
          },
        },
        {
          id: 'm4-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },

  // ============================================================================
  // MODULE 5: NEVER LOSE USER DATA (SQL VS. NOSQL & DATABASE COPIES)
  // ============================================================================
  {
    id: 5,
    title: 'Never Lose User Data (SQL vs. NoSQL & Database Copies)',
    subtitle:
      'Choose the right kind of Database for your data, and learn how Database copies keep you online if your main Database crashes.',
    outcomes: [
      'Know when to use SQL (strict bank ledger) vs. NoSQL (flexible sticky notes).',
      'Understand how Read Replicas share read traffic and act as a backup.',
      'Explain the trade-off between Synchronous (zero data loss) and Asynchronous (faster) database copying.',
      'Survive a sudden Primary Database crash without losing user money or orders.',
    ],
    lessons: [
      {
        id: 'm5-l1',
        moduleId: 5,
        title: 'SQL vs. NoSQL (Strict Bank Ledger vs. Flexible Sticky Notes)',
        durationMinutes: 9,
        summary:
          'Not all data is the same! Bank balances need strict rules so money never vanishes; social feeds and activity logs need fast, flexible growth.',
        toolsCovered: ['sql-db', 'nosql-db', 'object-storage'],
        sections: [
          {
            heading: 'Picking the Right Notebook for the Job',
            body: 'Beginners often ask: "Which database is better, SQL or NoSQL?" Neither is universally better—they are built for different jobs:',
            bullets: [
              'SQL Database (Strict Bank Ledger): Organizes data into neat tables with strict rules. Guarantees "all-or-nothing" transactions (ACID)—if you transfer $50 from Alice to Bob, it never takes $50 from Alice without giving $50 to Bob.',
              'NoSQL Database (Flexible Sticky Notes): Stores flexible documents without rigid tables. Built to scale across many machines easily for massive feeds, user activity logs, or shopping carts.',
              'Object Storage (File Warehouse): Built for big files like photos, PDFs, and videos—never stuff giant video files inside SQL!',
              'Full-Text Search Index: A specialized search engine (like Elasticsearch) for typo-tolerant product search, autocomplete, and filters without slowing down SQL.',
            ],
            analogy: {
              title: 'A Bank Ledger vs. A Bulletin Board of Index Cards',
              text: 'SQL is a bank’s double-checked accounting ledger where every column must add up to the penny. NoSQL is a giant bulletin board where you can pin different-shaped index cards super fast without waiting for an accountant to check every line.',
            },
            tradeoffCard: {
              gain: [
                'SQL protects money, inventory, and orders with strict accuracy guarantees.',
                'NoSQL scales easily to huge write speeds and flexible data shapes.',
              ],
              sacrifice: [
                'SQL is harder to split across dozens of servers when it grows gigantic.',
                'NoSQL often trades away strict multi-row transactions in exchange for speed.',
              ],
              bestWhen: 'Use SQL for payments, bookings, and user accounts; use NoSQL for logs, feeds, or high-speed sensor data.',
              avoidWhen: 'Never use eventual-consistency NoSQL for bank balances or limited-stock ticket sales!',
            },
          },
        ],
        quizzes: [
          {
            id: 'm5-l1-q1',
            question: 'You are designing a checkout and wallet system where deducting $50 from a buyer and crediting a seller must NEVER end up half-finished. Which storage choice fits best?',
            context: 'You are comparing SQL, NoSQL, and Object Storage for your core ledger.',
            options: [
              {
                id: 'a',
                label: 'Eventual-consistency NoSQL, because it scales writes faster across multiple nodes.',
                isCorrect: false,
                consequence: 'Eventual consistency trades away strict multi-row transactions—meaning a crash mid-transfer can leave balances out of sync.',
              },
              {
                id: 'b',
                label: 'A Relational SQL Database, because it enforces strict all-or-nothing (ACID) transactions across related rows.',
                isCorrect: true,
                consequence: 'Correct! SQL guarantees that either both the deduction and the credit succeed together, or neither happens.',
              },
              {
                id: 'c',
                label: 'Object Storage, because its 99.999999999% durability prevents any money from being lost.',
                isCorrect: false,
                consequence: 'Object Storage is durable for static files (photos/PDFs), not for fast row-by-row financial transactions.',
              },
              {
                id: 'd',
                label: 'Redis Cache in Write-Back mode, because RAM is faster than disk.',
                isCorrect: false,
                consequence: 'Write-Back caching risks losing recent writes if a Redis node crashes before flushing to disk.',
              },
            ],
          },
          {
            id: 'm5-l1-q2',
            question: 'Users upload 5 MB profile photos and 50 MB videos. A teammate suggests storing those files directly inside your SQL Database tables so everything is in one place. Why is this a bad idea?',
            context: 'Your app already has a SQL Database for user accounts and orders.',
            options: [
              {
                id: 'a',
                label: 'Large media files bloat SQL backups, eat expensive database memory, and slow down normal queries—Object Storage + CDN is far cheaper and faster.',
                isCorrect: true,
                consequence: 'Spot on! Keep SQL lean for structured records and offload large binary files to Object Storage behind a CDN.',
              },
              {
                id: 'b',
                label: 'SQL Databases cannot store binary data or file bytes at all.',
                isCorrect: false,
                consequence: 'SQL technically can store binary blobs, it just becomes painfully slow and expensive compared to Object Storage.',
              },
              {
                id: 'c',
                label: 'Load Balancers refuse to forward image requests if they come from a SQL Database.',
                isCorrect: false,
                consequence: 'Load Balancers forward HTTP responses regardless of where the App Server got the bytes; the bottleneck is SQL cost and performance.',
              },
              {
                id: 'd',
                label: 'Object Storage automatically converts images into SQL tables for faster querying.',
                isCorrect: false,
                consequence: 'Object Storage stores raw files by key/URL; it never converts them into SQL tables.',
              },
            ],
          },
        ],
      },
      {
        id: 'm5-l2',
        moduleId: 5,
        title: 'Database Copies (Read Replicas) & Speed vs. Freshness',
        durationMinutes: 9,
        summary:
          'What happens if your single SQL Database breaks? Learn how keeping live copies (Read Replicas) protects your data and speeds up reads.',
        toolsCovered: ['sql-db', 'read-replica'],
        sections: [
          {
            heading: 'Primary Database + Read Replicas',
            body: 'In a busy app, 80%–90% of database work is just reading (viewing profiles, checking orders). Instead of making one Database do everything, we use a Primary Database for all writes (saves/updates) and add Read Replicas—live copies that handle read requests and stand ready if the Primary crashes.',
            bullets: [
              'Asynchronous Copying ("Copy it in a moment"): The Primary saves your write and replies "Done!" right away, then copies it to the Replica a split-second later. Very fast, but if the Primary explodes during that split-second, that tiny recent write is lost.',
              'Synchronous Copying ("Wait until the copy is safe"): The Primary waits until the Replica confirms "Got it!" before replying "Done!" to the user. Zero data loss, even if the Primary crashes—at the cost of a few extra milliseconds per write.',
              'NoSQL Consistency Levels (Eventual, Quorum, Strong): NoSQL clusters let you tune the same trade-off—Eventual is fastest (reads may briefly see old data), Quorum waits for a majority of nodes to agree, and Strong guarantees the freshest read at higher latency.',
            ],
            analogy: {
              title: 'Live Backup Copiers',
              text: 'Imagine a court reporter typing into a main notebook (Primary) while a second notebook (Replica) mirrors every page. Sync copying means the reporter waits for the mirror to finish each sentence before moving on—slower, but nothing is ever lost if the main pen breaks.',
            },
            tradeoffCard: {
              gain: [
                'Read Replicas take read load off your Primary Database and keep reads alive during a crash.',
                'Synchronous replication guarantees zero data loss for committed payments or orders.',
              ],
              sacrifice: [
                'Synchronous copying makes every write slightly slower because it waits for the backup.',
                'Asynchronous copying can show slightly stale data for a fraction of a second ("replication lag").',
              ],
              bestWhen: 'You cannot afford downtime or data loss if your main Database hardware fails.',
              avoidWhen: 'Throwaway test apps where losing the last 5 seconds of data wouldn’t matter.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm5-l2-q1',
            question: 'Your app processes customer payments, and your boss asks why you chose "Synchronous" replication instead of faster "Asynchronous" replication on your SQL Database. What is the exact reason?',
            context: 'You have a Primary SQL DB and Read Replicas.',
            options: [
              {
                id: 'a',
                label: 'Synchronous replication lets Read Replicas accept write queries directly from users.',
                isCorrect: false,
                consequence: 'Read Replicas only handle read queries; all writes still go through the Primary SQL DB.',
              },
              {
                id: 'b',
                label: 'Synchronous replication cuts your monthly database bill in half.',
                isCorrect: false,
                consequence: 'Replication mode does not reduce cost; it trades a few milliseconds of write speed for zero data loss.',
              },
              {
                id: 'c',
                label: 'Asynchronous replication cannot be used with a Redis Cache.',
                isCorrect: false,
                consequence: 'Redis works with either replication mode; the difference is whether recent writes survive a Primary DB crash.',
              },
              {
                id: 'd',
                label: 'Synchronous replication ensures the backup copy confirms every payment before replying "Success," preventing data loss if the Primary crashes.',
                isCorrect: true,
                consequence: 'Yes! With async replication, a sudden Primary crash can lose the last split-second of committed payments.',
              },
            ],
          },
          {
            id: 'm5-l2-q2',
            question: 'You add 3 Read Replicas to your SQL Database, yet your write-heavy checkout page is STILL hitting a database bottleneck. Why didn’t Read Replicas fix write capacity?',
            context: 'During a sale, 70% of database queries are new order writes.',
            options: [
              {
                id: 'a',
                label: 'Because Read Replicas only work when Auto-Scaling is turned off.',
                isCorrect: false,
                consequence: 'Auto-Scaling on App Servers has nothing to do with why Read Replicas don’t scale writes.',
              },
              {
                id: 'b',
                label: 'Because Read Replicas require NoSQL instead of SQL.',
                isCorrect: false,
                consequence: 'Read Replicas are specifically for scaling SQL reads and providing failover.',
              },
              {
                id: 'c',
                label: 'Because every Read Replica still has to apply every single write from the Primary—replicas scale reads, not writes.',
                isCorrect: true,
                consequence: 'Spot on! Only one Primary handles writes in a standard SQL + Replica setup; write bottlenecks need caching, queues, or sharding.',
              },
              {
                id: 'd',
                label: 'Because Read Replicas only store images and static files.',
                isCorrect: false,
                consequence: 'Read Replicas mirror your full SQL tables; they just cannot accept new write traffic.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm5-c1',
      moduleId: 5,
      title: 'Lab 5: Survive a Database Crash',
      brief:
        'Your Lab 4 app handles strict customer orders (`strictAcidRequired`), but its single SQL Database has no replication or Read Replica. Survive Normal, Viral Spike, and DB Primary Crash under $2,600/mo.',
      difficulty: 'intermediate',
      xpReward: 300,
      starterProblem:
        'Your Primary SQL Database has `replicationMode: "none"` and no Read Replica. If it crashes, the entire site goes down and committed orders are at risk!',
      stepByStepGuide: [
        'Run all three required scenarios ("Normal", "Viral Spike", and "DB Crash") to see which failures occur.',
        'Add a Read Replica wired to your App Servers and enable Synchronous ("sync") replication on the Primary SQL DB.',
        'Tune your Rate Limiter cap and App Server instances for the 1,400 RPS Viral Spike while staying under $2,600/mo.',
        'Re-run all three scenarios to verify every SLA check passes.',
      ],
      profile: {
        baseRps: 1400,
        readRatio: 0.88,
        staticRatio: 0.25,
        avgPayloadKb: 20,
        strictAcidRequired: true,
        realTimeRequired: false,
        globalUsers: false,
        budgetMonthly: 2600,
        targetP99Ms: 220,
        targetAvailability: 0.95,
        targetErrorRate: 0.05,
      },
      requiredScenarios: ['normal', 'viral-spike', 'db-primary-crash'],
      starterNodes: [
        node('m5-client', 'client', 'Users', 50, 200),
        node('m5-dns', 'dns', 'DNS', 210, 200, { dnsRouting: 'simple' }),
        node('m5-cdn', 'cdn', 'CDN', 370, 200, { cdnTtlSec: 3600 }),
        node('m5-rl', 'rate-limiter', 'Rate Limiter', 530, 200, {
          rateLimitAlgo: 'token-bucket',
          rateLimitRps: 800,
        }),
        node('m5-lb', 'load-balancer', 'Load Balancer', 690, 200, { lbAlgorithm: 'least-conn' }),
        node('m5-app', 'app-server', 'App Servers', 850, 200, {
          instances: 2,
          tier: 'medium',
          autoScale: true,
        }),
        node('m5-cache', 'redis-cache', 'Redis Cache', 1050, 110, {
          instances: 2,
          cacheStrategy: 'cache-aside',
          stampedeProtection: true,
          cacheTtlSec: 300,
        }),
        node('m5-db', 'sql-db', 'Primary SQL DB', 1050, 290, {
          tier: 'large',
          replicationMode: 'none',
        }),
      ],
      starterEdges: [
        edge('m5-e1', 'm5-client', 'm5-dns', 'http'),
        edge('m5-e2', 'm5-dns', 'm5-cdn', 'http'),
        edge('m5-e3', 'm5-cdn', 'm5-rl', 'http'),
        edge('m5-e4', 'm5-rl', 'm5-lb', 'http'),
        edge('m5-e5', 'm5-lb', 'm5-app', 'http'),
        edge('m5-e6', 'm5-app', 'm5-cache', 'tcp'),
        edge('m5-e7', 'm5-app', 'm5-db', 'tcp'),
      ],
      hints: [
        'Symptom: During "DB Crash", the Primary SQL DB goes offline and 100% of database-backed traffic fails with high data-loss risk.',
        'Concept: A Read Replica keeps reads online during a primary failure, and Synchronous replication prevents committed write loss.',
        'Trade-off: Synchronous replication adds a tiny write delay compared to async, and replacing SQL with eventual NoSQL would violate strict ACID.',
      ],
      recommendedComponents: [
        'client',
        'dns',
        'cdn',
        'rate-limiter',
        'load-balancer',
        'app-server',
        'redis-cache',
        'sql-db',
        'read-replica',
      ],
      tasks: [
        {
          id: 'm5-t1',
          label: 'Add a Read Replica for failover and read scaling',
          check: { type: 'has-component', componentType: 'read-replica' },
        },
        {
          id: 'm5-t2',
          label: 'Wire App Server -> Read Replica',
          check: { type: 'has-edge-between', fromType: 'app-server', toType: 'read-replica' },
        },
        {
          id: 'm5-t3',
          label: 'Set Primary SQL DB replicationMode to "sync"',
          check: {
            type: 'config-check',
            componentType: 'sql-db',
            configKey: 'replicationMode',
            expectedValue: 'sync',
          },
        },
        {
          id: 'm5-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },

  // ============================================================================
  // MODULE 6: WHEN TASKS TAKE TOO LONG (MESSAGE QUEUES & BACKGROUND WORKERS)
  // ============================================================================
  {
    id: 6,
    title: 'When Tasks Take Too Long (Message Queues & Background Workers)',
    subtitle:
      'Stop making users wait for slow tasks like sending emails or receipts—use a Message Queue to handle them in the background.',
    outcomes: [
      'Understand why slow tasks block your App Servers during traffic spikes.',
      'Explain Message Queues and Background Workers using a restaurant ticket rail.',
      'Prevent double-charging with Idempotency and isolate broken jobs with a Dead Letter Queue.',
      'Survive a Flash Sale rush even when a partner service slows down.',
    ],
    lessons: [
      {
        id: 'm6-l1',
        moduleId: 6,
        title: 'The Restaurant Order Ticket Rail (Message Queues)',
        durationMinutes: 9,
        summary:
          'When a user clicks "Buy," your server shouldn’t freeze while waiting for an email service or PDF receipt generator. Drop a ticket in a Message Queue and reply right away!',
        toolsCovered: ['message-queue', 'worker-pool'],
        sections: [
          {
            heading: 'Don’t Make the Customer Stand at the Counter',
            body: 'Suppose a checkout click has to: (1) save the order, (2) send a confirmation email, and (3) notify the shipping company. If sending the email takes 3 seconds, your App Server sits frozen for 3 seconds per customer. During a flash sale, all your App Servers get stuck waiting!',
            bullets: [
              'Synchronous (Do it right now): The customer waits at the counter until every single step finishes.',
              'Asynchronous (Message Queue): The App Server saves the order, drops a "Send Email & Ship" ticket into a Message Queue, and immediately tells the customer "Order Confirmed!"',
              'Event Streams & CDC Outbox: For massive analytics or multiple services reacting to the same event, an Event Stream (split into parallel Partitions) lets teams replay history. A CDC / Transactional Outbox reliably streams database changes without dual-write bugs.',
            ],
            analogy: {
              title: 'The Diner Order Ticket Rail',
              text: 'At a busy diner, the cashier takes your payment, clips your paper order ticket onto the metal rail (the Message Queue), and immediately helps the next person in line. Cooks (Workers) grab tickets from the rail at their own steady pace.',
            },
            tradeoffCard: {
              gain: [
                'Users get an instant "Order Confirmed!" response even during huge sales.',
                'Smooths out sudden spikes—the queue holds extra tickets safely until workers catch up.',
              ],
              sacrifice: [
                'Background tasks finish a few seconds later instead of instantaneously.',
                'Adds a Message Queue and Worker Pool to monitor.',
              ],
              bestWhen: 'Sending emails, generating PDFs, resizing videos, or calling slow external partners.',
              avoidWhen: 'The user needs the exact answer immediately on screen (like checking if their password is right).',
            },
          },
        ],
        quizzes: [
          {
            id: 'm6-l1-q1',
            question: 'During a flash sale, 5,000 users click "Place Order" in 1 second. Why does putting a Message Queue + Worker Pool in front of slow tasks (emails, receipts, shipping) keep your checkout fast?',
            context: 'Previously, your App Servers waited 2 seconds per user for email and shipping steps to finish.',
            options: [
              {
                id: 'a',
                label: 'Because a Message Queue automatically caches SQL order rows in RAM for faster reads.',
                isCorrect: false,
                consequence: 'Caching is Redis’s job; a Message Queue buffers background write tasks so App Servers don’t have to wait.',
              },
              {
                id: 'b',
                label: 'Because a Message Queue drops excess user clicks so the SQL Database stays under 50% CPU.',
                isCorrect: false,
                consequence: 'Dropping requests is what a Rate Limiter does; a Message Queue safely holds every valid job until Workers process it.',
              },
              {
                id: 'c',
                label: 'Because the App Server drops a job ticket into the queue and replies immediately, while Workers drain the burst at a steady, safe pace.',
                isCorrect: true,
                consequence: 'Exactly! Queues absorb sudden write bursts and keep App Servers responsive instead of blocking on slow work.',
              },
              {
                id: 'd',
                label: 'Because Workers bypass the SQL Database and write orders directly to the browser.',
                isCorrect: false,
                consequence: 'Workers still save or update records in your backend storage; they just do it asynchronously behind the scenes.',
              },
            ],
          },
          {
            id: 'm6-l1-q2',
            question: 'Which task is a POOR fit for a Message Queue and should stay synchronous (done immediately while the user waits)?',
            context: 'You are deciding which endpoints in your app should be moved to background workers.',
            options: [
              {
                id: 'a',
                label: 'Sending a welcome email and generating a PDF invoice after signup.',
                isCorrect: false,
                consequence: 'Users are totally fine getting an email a few seconds later—that is a classic background job.',
              },
              {
                id: 'b',
                label: 'Resizing a 4K video uploaded by a creator.',
                isCorrect: false,
                consequence: 'Video encoding takes seconds or minutes, so it definitely belongs in a background Worker Pool.',
              },
              {
                id: 'c',
                label: 'Updating analytics dashboards with yesterday’s page views.',
                isCorrect: false,
                consequence: 'Analytics aggregation is ideal for async queues or event streams.',
              },
              {
                id: 'd',
                label: 'Checking if a user’s login password is correct before letting them into their account.',
                isCorrect: true,
                consequence: 'Right! The user cannot move forward without an immediate "Yes/No" answer, so login verification must stay synchronous.',
              },
            ],
          },
        ],
      },
      {
        id: 'm6-l2',
        moduleId: 6,
        title: 'Surviving Rushes & Broken Orders (Workers, Retries & Dead Letter Queues)',
        durationMinutes: 9,
        summary:
          'What happens if a background worker crashes halfway through an order, or one broken ticket keeps failing forever? Meet Idempotency and the Dead Letter Queue.',
        toolsCovered: ['worker-pool', 'message-queue'],
        sections: [
          {
            heading: 'Two Safety Nets for Background Jobs',
            body: 'Once Workers start pulling tickets from your Message Queue, two real-world hiccups can happen:',
            bullets: [
              '1. Accidental Retries (Idempotency): If a Worker finishes charging a card but crashes before crossing off the ticket, the Queue hands the ticket to another Worker. Turning ON "Idempotent" attaches a unique order ID ("Order #942") so retrying it never charges the customer twice!',
              '2. Broken Tickets (Dead Letter Queue / DLQ): If one corrupted ticket crashes every Worker that touches it, it can jam the whole line. Turning ON a "Dead Letter Queue" moves any ticket that fails 3 times into a separate "broken tickets" bin for engineers to inspect later, keeping the main line moving.',
            ],
            analogy: {
              title: 'The "Hold for Manager" Tray',
              text: 'If a kitchen ticket has an unreadable smudge, a smart cook doesn’t stop cooking for the whole restaurant—they pin it to the "Manager Review" tray (Dead Letter Queue) and keep making everyone else’s food.',
            },
            tradeoffCard: {
              gain: [
                'Idempotency prevents embarrassing and costly double-charges.',
                'Dead Letter Queues stop one bad message from jamming thousands of good orders.',
              ],
              sacrifice: [
                'Someone (or an alert) needs to check the Dead Letter Queue when broken jobs land there.',
              ],
              bestWhen: 'Every production Message Queue handling payments, orders, or notifications.',
              avoidWhen: 'Never skip DLQ or idempotency on money or order queues!',
            },
          },
        ],
        quizzes: [
          {
            id: 'm6-l2-q1',
            question: 'A Worker charges a customer’s card, then crashes 10 milliseconds before telling the Message Queue it finished. The Queue hands the ticket to a second Worker. What prevents double-charging?',
            context: 'Retries are enabled so no legitimate order gets lost.',
            options: [
              {
                id: 'a',
                label: 'Turning off Auto-Scaling on the Worker Pool so only 1 Worker runs at a time.',
                isCorrect: false,
                consequence: 'Even 1 Worker will retry the same message after restarting—and turning off Auto-Scaling creates a huge backlog.',
              },
              {
                id: 'b',
                label: 'Making consumers Idempotent using a unique order key so processing the same ticket twice only charges once.',
                isCorrect: true,
                consequence: 'Spot on! Idempotency makes retries safe by recognizing and ignoring duplicate deliveries.',
              },
              {
                id: 'c',
                label: 'Switching the SQL Database to Asynchronous replication so writes happen faster.',
                isCorrect: false,
                consequence: 'Database replication mode does not stop a Worker from running a payment job twice.',
              },
              {
                id: 'd',
                label: 'Putting a CDN in front of the Message Queue to cache payment requests.',
                isCorrect: false,
                consequence: 'CDNs cache public static files at the edge; they never sit in front of internal Message Queues.',
              },
            ],
          },
          {
            id: 'm6-l2-q2',
            question: 'One malformed order message keeps crashing every Worker that picks it up, causing the queue backlog to grow while healthy orders wait behind it. What solves this?',
            context: 'Your Worker Pool is healthy, but one "poison pill" message is stuck at the front of the line.',
            options: [
              {
                id: 'a',
                label: 'Enable a Dead Letter Queue (DLQ) so messages that fail repeatedly are moved to a separate bin while healthy orders keep flowing.',
                isCorrect: true,
                consequence: 'Yes! A DLQ isolates broken messages for debugging without blocking thousands of valid customers.',
              },
              {
                id: 'b',
                label: 'Disable retries completely so any temporary network blip permanently deletes the customer’s order.',
                isCorrect: false,
                consequence: 'Disabling retries causes data loss on harmless temporary hiccups; you want limited retries plus a DLQ.',
              },
              {
                id: 'c',
                label: 'Replace the Message Queue with a Load Balancer so broken messages are sent straight to Redis.',
                isCorrect: false,
                consequence: 'A Load Balancer cannot buffer background jobs, and Redis is not a retry/isolation mechanism for failed jobs.',
              },
              {
                id: 'd',
                label: 'Increase the App Server tier to "large" so the queue drains faster.',
                isCorrect: false,
                consequence: 'Bigger App Servers don’t drain the queue—Workers do, and a poison message will still crash bigger Workers.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm6-c1',
      moduleId: 6,
      title: 'Lab 6: Survive a Flash Sale Checkout Rush',
      brief:
        'A flash sale unleashes a heavy write storm (65% writes, strict ACID orders) straight onto your Lab 5 SQL Database. Under an 8x Viral Spike, synchronous writes overwhelm the DB! Smooth the burst under $3,400/mo.',
      difficulty: 'intermediate',
      xpReward: 325,
      starterProblem:
        'Your Lab 5 architecture has a heavy write ratio (readRatio: 0.35, strictAcidRequired: true) hitting the SQL Database directly. Under a Viral Spike, write traffic far exceeds what the DB can absorb synchronously!',
      stepByStepGuide: [
        'Run both "Normal" and "Viral Spike" scenarios to see where the write-heavy workload breaks.',
        'Add a Message Queue (with Dead Letter Queue & Idempotency enabled) and a Worker Pool.',
        'Wire App Server -> Message Queue -> Worker Pool -> SQL Database to buffer write bursts safely under $3,400/mo.',
        'Re-run both required scenarios to verify all SLA checks pass.',
      ],
      profile: {
        baseRps: 1200,
        readRatio: 0.35,
        staticRatio: 0.1,
        avgPayloadKb: 14,
        strictAcidRequired: true,
        realTimeRequired: false,
        globalUsers: false,
        budgetMonthly: 3400,
        targetP99Ms: 180,
        targetAvailability: 0.99,
        targetErrorRate: 0.02,
      },
      requiredScenarios: ['normal', 'viral-spike'],
      starterNodes: [
        node('m6-client', 'client', 'Shoppers', 50, 200),
        node('m6-dns', 'dns', 'DNS', 190, 200, { dnsRouting: 'simple' }),
        node('m6-cdn', 'cdn', 'CDN', 330, 200, { cdnTtlSec: 3600 }),
        node('m6-rl', 'rate-limiter', 'Rate Limiter', 470, 200, {
          rateLimitAlgo: 'token-bucket',
          rateLimitRps: 15000,
        }),
        node('m6-lb', 'load-balancer', 'Load Balancer', 620, 200, { lbAlgorithm: 'least-conn' }),
        node('m6-app', 'app-server', 'App Servers', 780, 200, {
          instances: 4,
          tier: 'medium',
          autoScale: true,
        }),
        node('m6-cache', 'redis-cache', 'Redis Cache', 990, 90, {
          instances: 2,
          cacheStrategy: 'cache-aside',
          stampedeProtection: true,
          cacheTtlSec: 300,
        }),
        node('m6-db', 'sql-db', 'SQL Database', 990, 220, {
          tier: 'large',
          replicationMode: 'sync',
        }),
        node('m6-rep', 'read-replica', 'Read Replicas', 990, 340, {
          instances: 2,
          replicationMode: 'sync',
        }),
      ],
      starterEdges: [
        edge('m6-e1', 'm6-client', 'm6-dns', 'http'),
        edge('m6-e2', 'm6-dns', 'm6-cdn', 'http'),
        edge('m6-e3', 'm6-cdn', 'm6-rl', 'http'),
        edge('m6-e4', 'm6-rl', 'm6-lb', 'http'),
        edge('m6-e5', 'm6-lb', 'm6-app', 'http'),
        edge('m6-e6', 'm6-app', 'm6-cache', 'tcp'),
        edge('m6-e7', 'm6-app', 'm6-db', 'tcp'),
        edge('m6-e8', 'm6-app', 'm6-rep', 'tcp'),
      ],
      hints: [
        'Symptom: During "Viral Spike", over 5,600 write RPS slam the SQL Database directly, saturating it.',
        'Concept: Decoupling heavy write bursts with a Message Queue + auto-scaling Worker Pool smooths database writes without dropping orders.',
        'Trade-off: Async buffering adds slight background delay and requires Idempotency + Dead Letter Queue safety.',
      ],
      recommendedComponents: [
        'client',
        'dns',
        'cdn',
        'rate-limiter',
        'api-gateway',
        'load-balancer',
        'app-server',
        'redis-cache',
        'sql-db',
        'read-replica',
        'message-queue',
        'worker-pool',
      ],
      tasks: [
        {
          id: 'm6-t1',
          label: 'Add a Message Queue to buffer write bursts',
          check: { type: 'has-component', componentType: 'message-queue' },
        },
        {
          id: 'm6-t2',
          label: 'Wire Message Queue -> Worker Pool',
          check: { type: 'has-edge-between', fromType: 'message-queue', toType: 'worker-pool' },
        },
        {
          id: 'm6-t3',
          label: 'Enable Dead Letter Queue (DLQ) on Message Queue',
          check: {
            type: 'config-check',
            componentType: 'message-queue',
            configKey: 'dlqEnabled',
            expectedValue: true,
          },
        },
        {
          id: 'm6-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },

  // ============================================================================
  // MODULE 7: SPLITTING GIANT DATA & STOPPING CHAIN REACTIONS
  // ============================================================================
  {
    id: 7,
    title: 'Splitting Giant Data & Stopping Chain Reactions',
    subtitle:
      'Learn how to split a database that grew too huge (Sharding) and stop one frozen partner service from crashing your entire app.',
    outcomes: [
      'Understand Sharding as splitting a giant encyclopedia into multiple volumes.',
      'Spot "Hot-Spots" (why one shard gets overwhelmed) and fix them with Consistent Hashing + Caching.',
      'Use a Circuit Breaker to stop one slow partner service from causing a chain-reaction meltdown.',
      'Understand why Observability dashboards help you catch problems early.',
    ],
    lessons: [
      {
        id: 'm7-l1',
        moduleId: 7,
        title: 'Splitting an Encyclopedia (Sharding & Hot-Spots)',
        durationMinutes: 9,
        summary:
          'When millions of users write data every day, even the biggest single Database runs out of room. Sharding splits the data across multiple Databases.',
        toolsCovered: ['sharded-db', 'redis-cache'],
        sections: [
          {
            heading: 'What Is Sharding?',
            body: 'A single Database computer can only hold and write so much data. Sharding splits your data into smaller chunks ("shards") stored on separate Database machines—for example, 4 shards each holding 25% of your users.',
            bullets: [
              'Consistent Hashing (Smart Splitting): Uses a math formula on the user ID to spread users evenly across all shards and makes resizing easier than Modulo Hash.',
              'Hot-Spots (The Celebrity Problem): If you split by "Range" or "Timestamp" (today’s date), one shard can get 85% of all traffic while the other shards sit idle! Putting a Redis Cache in front of popular items and using Consistent Hashing prevents hot-spots.',
            ],
            analogy: {
              title: 'A 4-Volume Encyclopedia',
              text: 'If one book grows to 10,000 pages, nobody can carry it. So you split it into 4 volumes: A–F, G–M, N–S, T–Z. Now 4 people can look things up at the same time! Just be careful not to put every popular celebrity into Volume T–Z.',
            },
            tradeoffCard: {
              gain: [
                'Lets your Database handle massive write traffic and huge amounts of stored data.',
                'Consistent Hashing keeps traffic balanced across shards.',
              ],
              sacrifice: [
                'Searching across ALL shards at once (like "top 10 users everywhere") is slower and trickier.',
                'More expensive and complex than a single SQL Database—only shard when one DB truly isn’t enough.',
              ],
              bestWhen: 'One Database can no longer keep up with your write speed or storage size.',
              avoidWhen: 'Your app is still small enough to run happily on one SQL Database + Read Replica.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm7-l1-q1',
            question: 'You split your database into 4 shards using "Timestamp" (today’s date) as the shard key. Why does Shard #4 hit 100% CPU while Shards #1–#3 sit nearly idle?',
            context: 'Every new post and order gets saved with the current date/time.',
            options: [
              {
                id: 'a',
                label: 'Because all brand-new writes share today’s timestamp, funneling 100% of new traffic onto one "hot shard."',
                isCorrect: true,
                consequence: 'Correct! Timestamp and range keys create hot-spots; Consistent Hashing on user/order IDs spreads writes evenly.',
              },
              {
                id: 'b',
                label: 'Because Sharded Databases only allow 1 shard to stay powered on at a time.',
                isCorrect: false,
                consequence: 'All 4 shards are active simultaneously—the imbalance comes from the shard key routing all new writes to one shard.',
              },
              {
                id: 'c',
                label: 'Because the Load Balancer is using Round Robin instead of Least Connections.',
                isCorrect: false,
                consequence: 'The Load Balancer sits in front of App Servers, not database shards; shard routing is controlled by the Shard Key.',
              },
              {
                id: 'd',
                label: 'Because SQL Read Replicas automatically delete data from Shards 1, 2, and 3.',
                isCorrect: false,
                consequence: 'Read Replicas do not delete shard data; the bottleneck is uneven write distribution.',
              },
            ],
          },
          {
            id: 'm7-l1-q2',
            question: 'You switched your Sharded DB to Consistent Hashing, yet one shard STILL gets slammed whenever a famous celebrity posts. What should you add in front of the Sharded DB?',
            context: 'Millions of fans are reading the same celebrity’s profile every minute.',
            options: [
              {
                id: 'a',
                label: 'Switch the shard key back to Timestamp so all celebrity reads move to a new shard each day.',
                isCorrect: false,
                consequence: 'Moving a celebrity to a different shard each day just melts a different shard every day.',
              },
              {
                id: 'b',
                label: 'Add a Message Queue in front of the celebrity’s read queries so fans wait in line.',
                isCorrect: false,
                consequence: 'Users loading a profile expect an immediate page load, not a background job queue.',
              },
              {
                id: 'c',
                label: 'Put a Redis Cache with Stampede Protection in front of the Sharded DB to absorb repeated reads for hot celebrity keys.',
                isCorrect: true,
                consequence: 'Spot on! Consistent Hashing balances normal keys, while Redis Cache absorbs extreme read skew on viral celebrity keys.',
              },
              {
                id: 'd',
                label: 'Change Synchronous replication to Asynchronous replication on the Load Balancer.',
                isCorrect: false,
                consequence: 'Load Balancers do not have database replication modes, and replication doesn’t stop repeated reads for one hot key.',
              },
            ],
          },
        ],
      },
      {
        id: 'm7-l2',
        moduleId: 7,
        title: 'Stopping One Slow Partner From Crashing Everything (Circuit Breakers & Dashboards)',
        durationMinutes: 9,
        summary:
          'What happens if a partner service (like Maps or Fraud Check) freezes? A Circuit Breaker flips open so your whole app doesn’t freeze with it.',
        toolsCovered: ['circuit-breaker', 'observability'],
        sections: [
          {
            heading: 'The Circuit Breaker Pattern',
            body: 'Suppose your App Server calls a partner Microservice on every request. One day, that partner freezes and takes 10 seconds to reply. If your App Servers keep waiting 10 seconds for every user, all your servers run out of workers and your whole website crashes! A Circuit Breaker watches for failures (using an Error Threshold %) and flips "open" immediately—skipping the broken partner and returning a fallback (Cached Fallback, Degraded Response, or Fail Fast) until the partner recovers.',
            analogy: {
              title: 'Your House’s Electrical Breaker Box',
              text: 'If a broken toaster shorts out, the breaker switch flips off in a split second. You lose power to that one kitchen outlet, NOT the whole house—and your house doesn’t catch fire!',
            },
            callout: {
              type: 'tip',
              title: 'Observability = Your Car Dashboard',
              text: 'Adding Observability (dashboards, logs, and alerts) is like having a speedometer and check-engine light in your car. It shows you which box is slowing down before your users even notice.',
            },
            tradeoffCard: {
              gain: [
                'Stops a single frozen partner from causing a chain-reaction crash across your whole app.',
                'Observability dashboards show you bottlenecks in seconds instead of guessing.',
              ],
              sacrifice: [
                'While the Circuit Breaker is open, users might see a slightly simpler "fallback" screen instead of live partner data.',
                'Observability adds a small monthly monitoring cost.',
              ],
              bestWhen: 'Your app talks to external APIs or internal microservices that could occasionally hang.',
              avoidWhen: 'Never skip circuit breakers when calling outside services you don’t control!',
            },
          },
        ],
        quizzes: [
          {
            id: 'm7-l2-q1',
            question: 'A third-party Shipping Microservice freezes and takes 4.5 seconds to time out on every call. Soon, your entire website—even the homepage—stops responding. How does a Circuit Breaker stop this chain reaction?',
            context: 'Your App Servers call the Shipping Microservice synchronously.',
            options: [
              {
                id: 'a',
                label: 'It automatically restarts the third-party company’s servers whenever they slow down.',
                isCorrect: false,
                consequence: 'You cannot restart an external partner’s servers; a Circuit Breaker protects YOUR servers by stopping calls to the broken dependency.',
              },
              {
                id: 'b',
                label: 'It doubles the number of App Servers every second so they can wait out the 4.5-second hangs.',
                isCorrect: false,
                consequence: 'Adding more servers that all hang for 4.5 seconds wastes huge money and still leaves users staring at frozen screens.',
              },
              {
                id: 'c',
                label: 'It routes Shipping requests through DNS Failover straight to the SQL Database.',
                isCorrect: false,
                consequence: 'DNS Failover switches cloud regions, not individual microservice calls inside your backend.',
              },
              {
                id: 'd',
                label: 'It detects the high failure/timeout rate, trips open, and immediately returns a safe cached or degraded fallback so App Servers stay free.',
                isCorrect: true,
                consequence: 'Exactly! Failing fast with a fallback isolates the broken partner and keeps the rest of your app healthy.',
              },
            ],
          },
          {
            id: 'm7-l2-q2',
            question: 'During a production slowdown, one team guesses the Database is slow while another blames the Load Balancer. Which component gives you P99 timings and traces across every hop so you know for sure?',
            context: 'You have 8+ microservices, caches, and databases running.',
            options: [
              {
                id: 'a',
                label: 'A Rate Limiter, because it logs every blocked bot IP address.',
                isCorrect: false,
                consequence: 'A Rate Limiter only sheds excess traffic at the front door; it does not trace latency across internal services.',
              },
              {
                id: 'b',
                label: 'An Observability Stack (metrics, logs, and distributed tracing), which pinpoints the exact slow hop.',
                isCorrect: true,
                consequence: 'Yes! Observability turns guesswork into clear data, slashing the time it takes to find and fix outages.',
              },
              {
                id: 'c',
                label: 'A Dead Letter Queue, because it catches slow HTTP requests.',
                isCorrect: false,
                consequence: 'A DLQ holds failed background queue jobs, not live request traces across your whole architecture.',
              },
              {
                id: 'd',
                label: 'An API Gateway, because it eliminates all internal network latency.',
                isCorrect: false,
                consequence: 'An API Gateway routes and authenticates front-door traffic; it does not provide full-stack tracing on its own.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm7-c1',
      moduleId: 7,
      title: 'Lab 7: Isolate a Frozen Partner Service',
      brief:
        'Your Lab 6 stack now faces 2,400 RPS, Hot Shard skew, and a Downstream Hang—with no Sharded DB, Circuit Breaker, or Observability yet! Scale data and isolate hanging services under $5,500/mo.',
      difficulty: 'advanced',
      xpReward: 350,
      starterProblem:
        'Your single SQL Database cannot scale out across shards, and without a Circuit Breaker, a hanging partner service freezes all App Server threads!',
      stepByStepGuide: [
        'Run "Normal", "Hot Shard", and "Downstream Hang" scenarios to observe the failures.',
        'Upgrade your SQL Database to a Sharded SQL DB using "consistent-hash" sharding.',
        'Add a Circuit Breaker (with "cached-fallback") in front of a Partner Microservice, plus Observability, under $5,500/mo.',
        'Re-run all three required scenarios to verify every SLA check passes.',
      ],
      profile: {
        baseRps: 2400,
        readRatio: 0.75,
        staticRatio: 0.15,
        avgPayloadKb: 12,
        strictAcidRequired: true,
        realTimeRequired: false,
        globalUsers: false,
        budgetMonthly: 5500,
        targetP99Ms: 180,
        targetAvailability: 0.98,
        targetErrorRate: 0.02,
      },
      requiredScenarios: ['normal', 'hot-shard', 'downstream-hang'],
      starterNodes: [
        node('m7-client', 'client', 'Users', 40, 200),
        node('m7-dns', 'dns', 'DNS', 180, 200, { dnsRouting: 'simple' }),
        node('m7-cdn', 'cdn', 'CDN', 320, 200, { cdnTtlSec: 3600 }),
        node('m7-rl', 'rate-limiter', 'Rate Limiter', 460, 200, {
          rateLimitAlgo: 'token-bucket',
          rateLimitRps: 15000,
        }),
        node('m7-lb', 'load-balancer', 'Load Balancer', 600, 200, { lbAlgorithm: 'least-conn' }),
        node('m7-app', 'app-server', 'App Servers', 760, 200, {
          instances: 6,
          tier: 'medium',
          autoScale: true,
        }),
        node('m7-cache', 'redis-cache', 'Redis Cache', 980, 80, {
          instances: 2,
          cacheStrategy: 'cache-aside',
          stampedeProtection: true,
          cacheTtlSec: 300,
        }),
        node('m7-q', 'message-queue', 'Message Queue', 760, 350, {
          dlqEnabled: true,
          idempotent: true,
        }),
        node('m7-w', 'worker-pool', 'Worker Pool', 980, 350, {
          instances: 3,
          autoScale: true,
          idempotent: true,
        }),
        node('m7-db', 'sql-db', 'SQL Database', 980, 210, {
          tier: 'large',
          replicationMode: 'sync',
        }),
        node('m7-rep', 'read-replica', 'Read Replicas', 1180, 210, {
          instances: 2,
          replicationMode: 'sync',
        }),
      ],
      starterEdges: [
        edge('m7-e1', 'm7-client', 'm7-dns', 'http'),
        edge('m7-e2', 'm7-dns', 'm7-cdn', 'http'),
        edge('m7-e3', 'm7-cdn', 'm7-rl', 'http'),
        edge('m7-e4', 'm7-rl', 'm7-lb', 'http'),
        edge('m7-e5', 'm7-lb', 'm7-app', 'http'),
        edge('m7-e6', 'm7-app', 'm7-cache', 'tcp'),
        edge('m7-e7', 'm7-app', 'm7-db', 'tcp'),
        edge('m7-e8', 'm7-app', 'm7-rep', 'tcp'),
        edge('m7-e9', 'm7-app', 'm7-q', 'async'),
        edge('m7-e10', 'm7-q', 'm7-w', 'async'),
        edge('m7-e11', 'm7-w', 'm7-db', 'tcp'),
      ],
      hints: [
        'Symptom: "Downstream Hang" spikes P99 latency across all App Servers because there is no Circuit Breaker.',
        'Concept: Consistent Hashing on a Sharded DB prevents hot-shard overload, while a Circuit Breaker isolates hanging dependencies.',
        'Trade-off: Using "cached-fallback" on the Circuit Breaker keeps users fast with slightly older partner data rather than returning 503 errors.',
      ],
      recommendedComponents: [
        'client',
        'dns',
        'cdn',
        'rate-limiter',
        'api-gateway',
        'load-balancer',
        'app-server',
        'circuit-breaker',
        'microservice',
        'redis-cache',
        'sql-db',
        'read-replica',
        'message-queue',
        'worker-pool',
        'sharded-db',
        'observability',
      ],
      tasks: [
        {
          id: 'm7-t1',
          label: 'Add a Circuit Breaker to isolate hanging services',
          check: { type: 'has-component', componentType: 'circuit-breaker' },
        },
        {
          id: 'm7-t2',
          label: 'Wire Circuit Breaker -> Microservice',
          check: { type: 'has-edge-between', fromType: 'circuit-breaker', toType: 'microservice' },
        },
        {
          id: 'm7-t3',
          label: 'Configure Sharded DB with "consistent-hash" shard key',
          check: {
            type: 'config-check',
            componentType: 'sharded-db',
            configKey: 'shardKey',
            expectedValue: 'consistent-hash',
          },
        },
        {
          id: 'm7-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },

  // ============================================================================
  // MODULE 8: GOING WORLDWIDE & THINKING LIKE A SYSTEM ARCHITECT
  // ============================================================================
  {
    id: 8,
    title: 'Going Worldwide & Thinking Like a System Architect',
    subtitle:
      'Keep your app online even if an entire city’s data center goes dark, and learn a simple 4-question checklist to design any system.',
    outcomes: [
      'Understand Multi-Region setups and Latency DNS for global users.',
      'Explain the CAP rule in plain English: what happens when two data centers lose connection.',
      'Use a simple 4-question checklist and napkin math to design any new app from scratch.',
      'Survive a full Region Outage and Network Partition at global scale.',
    ],
    lessons: [
      {
        id: 'm8-l1',
        moduleId: 8,
        title: 'Surviving a Region Blackout (Multi-Region & CAP Explained Simply)',
        durationMinutes: 10,
        summary:
          'If all your servers live in one city and a storm knocks out power there, your global app goes dark. Learn how Multi-Region keeps you online—and the trade-off involved.',
        toolsCovered: ['multi-region', 'dns', 'cdn'],
        sections: [
          {
            heading: 'Don’t Put All Your Eggs in One City',
            body: 'Running your app in just one cloud region (like Virginia) is risky if you have users around the world: people in Tokyo wait longer, and a regional blackout takes everyone offline. A Multi-Region setup runs full copies of your app in two or more faraway regions (like US + Europe), paired with DNS Routing (Latency-Based for speed or Active Failover for health checks, unlike Simple single-IP DNS).',
            bullets: [
              'Active-Passive: Region A handles all users; Region B stays on standby and takes over if Region A goes dark.',
              'Active-Active: Both Region A and Region B serve users at the same time—fastest for global visitors and instant failover if one region fails.',
            ],
            analogy: {
              title: 'Two Bakery Locations on Opposite Sides of Town',
              text: 'If you only have one bakery and its street floods, nobody gets bread. With two bakeries (Multi-Region) and smart directions (Latency DNS), customers always go to the closest open bakery.',
            },
          },
          {
            heading: 'CAP Theorem in Plain English',
            body: 'When your two regions (say New York and London) are connected by an undersea cable, they stay in sync. What happens if a ship’s anchor cuts that cable (a Network Partition)? You have to make a choice:',
            bullets: [
              'Choose Consistency (Wait to agree): Refuse updates until the cable is fixed so New York and London never disagree. Safe for bank balances, but users see an error during the cut.',
              'Choose Availability (Stay open): Let both New York and London keep serving users and merge their notes once the cable is repaired. Great for social feeds and shopping catalogs.',
            ],
            tradeoffCard: {
              gain: [
                'Users worldwide get fast local response times.',
                'Even if an entire cloud region goes dark, your app stays online.',
              ],
              sacrifice: [
                'Costs much more to run full stacks in multiple regions.',
                'Keeping data in sync across oceans is hard when a network link breaks.',
              ],
              bestWhen: 'You have global users or a strict "never go down" promise (99.99% availability).',
              avoidWhen: 'Early-stage or local apps where a single region is plenty and keeps costs low.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm8-l1-q1',
            question: 'Your app serves users in North America, Europe, and Asia, but all servers sit in one US region. What happens when you add Multi-Region Active-Active + Latency DNS?',
            context: 'You want fast global load times and survival if an entire cloud region goes offline.',
            options: [
              {
                id: 'a',
                label: 'Latency DNS sends all users to the US first, and only uses Europe for static image files.',
                isCorrect: false,
                consequence: 'Serving static files near users is a CDN’s job; Latency DNS + Multi-Region routes full dynamic requests to the nearest healthy region.',
              },
              {
                id: 'b',
                label: 'Active-Active cuts your cloud bill in half because regions share the same single Database.',
                isCorrect: false,
                consequence: 'Active-Active increases infrastructure cost because you run full compute and data stacks in multiple regions.',
              },
              {
                id: 'c',
                label: 'Each user is routed to the closest healthy region for low latency, and if one region goes dark, the other absorbs traffic seamlessly.',
                isCorrect: true,
                consequence: 'Correct! Active-Active Multi-Region paired with Latency DNS gives both global speed and regional blackout survival.',
              },
              {
                id: 'd',
                label: 'It guarantees zero conflicts between regions even if the network cable between them is cut.',
                isCorrect: false,
                consequence: 'Under a network partition, you still face the CAP trade-off between Consistency and Availability.',
              },
            ],
          },
          {
            id: 'm8-l1-q2',
            question: 'An undersea cable breaks, isolating your US and Europe data centers from each other (Network Partition). Your app is a social feed where staying online matters more than instant global agreement. Which CAP choice fits?',
            context: 'You are configuring your database behavior during a split.',
            options: [
              {
                id: 'a',
                label: 'Availability (AP): keep both regions serving reads and writes, accepting brief stale data until the link heals.',
                isCorrect: true,
                consequence: 'Spot on! Social feeds and catalogs prefer staying available (AP) rather than locking out users during a network cut.',
              },
              {
                id: 'b',
                label: 'Consistency (CP): reject writes in the isolated region so users see error screens until the cable is repaired.',
                isCorrect: false,
                consequence: 'CP is right for bank balances, but for a social feed it causes unnecessary downtime during a partition.',
              },
              {
                id: 'c',
                label: 'Disable DNS completely so neither region receives traffic until the link heals.',
                isCorrect: false,
                consequence: 'Turning off DNS takes 100% of your global users offline!',
              },
              {
                id: 'd',
                label: 'Replace your databases with a Rate Limiter so writes are paused in a waiting room.',
                isCorrect: false,
                consequence: 'A Rate Limiter sheds excess traffic; it cannot store or reconcile partitioned database writes.',
              },
            ],
          },
        ],
      },
      {
        id: 'm8-l2',
        moduleId: 8,
        title: 'How to Design Any System Step by Step (4-Question Checklist & Napkin Math)',
        durationMinutes: 9,
        summary:
          'You now know all the core building blocks! Here is a simple 4-question checklist and easy napkin math you can use to design any app from scratch.',
        toolsCovered: ['client', 'dns', 'load-balancer', 'redis-cache', 'sharded-db', 'multi-region'],
        sections: [
          {
            heading: 'Your Simple 4-Question Checklist',
            body: 'Whenever someone asks "How would you build an app like Uber, Instagram, or an online store?", don’t panic or draw 20 boxes at once. Just walk through these 4 questions:',
            bullets: [
              '1. What are the 2–3 main things users do? (Example: upload photos, scroll feed, like posts.)',
              '2. How fast and accurate must it be? (Is this a bank ledger that needs strict SQL, or a social feed where a 1-second delay is fine?)',
              '3. Roughly how busy is it? (Easy napkin math: Daily clicks ÷ 100,000 = clicks per second. Example: 10 million clicks a day ÷ 100,000 = ~100 clicks per second on average!)',
              '4. What could break first, and how do we protect it? (Add Load Balancers for spikes, Redis Cache for hot reads, Rate Limiters for bots, Queues for slow jobs, Circuit Breakers for partner hangs, WebSocket Gateways for live two-way chat, and Multi-Region for blackouts.)',
            ],
            analogy: {
              title: 'Building a House vs. A Skyscraper',
              text: 'You wouldn’t pour a 50-story skyscraper foundation for a backyard treehouse. Start with the 4 basic pieces (Client, DNS, Server, Database), and only add Caches, Queues, Shards, and Multi-Region as real problems show up.',
            },
            tradeoffCard: {
              gain: [
                'A calm, repeatable way to design any app without forgetting anything important.',
                'Saves money by only adding complex tools when you actually need them.',
              ],
              sacrifice: [
                'Requires you to explicitly explain what you are trading off (speed vs. cost vs. simplicity).',
              ],
              bestWhen: 'Starting a new project, planning an upgrade, or answering a system design interview question.',
              avoidWhen: 'Never skip Step 1 & 2—building without knowing your goals leads to over-engineered messes.',
            },
          },
        ],
        quizzes: [
          {
            id: 'm8-l2-q1',
            question: 'Using napkin math (Daily clicks ÷ 100,000), your new app expects 15,000,000 clicks per day, with occasional 5x evening peaks. What peak RPS should you size for?',
            context: 'You are estimating capacity before picking your baseline server count.',
            options: [
              {
                id: 'a',
                label: 'About 15 RPS average and 75 RPS peak.',
                isCorrect: false,
                consequence: 'Check the zeros: 15,000,000 ÷ 100,000 = 150 RPS average, not 15.',
              },
              {
                id: 'b',
                label: 'About 150 RPS average and 750 RPS peak.',
                isCorrect: true,
                consequence: 'Nice! 15,000,000 ÷ 100,000 = 150 average RPS, and 150 × 5 = 750 peak RPS.',
              },
              {
                id: 'c',
                label: 'About 1,500 RPS average and 7,500 RPS peak.',
                isCorrect: false,
                consequence: 'That is 10x too high—which would cause you to over-engineer and blow your cloud budget on day one.',
              },
              {
                id: 'd',
                label: 'About 150,000 RPS average and 750,000 RPS peak.',
                isCorrect: false,
                consequence: 'Remember a day has ~86,400 seconds (rounded to 100,000), so divide by 100,000 rather than 100.',
              },
            ],
          },
          {
            id: 'm8-l2-q2',
            question: 'A startup founder wants to launch a brand-new local blog with 500 visitors a day by immediately building Sharded DBs, Event Streams, and Active-Active Multi-Region. What does the 4-question checklist advise?',
            context: 'The founder has 2 engineers and a small monthly budget.',
            options: [
              {
                id: 'a',
                label: 'Build all 20 components on day one so you never have to touch the architecture later.',
                isCorrect: false,
                consequence: 'Over-engineering wastes budget and slows a 2-person team to a crawl with unnecessary complexity.',
              },
              {
                id: 'b',
                label: 'Skip the Database entirely and store blog posts in the App Server’s memory to stay simple.',
                isCorrect: false,
                consequence: 'Skipping a Database loses all blog posts on every server restart.',
              },
              {
                id: 'c',
                label: 'Start with a Circuit Breaker and Rate Limiter only, and add an App Server later.',
                isCorrect: false,
                consequence: 'Without an App Server and Database, there is no blog to serve!',
              },
              {
                id: 'd',
                label: 'Start simple (Client, DNS, App Server, SQL DB), and add Caches, Queues, Sharding, and Multi-Region only as real traffic demands them.',
                isCorrect: true,
                consequence: 'Exactly! Great architects solve today’s real bottlenecks cleanly while keeping the door open to scale later.',
              },
            ],
          },
        ],
      },
    ],
    challenge: {
      id: 'm8-c1',
      moduleId: 8,
      title: 'Lab 8: Stay Online During a Regional Blackout',
      brief:
        'Your Lab 7 app now serves global users (and does not require strict banking ACID), but everything still lives in one region with a single-region CP SQL setup. Survive Normal, Region Outage, and Network Partition under $8,500/mo.',
      difficulty: 'principal',
      xpReward: 500,
      starterProblem:
        'Your single-region stack fails completely during a Region Outage, and its strict sync SQL setup rejects writes during a Network Partition!',
      stepByStepGuide: [
        'Run "Normal", "Region Outage", and "Network Partition" scenarios to diagnose both availability failures.',
        'Add Multi-Region Active-Active and switch DNS routing to "latency" for global users.',
        'Switch your primary datastore to a Quorum NoSQL DB so writes remain available (AP) during a Network Partition under $8,500/mo.',
        'Re-run all three required scenarios to graduate!',
      ],
      profile: {
        baseRps: 3000,
        readRatio: 0.85,
        staticRatio: 0.3,
        avgPayloadKb: 18,
        strictAcidRequired: false,
        realTimeRequired: false,
        globalUsers: true,
        budgetMonthly: 8500,
        targetP99Ms: 140,
        targetAvailability: 0.99,
        targetErrorRate: 0.02,
      },
      requiredScenarios: ['normal', 'region-outage', 'network-partition'],
      starterNodes: [
        node('m8-client', 'client', 'Global Users', 40, 220),
        node('m8-dns', 'dns', 'DNS', 170, 220, { dnsRouting: 'simple' }),
        node('m8-cdn', 'cdn', 'CDN', 300, 220, { cdnTtlSec: 3600 }),
        node('m8-rl', 'rate-limiter', 'Rate Limiter', 440, 220, {
          rateLimitAlgo: 'token-bucket',
          rateLimitRps: 15000,
        }),
        node('m8-lb', 'load-balancer', 'Load Balancer', 580, 220, { lbAlgorithm: 'least-conn' }),
        node('m8-app', 'app-server', 'App Servers', 740, 220, {
          instances: 6,
          tier: 'medium',
          autoScale: true,
        }),
        node('m8-cb', 'circuit-breaker', 'Circuit Breaker', 940, 70, {
          circuitBreakerThreshold: 50,
          fallbackMode: 'cached-fallback',
        }),
        node('m8-ms', 'microservice', 'Partner Service', 1140, 70, {
          instances: 2,
          autoScale: true,
        }),
        node('m8-cache', 'redis-cache', 'Redis Cache', 940, 170, {
          instances: 2,
          cacheStrategy: 'cache-aside',
          stampedeProtection: true,
          cacheTtlSec: 300,
        }),
        node('m8-db', 'sharded-db', 'Sharded SQL DB', 940, 280, {
          shardCount: 4,
          shardKey: 'consistent-hash',
          replicationMode: 'sync',
        }),
        node('m8-q', 'message-queue', 'Message Queue', 740, 380, {
          dlqEnabled: true,
          idempotent: true,
        }),
        node('m8-w', 'worker-pool', 'Worker Pool', 940, 380, {
          instances: 3,
          autoScale: true,
          idempotent: true,
        }),
        node('m8-obs', 'observability', 'Observability', 580, 380),
      ],
      starterEdges: [
        edge('m8-e1', 'm8-client', 'm8-dns', 'http'),
        edge('m8-e2', 'm8-dns', 'm8-cdn', 'http'),
        edge('m8-e3', 'm8-cdn', 'm8-rl', 'http'),
        edge('m8-e4', 'm8-rl', 'm8-lb', 'http'),
        edge('m8-e5', 'm8-lb', 'm8-app', 'http'),
        edge('m8-e6', 'm8-app', 'm8-cb', 'http'),
        edge('m8-e7', 'm8-cb', 'm8-ms', 'http'),
        edge('m8-e8', 'm8-app', 'm8-cache', 'tcp'),
        edge('m8-e9', 'm8-app', 'm8-db', 'tcp'),
        edge('m8-e10', 'm8-app', 'm8-q', 'async'),
        edge('m8-e11', 'm8-q', 'm8-w', 'async'),
        edge('m8-e12', 'm8-w', 'm8-db', 'tcp'),
        edge('m8-e13', 'm8-app', 'm8-obs', 'tcp'),
      ],
      hints: [
        'Symptom: "Region Outage" drops 85%+ of traffic, and "Network Partition" rejects writes because sync SQL chooses Consistency (CP) over Availability (AP).',
        'Concept: Multi-Region Active-Active + Latency DNS + CDN survive regional blackouts, while Quorum NoSQL (AP) stays available during a network partition when strict ACID is not required.',
        'Trade-off: Active-Active Multi-Region and Quorum NoSQL keep global users fast and online, trading away strict single-ledger ACID consistency in favor of eventual agreement.',
      ],
      recommendedComponents: [
        'client',
        'dns',
        'cdn',
        'multi-region',
        'rate-limiter',
        'api-gateway',
        'load-balancer',
        'app-server',
        'circuit-breaker',
        'microservice',
        'redis-cache',
        'read-replica',
        'message-queue',
        'worker-pool',
        'sharded-db',
        'nosql-db',
        'observability',
      ],
      tasks: [
        {
          id: 'm8-t1',
          label: 'Add Multi-Region Active-Active topology',
          check: { type: 'has-component', componentType: 'multi-region' },
        },
        {
          id: 'm8-t2',
          label: 'Set DNS routing to "latency" for global users',
          check: {
            type: 'config-check',
            componentType: 'dns',
            configKey: 'dnsRouting',
            expectedValue: 'latency',
          },
        },
        {
          id: 'm8-t3',
          label: 'Configure NoSQL DB with "quorum" consistency',
          check: {
            type: 'config-check',
            componentType: 'nosql-db',
            configKey: 'nosqlConsistency',
            expectedValue: 'quorum',
          },
        },
        {
          id: 'm8-t4',
          label: 'Pass all required scenarios',
          check: { type: 'all-scenarios-passed' },
        },
      ],
    },
  },
];
