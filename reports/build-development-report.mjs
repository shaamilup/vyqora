import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const output = resolve("reports")
mkdirSync(output, { recursive: true })
const paragraphs = (...items) => items.map((text) => `<p>${text}</p>`).join("")
const list = (...items) => `<ul>${items.map((text) => `<li>${text}</li>`).join("")}</ul>`
const table = (headers, rows) => `<table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`
const note = (title, text) => `<aside><strong>${title}</strong><p>${text}</p></aside>`
const h3 = (text) => `<h3>${text}</h3>`
const code = (text) => `<pre>${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</pre>`

function architecture() {
  return `<svg viewBox="0 0 700 380" role="img" aria-label="VYQORA system architecture">
    <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="#4a6474"/></marker></defs>
    <g class="box"><rect x="15" y="15" width="210" height="62"/><rect x="245" y="15" width="210" height="62"/><rect x="475" y="15" width="210" height="62"/></g>
    <g class="diagram-text"><text x="120" y="42">Consumer browser</text><text x="350" y="42">Seller browser</text><text x="580" y="42">Administrator browser</text><text x="120" y="61" class="small">Shop + wellness</text><text x="350" y="61" class="small">Catalog + fulfillment</text><text x="580" y="61" class="small">Moderation + oversight</text></g>
    <path class="arrow" d="M120 77V108H350V126 M580 77V108H350 M350 77V126"/>
    <rect x="125" y="128" width="450" height="91" rx="9" fill="#173d4e"/>
    <g class="diagram-text inverse"><text x="350" y="154">Next.js application</text><text x="350" y="178" class="small">Server Components · Server Actions · Route Handlers</text><text x="350" y="201" class="small">React UI · shadcn/Radix · role checks · validation</text></g>
    <path class="arrow" d="M255 219V251H160V281 M445 219V251H550V281"/>
    <g class="box"><rect x="20" y="283" width="280" height="79"/><rect x="400" y="283" width="280" height="79"/></g>
    <g class="diagram-text"><text x="160" y="309">Supabase services</text><text x="160" y="331" class="small">Auth · PostgreSQL/RLS · Storage</text><text x="550" y="309">Optional AI providers</text><text x="550" y="331" class="small">Gemini → OpenAI → local fallback</text></g>
  </svg>`
}

function erd() {
  return `<svg viewBox="0 0 700 380" role="img" aria-label="Simplified database relationships">
    <defs><marker id="erdarrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0L7,3.5L0,7" fill="#4a6474"/></marker></defs>
    <g class="box"><rect x="240" y="10" width="220" height="45"/><rect x="240" y="90" width="220" height="55"/><rect x="15" y="190" width="190" height="55"/><rect x="255" y="190" width="190" height="55"/><rect x="495" y="190" width="190" height="55"/><rect x="15" y="300" width="190" height="55"/><rect x="255" y="300" width="190" height="55"/><rect x="495" y="300" width="190" height="55"/></g>
    <g class="diagram-text"><text x="350" y="38">auth.users</text><text x="350" y="116">profiles</text><text x="350" y="134" class="small">consumer / seller / admin</text><text x="110" y="215">seller_profiles</text><text x="110" y="234" class="small">shop identity</text><text x="350" y="215">orders</text><text x="350" y="234" class="small">consumer's checkout</text><text x="590" y="215">wellness + chat</text><text x="590" y="234" class="small">user-owned records</text><text x="110" y="325">categories / products</text><text x="110" y="344" class="small">owned by seller</text><text x="350" y="325">order_items</text><text x="350" y="344" class="small">seller's fulfillment unit</text><text x="590" y="325">reports / admin logs</text><text x="590" y="344" class="small">support and oversight</text></g>
    <g fill="none" stroke="#4a6474" stroke-width="1.6" marker-end="url(#erdarrow)"><path d="M350 55V90"/><path d="M280 145V164H110V190"/><path d="M350 145V190"/><path d="M420 145V164H590V190"/><path d="M110 245V300"/><path d="M350 245V300"/><path d="M205 328H255"/><path d="M460 120H685V275H590V300"/></g>
  </svg>`
}

function flow(steps) {
  return `<div class="flow">${steps.map((step, i) => `<div><span>${String(i + 1).padStart(2, "0")}</span><strong>${step[0]}</strong><p>${step[1]}</p></div>`).join("")}</div>`
}

const pages = [
  {
    id: "cover", cover: true,
    body: `<div class="cover-top">PROJECT DEVELOPMENT REPORT <span>ACADEMIC PRESENTATION EDITION</span></div>
      <div class="cover-main"><div class="wordmark">VY<span>Q</span>ORA</div><div class="rule"></div><p class="tagline">SHOP. TRAIN. EVOLVE.</p><h1>A Fitness Marketplace<br>and Wellness Companion</h1><p class="cover-subtitle">An explained report on the system design, implemented modules, development improvements, and verification completed to date.</p></div>
      <div class="cover-grid"><div><small>PROJECT TYPE</small><strong>Full-stack web application</strong></div><div><small>DEVELOPMENT SNAPSHOT</small><strong>6 December 2026</strong></div><div><small>USER EXPERIENCES</small><strong>Consumer · Seller · Administrator</strong></div><div><small>PRIMARY PLATFORM</small><strong>Next.js + Supabase</strong></div></div>
      <p class="cover-note">Prepared from the current source code, SQL migrations, development history, and local verification evidence. Personal and institution details are intentionally omitted.</p>`,
  },
  {
    id: "abstract", title: "Abstract and project overview", label: "REPORT SUMMARY",
    body: paragraphs(
      "VYQORA is a full-stack web application that combines a fitness-product marketplace with everyday wellness tools. It provides separate experiences for consumers, sellers, and administrators. Consumers can discover shops, choose categories, browse products, manage a cart, place orders, track fulfillment status, and maintain personal workout, meal, hydration, and goal records. Sellers can manage their storefront, categories, product listings, stock, and order items. Administrators oversee users, sellers, products, orders, reports, and platform activity.",
      "The system uses Next.js App Router, React, TypeScript, Tailwind CSS, and shadcn/ui components. Supabase provides authentication, a PostgreSQL database, and image storage. The application follows a server-first structure: pages fetch protected data on the server, while small client components handle forms, dialogs, selections, and other interactions. Sensitive mutations are checked by server-side authentication and supplemented by database access policies.",
      "Development to date has emphasized working user flows and refinement of the interface. Important changes include replacing product promotion on the consumer home page with personal summaries, changing browsing to Shop → Category → Products, introducing seller-owned categories, resolving recursive order-history access rules, replacing image links with validated uploads, and moving account access into avatar menus. Profile-picture editing now uses a dedicated dialog instead of a separate form field.",
      "The current project is a functional development build. Fifteen automated tests pass in the local environment, covering selected AI guardrails, profile validation, image handling, checkout, access isolation, category ownership, and deletion behavior. These results do not establish production readiness: external provider availability, live database migration state, full browser flows, deployment, load handling, and accessibility require further verification."
    ) + table(["Item", "Current description"], [
      ["Project name", "VYQORA"], ["Application category", "Multi-role fitness marketplace and wellness web application"],
      ["Version declared in package.json", "0.0.1"], ["Evidence cut-off", "Current repository snapshot reviewed on 6 December 2026"],
      ["Report purpose", "Explain development progress for a college presentation and evaluation"],
    ]),
  },
  { id: "contents", title: "Contents", label: "READING GUIDE", body: "" },
  {
    id: "introduction", title: "1. Introduction and problem definition", label: "BACKGROUND",
    body: h3("1.1 The problem addressed") + paragraphs(
      "A fitness user may need one service to find training equipment, another to record workouts, and a separate place to track meals or hydration. At the same time, a small fitness seller needs a clear way to present products, organize a catalog, monitor stock, and process customer orders. VYQORA brings these related activities into one application without giving every user the same permissions or interface.",
      "This project is not based on a measured market survey. Its problem statement is an engineering motivation: reduce the number of disconnected steps involved in shopping for fitness gear and maintaining basic wellness habits, while providing sellers and administrators with their own management tools."
    ) + h3("1.2 Proposed solution") + paragraphs(
      "The proposed solution is a role-based web platform. A consumer starts with personal summaries, discovers an available seller shop, chooses a category, and views products within that context. The consumer can also access wellness tools and a constrained fitness-chat feature. A seller works in Seller Studio, where business summaries and management pages are separate from account settings. An administrator receives oversight and moderation tools instead of consumer shopping controls.",
      "Using a common identity and database layer connects these workflows. An order belongs to a consumer, while its individual items identify the sellers responsible for fulfillment. A category belongs to a shop, while personal wellness entries belong to their creator. These relationships influence both the interface and the authorization rules."
    ) + h3("1.3 Scope of the current submission") + list(
      "A responsive web application with consumer, seller, and administrator routes.",
      "Marketplace discovery, cart checkout, order records, and seller fulfillment updates.",
      "Manual wellness records, goal tracking, optional fitness chat, and expanded profiles.",
      "Image upload, avatar-based account menus, support requests, and policy pages."
    ) + note("Scope boundary", "The present build records orders but does not implement an online payment gateway, courier integration, native mobile app, wearable synchronization, or a clinically validated health recommendation system."),
  },
  {
    id: "requirements", title: "2. Objectives and requirements", label: "REQUIREMENTS ANALYSIS",
    body: paragraphs("The requirements combine user-facing capabilities with technical constraints. The central objective is to make the marketplace and wellness features usable together while keeping each role's actions and data appropriately separated.") + table(["Area", "Requirement", "Implementation to date"], [
      ["Identity", "Separate access for consumers, sellers, and administrators", "Supabase sessions, role-aware redirects, protected layouts, and requireRole checks"],
      ["Discovery", "Browse a preferred shop before choosing its products", "Active shop directory, shop-specific category cards, and category-filtered products"],
      ["Seller control", "Create, edit, and remove categories and listings", "Owned category CRUD, product forms, visibility controls, and stock fields"],
      ["Orders", "Place a cart order and show the relevant history to each role", "Database checkout RPC, order items, role-scoped history, and fulfillment updates"],
      ["Wellness", "Record personal activities and track simple goals", "Workout plans, meal ideas, hydration/meal entries, and goal progress"],
      ["Profiles", "Maintain personal/fitness details and update pictures", "Validated profile forms and an independent picture-editing dialog"],
      ["Support", "Provide an accessible way to contact the platform team", "Avatar-menu link to a role-specific support page; requests enter admin reports"],
      ["Consistency", "Use consistent controls and navigation", "shadcn Select, Dialog, Dropdown Menu, Avatar, and semantic theme tokens"],
    ]) + h3("Quality requirements") + list(
      "Maintain explicit TypeScript types and validate important form inputs on the server.",
      "Authorize mutations using the authenticated identity rather than a user ID supplied by the browser.",
      "Use database constraints and row-level policies to supplement application checks.",
      "Support desktop and mobile layouts, light/dark themes, and logical directional styling.",
      "Show useful loading, validation, empty, and error states instead of silently hiding failures."
    ) + note("Evaluation approach", "Requirements are evaluated against repository evidence and selected automated tests. No user-satisfaction score, business result, performance benchmark, or production completion percentage has been invented for this report."),
  },
  {
    id: "technology", title: "3. Technology stack and rationale", label: "IMPLEMENTATION FOUNDATION",
    body: table(["Technology", "Version / configuration", "Purpose and rationale"], [
      ["Next.js", "16.4.6; App Router", "Routing, server rendering, Server Actions, route handlers, and production builds"],
      ["React", "19.3.1", "Reusable interface components, action state, dialogs, and interactive forms"],
      ["TypeScript", "5.9.3 installed; strict mode", "Explicit data and prop types; static detection of incompatible values"],
      ["Tailwind CSS", "4.3.5 installed", "Responsive styling, shared design tokens, and logical RTL-friendly utilities"],
      ["shadcn/ui + Radix", "radix-nova style; unified radix-ui package", "Reusable accessible interaction primitives without custom low-level widget code"],
      ["Supabase", "supabase-js 2.120.0; SSR helpers", "User authentication, PostgreSQL access, sessions, and file storage"],
      ["Zod", "Dependency declared in package.json", "Server-side validation of account, checkout, product, and profile inputs"],
      ["next-themes / Sonner / Lucide", "Project dependencies", "Theme switching, feedback notifications, and consistent iconography"],
      ["ESLint / Prettier / npm", "Repository configuration and lockfile", "Code quality, consistent formatting, and reproducible dependency installation"],
    ]) + h3("Why this combination was used") + paragraphs(
      "Next.js permits a server-rendered application and backend mutation layer to share one project. Server Components can fetch data near the database without sending credentials or query logic to the browser. React client components are used where a form, file preview, stateful filter, menu, or dialog needs interactivity. This keeps the client/server boundary deliberate rather than marking every page as interactive.",
      "Supabase reduces the amount of authentication and database infrastructure that must be created from scratch. PostgreSQL still provides relational integrity, transactions, functions, triggers, and policies. shadcn/ui and Tailwind give the project a consistent visual and interaction system. Version numbers above are taken from the current package lockfile, not assumed from framework documentation."
    ),
  },
  {
    id: "architecture", title: "4. System architecture", label: "DESIGN AND DATA FLOW",
    body: architecture() + `<p class="caption">Figure 1. Logical architecture derived from the source code; this is a design diagram, not a deployment screenshot.</p>` + h3("4.1 Presentation and application layers") + paragraphs(
      "The browser displays a role-specific shell containing navigation, theme controls, and an avatar menu. Server-rendered pages obtain the current session and fetch authorized records. Client components manage local interaction, such as previewing a selected image or opening a product dialog. They invoke server-side functions to persist changes.",
      "Server Actions in app/actions implement mutations such as cart updates, profile edits, product management, and support submission. They validate inputs, require an appropriate role, and use the authenticated Supabase client. Path revalidation refreshes affected views after a successful change. The /api/chat route handles chat requests and provider calls."
    ) + h3("4.2 Database and external services") + paragraphs(
      "Supabase Auth supplies the user identity. PostgreSQL stores application records and enforces ownership rules. Supabase Storage stores display images in a public bucket with restrictions on who may upload or delete files. Optional Gemini and OpenAI integrations run from the server; a local response generator is available when an external AI response cannot be obtained.",
      "The diagram represents logical responsibilities. It does not claim a separate microservice deployment, a production infrastructure topology, or verified hosting availability. The current repository is one Next.js application with managed backend integrations."
    ),
  },
  {
    id: "database", title: "5. Database design", label: "RELATIONAL MODEL",
    body: erd() + `<p class="caption">Figure 2. Simplified entity relationships. Arrows summarize parent-to-dependent relationships; detailed foreign keys are defined in the migrations.</p>` + table(["Table group", "Main records", "Reason for separation"], [
      ["Identity", "profiles; seller_profiles", "General account data is distinct from seller storefront details"],
      ["Catalog", "categories; products; cart_items", "Shop organization, saleable items, and each consumer's pending selection have different lifecycles"],
      ["Transactions", "orders; order_items", "One checkout can contain products from several sellers, each responsible for its own items"],
      ["Wellness", "workout_plans; meal_ideas; tracker_entries; fitness_goals", "Different record structures remain independently editable and user-owned"],
      ["Chat", "chat_sessions; chat_messages", "Conversations and their individual messages are stored separately"],
      ["Oversight", "reports; admin_activity_logs", "Support/moderation work is distinct from the audit trail of administrative actions"],
    ]) + paragraphs("UUIDs identify records. Foreign keys connect products to sellers and categories, order items to orders, and personal records to profiles. Checks restrict supported roles and statuses and validate selected numeric values. JSON fields hold exercise details, profile preferences, and administrative metadata where a flexible structure is useful. Display image URLs point to objects stored outside the relational tables."),
  },
  {
    id: "security", title: "6. Authentication and authorization", label: "ROLE-BASED ACCESS",
    body: paragraphs(
      "Registration supports consumer and seller roles. Sign-in checks the user's profile and expected account experience. A seller profile is created through database logic when a seller account is registered. Administrator accounts are promoted through a trusted setup process rather than being a normal public registration choice. Password recovery, password reset, account status checks, and logout are implemented.",
      "The shared authentication layer obtains the verified user through Supabase and retrieves the associated profile. requireRole redirects unauthenticated users to login, suspended users to the suspended page, and users with the wrong role to their own home page. The request proxy refreshes authentication cookies and protects role route prefixes. Server mutations repeat authorization checks; hiding a button is not treated as security."
    ) + table(["Role", "Permitted application responsibilities", "Important boundary"], [
      ["Consumer", "Own profile, cart, orders, wellness records, chat, and support requests", "Must not gain access to another consumer's order or personal records"],
      ["Seller", "Own shop, categories, products, and fulfillment items", "Must not edit a different seller's categories or see that seller's order items"],
      ["Administrator", "Users, seller status, catalog moderation, orders, reports, and activity records", "Privileged access is restricted to the admin role"],
    ]) + h3("Database protection") + paragraphs(
      "Row Level Security (RLS) determines which rows are visible or mutable through authenticated database requests. Ownership normally uses auth.uid(), preventing a browser from choosing a different account ID to obtain access. The category-owner trigger also rejects a product category that belongs to another shop. The order-history fix uses narrowly scoped security-definer helpers to avoid policies recursively querying each other.",
      "Public display images are an intentional exception to private data access: anyone with a public image URL can view the file. Upload and deletion permissions remain limited to an active user's own folder. This is documented in the Privacy Policy. Authentication and RLS are useful protections, but the current tests are not a complete security audit."
    ) + note("Secrets handling", "Application and AI credentials are read from environment variables. This report does not reproduce environment values, passwords, API keys, access tokens, or live user data."),
  },
  {
    id: "consumer", title: "7. Consumer module", label: "USER-FACING FEATURES",
    body: flow([
      ["Personal dashboard", "View active/completed goals, today's hydration, and order count."],
      ["Shop selection", "Choose an available seller shop, then one of that shop's categories."],
      ["Product selection", "Inspect details, search/sort products, and add stock-available items to a cart."],
      ["Order and follow-up", "Provide delivery details, place the order, and view item/parent statuses."],
    ]) + h3("7.1 Dashboard and discovery") + paragraphs(
      "The consumer home page now emphasizes personal activity rather than a Featured Gear section. Goals Summary, Today's Hydration, and Orders Placed were moved from profile settings to the home dashboard. The welcome/search block was later removed, leaving a clearer separation between wellness tools and account settings. Relevant wellness actions revalidate the home view so summaries can reflect changes.",
      "The shop page first lists active storefronts. Selecting a shop displays categories owned by that seller, including an Uncategorized group when active products have no category. Products are shown after a category is selected. Search, category context, and sort controls remain within the chosen shop; product details include a path back to that shop/category context."
    ) + h3("7.2 Orders, wellness, and profile") + paragraphs(
      "The cart supports quantity changes and item removal. Checkout accepts a delivery address and optional notes. Order History displays stored order and item statuses rather than claiming live courier tracking. My Orders is accessible through the avatar menu instead of a consumer top-navigation tab.",
      "Account Settings includes name and contact details plus optional date of birth, calculated age, gender, height, weight, fitness goal, activity level, food preference, dietary notes, and allergies. Optional fields avoid forcing existing users to complete a new form. Consumers can also change passwords and permanently delete their account through an explicit confirmation flow. The current deletion choice removes related orders, including their visibility to sellers."
    ),
  },
  {
    id: "seller", title: "8. Seller module", label: "CATALOG AND FULFILLMENT",
    body: h3("8.1 Seller Studio") + paragraphs(
      "Seller Studio presents business information such as active listings, open order items, low-stock alerts, sales totals calculated from order items, brands, and restock indications. Listing Overview and Fulfillment Volume were moved from profile settings to the seller home page. The former Studio Shortcuts section was removed to keep the dashboard focused on business information rather than repeated navigation.",
      "Products can be added and edited with a name, brand, description, category, price, stock, image, and featured flag. Sellers can search/filter their catalog, hide or publish listings, and remove products. Images are chosen from the device and uploaded to Supabase Storage. Stock validation is also performed during checkout rather than relying only on displayed browser values."
    ) + h3("8.2 Seller-owned category management") + paragraphs(
      "A dedicated Categories page lets sellers create, edit, sort, and delete categories belonging to their shop. Category slugs are unique within a shop, so two sellers can use the same understandable slug without sharing ownership of the category. Global administrator categories remain templates.",
      "The migration creates independent copies of legacy shared categories for the shops whose products used them, then updates those product assignments. This preserves existing catalog organization while allowing future edits to remain local to a seller. Deleting a category sets the product's category reference to null instead of deleting the product, making it available through Uncategorized. A database trigger prevents assignment of another shop's category."
    ) + h3("8.3 Fulfillment and account controls") + paragraphs(
      "Sellers view their own order items together with the related order date, delivery address, and notes. The supported fulfillment labels are New, Processing, Shipped, Completed, and Cancelled at the data-model level; the seller update interface currently exposes New, Processing, Shipped, and Completed. A trigger updates the parent order status from its item statuses.",
      "The avatar menu uses the shop picture and shop name, with the account email. Orders remain in seller navigation, unlike the consumer UI. Account Settings retains shop and owner information and password controls. The shop picture can be clicked to open the independent image editor."
    ),
  },
  {
    id: "admin", title: "9. Administrator and support modules", label: "PLATFORM OVERSIGHT",
    body: paragraphs("The administrator experience provides the operational layer needed by a multi-seller application. It is separate from seller catalog management: an individual seller manages its own shop, while the administrator views broader platform data and performs moderation.") + table(["Admin area", "Implemented responsibility"], [
      ["Dashboard", "Summary counts for users, consumers, sellers, products, orders, and open reports; recent activity records"],
      ["Users", "Search/filter accounts and change active or suspended status, with safeguards against self-suspension"],
      ["Sellers", "Inspect sellers and manage storefront availability/status"],
      ["Products", "Moderate product visibility/status across sellers"],
      ["Categories", "Manage marketplace categories/templates and organization"],
      ["Orders", "View platform-wide order information for oversight and support"],
      ["Reports", "Review product reports and support requests; update report status"],
      ["Profile", "Maintain administrator contact/profile information and account security"],
    ]) + h3("9.1 Help & Support workflow") + paragraphs(
      "Consumers and sellers access Help & Support from the avatar menu. The menu opens a dedicated support page for the current role, not a support card embedded in the profile page. A subject and message are submitted through the shared support form. The server validates the request and creates a report associated with the authenticated reporter.",
      "The report enters the administrator's reports interface with an open status. This connects the user-facing contact point to an existing moderation workflow. It is an in-app support mechanism: there is no claim that the current project sends support emails, provides real-time chat, or operates a service-level response guarantee."
    ) + h3("9.2 Policy access") + paragraphs(
      "Terms of Service and Privacy Policy pages were created at /terms and /privacy. They are available through the avatar menu and explain the current application's behavior, including order sharing, public display-image links, account deletion, and optional AI processing. The report treats these as implemented informational pages, not evidence of a formal legal compliance assessment."
    ),
  },
  {
    id: "orders", title: "10. Checkout and order-history correction", label: "CORE TRANSACTION WORKFLOW",
    body: flow([
      ["Validate identity and cart", "The database function requires an active consumer and a delivery address."],
      ["Validate products", "Product rows are locked; active status, quantities/stock, and total are checked."],
      ["Persist order", "The parent order and seller-attributed order items are created."],
      ["Complete checkout", "Stock is decremented and the consumer's cart is cleared within the function."],
    ]) + h3("10.1 Why the history appeared empty") + paragraphs(
      "The original orders read policy checked whether the current seller had matching order_items. The order_items read policy checked whether the current consumer owned the parent orders row. These two policy queries depended on each other. PostgreSQL could therefore encounter infinite RLS recursion during legitimate order-history reads. Both consumer and seller pages also discarded query errors and treated missing results as an empty list.",
      "The correction replaces those recursive checks with security-definer helper functions that answer only whether the authenticated caller owns or participates in the specified order. The functions pin their search path and do not accept a caller-selected user ID. The read policies use these checks while preserving consumer, seller, and administrator boundaries. Both history pages now show a query failure separately from a genuine no-orders state."
    ) + h3("10.2 What the tests establish") + paragraphs(
      "The isolated database test creates a checkout containing products from two sellers. It confirms that the consumer sees both items, each seller sees only its own item, unrelated accounts see no order, and an administrator can view the complete order. It also checks that a seller cannot update another seller's item and that an allowed item-status change updates the parent status.",
      "The checkout logic is implemented as a transactional database function. The current test is not a multi-user concurrency stress test, a payment reconciliation test, or a proof that every stock-related race condition has been eliminated."
    ),
  },
  {
    id: "wellness", title: "11. Wellness tools and fitness chat", label: "PERSONAL ACTIVITY FEATURES",
    body: table(["Feature", "Stored input and behavior"], [
      ["Workout planner", "Title, day label, exercise name, sets, repetitions, duration, and completion state"],
      ["Meal ideas", "Meal title, ingredients, preparation notes, and a preference tag"],
      ["Water/meal tracker", "Dated entries containing hydration amount or meal description/calories"],
      ["Goals", "Title, category, target/current values, unit, optional target date, and active/completed state"],
      ["Fitness chat", "User prompts and assistant replies stored in a conversation/session structure"],
    ]) + h3("11.1 AI request pipeline") + paragraphs(
      "A chat request is authenticated as a consumer and validated before processing. The message passes a local guardrail function. Clearly unrelated requests are redirected toward fitness topics, while selected medical or unsafe prompts receive a refusal/safety response. Accepted requests may be sent to a configured Gemini provider; if no usable response is obtained, a configured OpenAI provider can be tried. The application otherwise uses a built-in fitness response generator.",
      "The prompt instructs the assistant to focus on beginner workouts, equipment use, general nutrition, recovery, and habit building. Food-topic replies receive allergy/food-safety reminders, and selected caution topics receive safety notes. Recent chat context may accompany external requests. Provider credentials stay on the server."
    ) + h3("11.2 Practical limits") + paragraphs(
      "The local guardrails use keywords and regular expressions. They provide a useful development baseline, but they are not a complete semantic moderation system or a clinical safety guarantee. The current app does not automatically enforce every stored allergy, fitness measurement, or preference in all generated answers. Users still need to provide relevant context, and the interface identifies responses as general guidance.",
      "External model identifiers and API availability must be verified for the deployment environment. A passing local guardrail test demonstrates selected code behavior; it does not demonstrate that a live model is reachable or that every generated answer will be appropriate. No original machine-learning model has been trained as part of this project."
    ),
  },
  {
    id: "images", title: "12. Image storage and profile UX", label: "LATEST INTERFACE IMPROVEMENTS",
    body: h3("12.1 From image links to file selection") + paragraphs(
      "Earlier profile and product forms asked users to supply image URLs. That was replaced with a reusable image picker that selects a device file, previews it locally, and uploads it when saved. The supported formats are JPEG, PNG, and WebP, with a 5 MB limit. The server checks size, MIME type, and the expected leading file signature before upload. Storage bucket settings also restrict supported types and size.",
      "Files are stored in marketplace-images under an authenticated-user folder and a randomly generated filename. Uploads do not overwrite existing objects. An existing external image URL can remain visible until it is replaced. After a successful record update, the previous owned file is cleaned up; a failed database save cleans up the newly uploaded file. These multi-service steps are not one atomic database transaction."
    ) + h3("12.2 Current profile-picture interaction") + flow([
      ["Click the picture", "A camera indicator identifies the consumer profile or seller shop picture as editable."],
      ["Choose and preview", "A shadcn dialog contains the image picker and an optional remove-image action."],
      ["Save or cancel", "Save validates/uploads the file; Cancel closes the dialog without submitting."],
      ["Refresh identity", "The dedicated action changes only the image field and revalidates the role layout."],
    ]) + paragraphs(
      "The image editor saves independently of the other profile fields. The consumer action targets profiles.avatar_url; the seller action targets seller_profiles.logo_url, using the authenticated identity. General profile forms no longer contain their own image controls or write these picture fields. This avoids saving unrelated edits simply because a picture was changed.",
      "Profile navigation now uses a top-right avatar menu with identity details, orders, Account Settings, Help & Support, policy links, and Logout. Duplicate shortcut and logout buttons were removed from profile pages. Mobile navigation was adjusted as well."
    ) + note("Privacy distinction", "The bucket serves display images publicly by URL. Its write/delete policies restrict changes to an active user's own folder; they do not make public image URLs private."),
  },
  {
    id: "iterations", title: "13. Development progress to date", label: "ITERATIVE DELIVERY",
    body: paragraphs("The following sequence summarizes the implemented development increments. It describes the order of work visible in this development session rather than inventing a semester schedule, elapsed project duration, or dated sprint history.") + table(["Increment", "Work completed", "Result"], [
      ["Initial application foundation", "Role-specific routes, authentication, catalog/cart/order model, wellness features, admin interfaces, theming", "A connected starting application with separate consumer, seller, and administrator experiences"],
      ["Dashboard and discovery refinement", "Removed Featured Gear; moved personal summaries to consumer home; introduced shop selection; removed Studio Shortcuts", "Home pages focused more clearly on personal/business activity"],
      ["Profiles and order-history repair", "Added optional fitness fields and deletion flow; corrected recursive order RLS; surfaced read errors", "Richer account information and a tested correction for invisible order history"],
      ["Welcome screen", "Removed separate consumer/seller entry cards and added one Get Started action", "A simpler public entry point leading to the existing login experience"],
      ["Categories and uploaded images", "Seller category management and migration/backfill; category-first browsing; Storage-backed pickers; shadcn dropdowns", "Shop-owned catalog organization and a practical image-management workflow"],
      ["Avatar menus and support", "Replaced Profile tabs; moved consumer Orders into the menu; added policy pages and dedicated support routes", "Account-related actions available from one consistent menu"],
      ["Profile simplification", "Removed duplicate navigation/logout controls; moved seller summaries to home", "Profiles focused on identity and settings"],
      ["Picture-editing dialog", "Clickable profile picture, preview/removal dialog, independent image-only save action, focused tests", "Latest UX change completed and locally verified"],
    ]) + h3("Development method") + paragraphs("Changes were developed by inspecting existing routes and data flows, making focused code/migration changes, running appropriate checks, and refining the interface based on requested behavior. Backward compatibility was considered for existing image URLs and legacy shared categories. This is an incremental implementation approach; the report does not claim a formally managed Agile process or external user acceptance study."),
  },
  {
    id: "testing", title: "14. Verification and observed results", label: "TEST EVIDENCE",
    body: `<div class="metrics"><div><strong>15 / 15</strong><span>automated tests passed</span></div><div><strong>4</strong><span>test scripts executed</span></div><div><strong>5</strong><span>SQL migrations present</span></div></div>` + table(["Test script", "Tests", "Behavior verified"], [
      ["test-ai-guardrails.mjs", "4", "Selected fitness, food-safety, off-topic, and unsafe/medical prompt cases"],
      ["test-consumer-profile.mjs", "5", "Optional fields, birthday/leap-day age calculations, invalid dates, measurements, and select values"],
      ["test-image-upload.mjs", "5", "Image-only account updates, no-change handling, signatures/size/type, file cleanup, and batched account cleanup"],
      ["test-order-access.mjs", "1 integration scenario", "Checkout, multi-role order access, category backfill/ownership/deletion, Storage policies, fulfillment, account deletion"],
    ]) + h3("Observed quality checks") + table(["Check", "Observed result", "Interpretation"], [
      ["TypeScript: npm run typecheck", "Passed", "Current code and generated route types pass static checking"],
      ["ESLint: npm run lint", "Passed", "No lint errors reported by the configured checks"],
      ["Prettier", "Passed for the latest changed implementation files", "Recent changes match the configured formatting style"],
      ["Production build: npm run build", "Passed", "Next.js compilation, type analysis, and route/page generation completed"],
      ["Automated suite", "15 passed; 0 failed", "Fresh execution on 6 December 2026"],
    ]) + h3("Evidence boundaries") + paragraphs(
      "The database scenario runs in an isolated PGlite PostgreSQL instance using the actual public-schema migrations, with fixtures for Supabase Auth/Storage infrastructure. It is stronger than testing database reads as a privileged service account because the scenario switches into authenticated roles to exercise policies. It does not use the live project database or upload real files to a cloud bucket.",
      "Build success does not establish end-to-end correctness. Live Supabase migrations, real email recovery, external AI responses, browser keyboard interaction, image upload through the deployed service, performance, and security penetration testing still need a separate verification pass."
    ),
  },
  {
    id: "deployment", title: "15. Setup, migrations, and readiness", label: "REPRODUCIBILITY",
    body: h3("15.1 Local setup") + paragraphs("A compatible Node.js/npm environment and a Supabase project are required. Install dependencies from the lockfile, configure environment variables, apply database migrations, and start the development server. Optional provider credentials enable external AI calls; the chat has a local fallback when no usable provider response is available.") + code("npm ci\nnpm run dev\n\n# Quality checks\nnpm run typecheck\nnpm run lint\nnpm run build") + table(["Configuration name", "Use"], [
      ["NEXT_PUBLIC_SUPABASE_URL", "Supabase project endpoint"],
      ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "Public client key; database/Storage access still depends on policies"],
      ["SUPABASE_SERVICE_ROLE_KEY", "Trusted seeding/setup script only; never expose it to browser code"],
      ["GEMINI_API_KEY / OPENAI_API_KEY", "Optional server-side AI provider credentials"],
    ]) + h3("15.2 Migration order") + table(["Migration", "Purpose"], [
      ["001_initial_schema.sql", "Tables, initial policies, user/profile triggers, transactional checkout, and order-status synchronization"],
      ["002_grants_and_fk.sql", "API-role grants and the direct product-to-seller-profile relationship"],
      ["003_order_visibility_and_consumer_deletion.sql", "Nonrecursive order visibility and consumer self-deletion RPC"],
      ["004_seller_categories.sql", "Seller ownership, legacy category backfill, scoped slugs, and product-category ownership validation"],
      ["005_image_storage.sql", "Public image bucket, upload restrictions, and owner-folder policies"],
    ]) + note("Current deployment statement", "The report confirms that these migration files exist and pass the selected isolated tests. It does not confirm that they have been applied to the live Supabase project, that a public deployment is available, or that cloud configuration has been audited."),
  },
  {
    id: "limitations", title: "16. Limitations and future development", label: "ENGINEERING ASSESSMENT",
    body: table(["Current limitation", "Recommended next development step"], [
      ["Orders do not collect payment or integrate a courier", "Add a payment provider, verified webhooks, payment states, cancellation/refund rules, and shipment integration"],
      ["Live service behavior has not been verified by the local suite", "Apply migrations in a staging project and run real role-based browser acceptance tests"],
      ["No measured concurrency or performance results", "Add simultaneous checkout tests, stock-race scenarios, realistic data-volume tests, and monitoring"],
      ["AI guardrails are heuristic; external providers may change", "Review models/endpoints, strengthen moderation, add evaluations, rate limiting, and provider failure tests"],
      ["Stored fitness preferences are not enforced in every AI answer", "Add explicit, consent-aware personalization and allergy handling with clearly defined safety limits"],
      ["Image cleanup and database writes span separate services", "Add retry/reconciliation for orphaned files and test failure recovery in real Storage"],
      ["Current currency/date assumptions are basic", "Make currency configurable and align day-based trackers with an explicit user time zone"],
      ["No formal accessibility or security audit", "Test keyboard/screen-reader flows, color contrast, authorization edge cases, and abuse resistance"],
      ["Support is an in-app reporting workflow", "Add ticket assignment, user-visible responses, notifications, and a defined support process"],
    ]) + h3("Conclusion") + paragraphs(
      "VYQORA has progressed from a multi-role application foundation into a more coherent marketplace and wellness experience. The most important engineering outcomes are the separation of role responsibilities, seller-owned catalog organization, a concrete order-history access correction, a validated Storage workflow, and a simpler account interface. The latest picture-editing dialog further separates identity updates from general profile editing.",
      "The current submission demonstrates a substantial implemented codebase and selected reproducible verification. The next phase should focus on live integration testing and operational hardening before making claims about production reliability, scale, commercial readiness, or health outcomes."
    ),
  },
  {
    id: "appendix-code", title: "Appendix A. Source and route guide", label: "IMPLEMENTATION EVIDENCE",
    body: table(["Source area", "What to inspect during evaluation"], [
      ["app/page.tsx; components/splash-gate.tsx", "Public welcome experience, Get Started action, and authenticated redirection"],
      ["app/consumer; app/seller", "Role pages, layouts, dashboards, shop/products/orders, profiles, and support"],
      ["app/admin/(protected)", "Administrator dashboard and management routes"],
      ["components/shells; components/shared/account-menu.tsx", "Desktop/mobile navigation, identity display, and role-aware menu links"],
      ["components/shared/profile-picture-editor.tsx", "Clickable profile picture and shadcn selection/preview dialog"],
      ["app/actions/profile-picture.ts", "Authenticated, image-only mutation and affected-view revalidation"],
      ["app/actions/consumer.ts; seller.ts; seller-categories.ts", "Profile/wellness/cart mutations, product management, and owned categories"],
      ["app/api/chat/route.ts; lib/ai", "Chat request handling, provider fallback, and local guardrails"],
      ["lib/auth.ts; proxy.ts; lib/supabase", "Session context, role checks, cookie handling, image upload and cleanup"],
      ["lib/types/database.ts; supabase/migrations", "Application-facing types and authoritative database schema/policy changes"],
      ["scripts/test-*.mjs", "Executable evidence supporting the reported tests"],
    ]) + h3("Representative route map") + code("Public:   /  /login  /register  /terms  /privacy\nConsumer: /consumer  /consumer/shop  /consumer/cart\n          /consumer/orders  /consumer/wellness\n          /consumer/chat  /consumer/profile  /consumer/support\nSeller:   /seller  /seller/products  /seller/categories\n          /seller/orders  /seller/profile  /seller/support\nAdmin:    /admin/login  /admin\n          /admin/users  /admin/sellers  /admin/products\n          /admin/categories  /admin/orders  /admin/reports") + paragraphs("Repository paths are supplied as traceability references. They are not API contracts for external clients. The source snapshot may contain uncommitted development changes; this report describes the working tree, not a published release tag."),
  },
  {
    id: "presentation", title: "Appendix B. College demonstration guide", label: "PRESENTATION SUPPORT",
    body: h3("Suggested live demonstration") + `<ol>
      <li><strong>Introduce the problem.</strong> Explain the combination of fitness shopping and everyday wellness tracking, then identify the three user roles.</li>
      <li><strong>Show the welcome screen and login.</strong> Point out the single Get Started entry and role-appropriate access.</li>
      <li><strong>Demonstrate consumer browsing.</strong> Choose a shop, select a category, inspect a product, and add it to the cart.</li>
      <li><strong>Demonstrate an order.</strong> Place a test order, inspect consumer history, and switch to the matching seller to update an item.</li>
      <li><strong>Show catalog ownership.</strong> Create a seller category, assign a product, and explain why another seller cannot manage it.</li>
      <li><strong>Show account UX.</strong> Open the avatar menu, click the profile picture on the profile page, preview a file, and cancel or save it.</li>
      <li><strong>Show wellness and support.</strong> Log hydration or goal progress, then locate Help & Support and the administrator report list.</li>
      <li><strong>Finish with evidence and limits.</strong> Present the test results and clearly identify payments, deployment verification, and performance testing as further work.</li>
    </ol>` + h3("Likely evaluation questions") + table(["Question", "Suggested explanation"], [
      ["Why separate orders and order_items?", "One consumer checkout can include several sellers. Each seller must only manage its own fulfillment items."],
      ["Why both server checks and database policies?", "Server checks govern allowed actions; database policies protect row access even if a direct request bypasses the interface."],
      ["What caused the history bug?", "The two table policies queried one another recursively. Scoped security-definer participation checks removed the recursion."],
      ["Are images private?", "No. Display images use public URLs, while upload/deletion rights remain owner-folder scoped."],
      ["Is the AI a trained project model?", "No. It uses configured external providers and a local fallback, with application-level heuristic guardrails."],
      ["What is proven by 15 passing tests?", "Selected deterministic cases and one isolated database scenario work; it does not prove full production or browser correctness."],
    ]) + note("Demo preparation", "Use disposable demonstration accounts and products. Apply the required migrations and verify the cloud bucket/provider setup beforehand. Avoid exposing credentials or real customer data during screen sharing."),
  },
  {
    id: "references", title: "References and evidence notes", label: "TRACEABILITY",
    body: h3("Primary evidence: current repository") + list(
      "package.json and package-lock.json: application identity, scripts, dependencies, and installed versions.",
      "README.md and AGENTS.md: setup, project conventions, migration sequence, and verification commands.",
      "supabase/migrations/001–005: schema, relationships, checkout, access rules, category migration, and Storage setup.",
      "app/, components/, and lib/: implemented behavior, UI changes, authentication, and integration logic.",
      "scripts/test-ai-guardrails.mjs, test-consumer-profile.mjs, test-image-upload.mjs, and test-order-access.mjs: executable regression evidence."
    ) + h3("Technology documentation for further study") + table(["Reference", "Documentation"], [
      ["Next.js documentation", '<a href="https://nextjs.org/docs">https://nextjs.org/docs</a> — routing and application framework concepts; version-specific bundled documentation was used for development.'],
      ["React documentation", '<a href="https://react.dev/learn">https://react.dev/learn</a> — component and state concepts.'],
      ["Supabase documentation", '<a href="https://supabase.com/docs">https://supabase.com/docs</a> — authentication, PostgreSQL integration, and Storage.'],
      ["shadcn/ui documentation", '<a href="https://ui.shadcn.com/docs">https://ui.shadcn.com/docs</a> — reusable UI components.'],
      ["Tailwind CSS documentation", '<a href="https://tailwindcss.com/docs">https://tailwindcss.com/docs</a> — utility-based styling.'],
    ]) + h3("Interpretation of the report") + paragraphs(
      "This report is an explained development snapshot prepared on 6 December 2026. It distinguishes implemented source behavior, observed local checks, and work that still requires validation. Architecture and entity diagrams are original summaries of the code. No fabricated live screenshots, user study, performance measurements, deployment URL, project duration, or production adoption figures are included.",
      "The 15-test result comes from a fresh combined local execution of all four existing regression scripts. Lint, type checking, and production build results were checked during preparation. A passing build or isolated test is not a substitute for staging acceptance tests against the actual Supabase project and external AI providers.",
      "The document intentionally omits student, guide, institution, and personal identity details as requested. It can be presented as a project progress report without implying an institution-issued certificate, approval, or evaluation."
    ),
  },
]

pages[2].body = `<div class="toc">${pages.slice(3).map((page, index) => `<a href="#${page.id}"><span>${page.title}</span><b>${index + 4}</b></a>`).join("")}</div>` + note("How to read this report", "Chapters 1–6 explain the motivation, requirements, technology, architecture, and security. Chapters 7–12 explain application modules and key implementations. Chapters 13–16 discuss progress, evidence, setup, and future work. The appendices support source review and a live demonstration.") + h3("Key terms") + table(["Term", "Meaning in this project"], [
  ["RLS", "Row Level Security: database rules controlling which records a caller can access"],
  ["RPC", "A database function invoked through the Supabase API, such as checkout"],
  ["Server Action", "A server-side mutation invoked from a React/Next.js interface"],
  ["CRUD", "Create, Read, Update, and Delete operations"],
  ["PGlite", "An isolated PostgreSQL runtime used by the database regression scenario"],
])

const css = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html { scroll-behavior: auto; }
body { margin: 0; background: #e8edf0; color: #20333d; font-family: Arial, Helvetica, sans-serif; font-size: 10.3pt; line-height: 1.48; }
.page { position: relative; width: 210mm; height: 297mm; margin: 12px auto; padding: 20mm 18mm 18mm; background: white; break-after: page; page-break-after: always; }
.page:last-child { break-after: auto; page-break-after: auto; }
.content { display: flow-root; }
.running { position: absolute; top: 8mm; left: 18mm; right: 18mm; display: flex; justify-content: space-between; border-bottom: 1px solid #dce4e8; padding-bottom: 3mm; font-size: 7.5pt; color: #647780; letter-spacing: .08em; }
.footer { position: absolute; bottom: 8mm; left: 18mm; right: 18mm; display: flex; justify-content: space-between; border-top: 1px solid #dce4e8; padding-top: 3mm; font-size: 7.5pt; color: #647780; }
.eyebrow { color: #557d20; font-size: 8pt; font-weight: bold; letter-spacing: .15em; margin: 0 0 3mm; }
h1, h2, h3 { color: #173d4e; line-height: 1.18; }
h1 { font-size: 23pt; letter-spacing: -.025em; margin: 0 0 6mm; padding-bottom: 4mm; border-bottom: 2px solid #88a843; }
h3 { font-size: 12pt; margin: 5mm 0 2mm; }
p { margin: 0 0 3mm; }
ul, ol { padding-left: 5mm; margin: 2mm 0 4mm; }
li { padding-left: 1mm; margin: 0 0 2mm; }
table { width: 100%; border-collapse: collapse; margin: 4mm 0 5mm; font-size: 9pt; line-height: 1.4; }
th { background: #173d4e; color: white; font-weight: bold; text-align: left; padding: 2.5mm 2.8mm; }
td { border-bottom: 1px solid #dce4e8; vertical-align: top; padding: 2.4mm 2.8mm; overflow-wrap: anywhere; }
tr:nth-child(even) td { background: #f5f8f9; }
th:first-child, td:first-child { width: 25%; }
aside { background: #f0f5e9; border-left: 3px solid #88a843; padding: 3mm 4mm; margin: 5mm 0; font-size: 9.5pt; }
aside strong { color: #355521; display: block; margin-bottom: 1mm; }
aside p { margin: 0; }
a { color: #176b83; text-decoration: none; }
pre { white-space: pre-wrap; font: 8.9pt/1.55 Consolas, monospace; background: #f3f6f8; border: 1px solid #dce4e8; padding: 3mm 4mm; margin: 4mm 0; }
svg { display: block; width: 100%; max-height: 98mm; margin: 3mm 0; }
.box rect { fill: #f2f6f8; stroke: #b8cbd4; stroke-width: 1.4; rx: 8; }
.diagram-text { text-anchor: middle; font: bold 16px Arial, sans-serif; fill: #173d4e; }
.diagram-text .small { font-size: 12px; font-weight: normal; }
.diagram-text.inverse { fill: white; }
.arrow { stroke: #4a6474; stroke-width: 1.7; fill: none; marker-end: url(#arrow); }
.caption { color: #6b7c85; font-size: 8pt; line-height: 1.35; margin-bottom: 4mm; }
.flow { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; margin: 4mm 0; }
.flow > div { position: relative; padding: 3mm 3mm 3mm 11mm; border: 1px solid #d9e4e9; background: #f7fafb; border-radius: 2mm; }
.flow span { position: absolute; left: 3mm; top: 3mm; font-size: 12pt; color: #73942f; font-weight: bold; }
.flow strong { display: block; font-size: 9.8pt; color: #173d4e; }
.flow p { font-size: 9pt; line-height: 1.4; margin: 1mm 0 0; }
.metrics { display: flex; gap: 4mm; margin: 5mm 0; }
.metrics > div { flex: 1; padding: 3mm; border: 1px solid #dce4e8; background: #f5f8fa; }
.metrics strong { display: block; font-size: 21pt; color: #173d4e; }
.metrics span { display: block; font-size: 8.5pt; color: #647780; }
.toc a { display: flex; justify-content: space-between; padding: 2.4mm 0; border-bottom: 1px dotted #cbd6dc; color: #20333d; }
.toc { display: grid; grid-template-rows: repeat(10, auto); grid-auto-flow: column; column-gap: 7mm; }
.toc a { gap: 3mm; font-size: 9pt; }
.toc b { color: #557d20; }
#database svg { max-height: 85mm; }
#testing td, #appendix-code td { padding-top: 1.9mm; padding-bottom: 1.9mm; }
#deployment .content { font-size: 9.6pt; line-height: 1.4; }
#deployment table { font-size: 8.5pt; line-height: 1.3; margin: 3mm 0; }
#deployment td { padding: 1.7mm 2.5mm; }
#deployment h3 { margin-top: 3mm; }
#deployment pre, #appendix-code pre { font-size: 8.4pt; line-height: 1.4; }
#presentation .content { font-size: 9.8pt; line-height: 1.4; }
#presentation td { padding-top: 1.9mm; padding-bottom: 1.9mm; }
#presentation li { margin-bottom: 1.5mm; }
.cover { background: linear-gradient(155deg,#f4f8ed 0%,#fff 55%,#edf4f7 100%); }
.cover-top { font-size: 9pt; color: #173d4e; letter-spacing: .13em; border-bottom: 1px solid #c9d5d9; padding-bottom: 4mm; }
.cover-top span { display: block; color: #647780; font-size: 7.5pt; margin-top: 2mm; }
.cover-main { margin-top: 26mm; }
.wordmark { font-size: 57pt; font-weight: 800; color: #173d4e; letter-spacing: .06em; }
.wordmark span { color: #6a8c27; }
.rule { height: 2mm; width: 28mm; background: #88a843; margin: 4mm 0 6mm; }
.tagline { font-size: 10pt; font-weight: bold; letter-spacing: .19em; color: #647780; }
.cover h1 { font-size: 28pt; border: none; margin: 10mm 0 5mm; padding: 0; }
.cover-subtitle { font-size: 12pt; max-width: 150mm; line-height: 1.6; color: #526772; }
.cover-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 13mm; padding-top: 6mm; border-top: 1px solid #c9d5d9; }
.cover-grid small { display: block; font-size: 7.5pt; color: #647780; letter-spacing: .08em; }
.cover-grid strong { display: block; font-size: 10pt; margin-top: 1mm; color: #173d4e; }
.cover-note { font-size: 9pt; color: #647780; margin-top: 12mm; }
@media print { body { background: white; print-color-adjust: exact; -webkit-print-color-adjust: exact; } .page { margin: 0; } }
`

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VYQORA — Project Development Report</title><style>${css}</style></head><body>${pages.map((page, i) => `<section class="page${page.cover ? " cover" : ""}" id="${page.id}">${page.cover ? "" : `<header class="running"><span>VYQORA · DEVELOPMENT REPORT</span><span>6 DECEMBER 2026</span></header>`}<div class="content">${page.cover ? "" : `<p class="eyebrow">${page.label}</p><h1>${page.title}</h1>`}${page.body}</div><footer class="footer"><span>${page.cover ? "DEVELOPMENT SNAPSHOT" : "FITNESS MARKETPLACE & WELLNESS COMPANION"}</span><span>${i + 1} / ${pages.length}</span></footer></section>`).join("")}<script>
  const measurements = [...document.querySelectorAll('.page')].map((page, i) => {
    const content = page.querySelector('.content').getBoundingClientRect();
    const footer = page.querySelector('.footer').getBoundingClientRect();
    return { page: i + 1, title: page.id, clearance: Math.round(footer.top - content.bottom), overflow: content.bottom > footer.top - 12 };
  });
  document.body.dataset.layout = JSON.stringify(measurements);
  document.body.dataset.pages = String(measurements.length);
  const previewPage = Number(new URLSearchParams(location.search).get('page'));
  if (previewPage) [...document.querySelectorAll('.page')].forEach((page, index) => { if(index + 1 !== previewPage) page.style.display = 'none'; });
</script></body></html>`

writeFileSync(resolve(output, "VYQORA-Development-Report.html"), html)
console.log(JSON.stringify({ pages: pages.length, words: html.replace(/<[^>]*>/g, " ").split(/\s+/).length, html: resolve(output, "VYQORA-Development-Report.html") }))
