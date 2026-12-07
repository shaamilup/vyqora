import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const output = resolve("reports")
mkdirSync(output, { recursive: true })
const p = (...texts) => texts.map((text) => `<p>${text}</p>`).join("")
const h = (number, title) => `<h2 id="s-${number.replaceAll(".", "-")}">${number} ${title}</h2>`
const sub = (number, title) => `<h3 id="s-${number.replaceAll(".", "-")}">${number} ${title}</h3>`
const points = (items) => `<ol>${items.map(([title, text]) => `<li><strong>${title}:</strong> ${text}</li>`).join("")}</ol>`
const table = (headers, rows) => `<table><thead><tr>${headers.map((cell) => `<th>${cell}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`
const chapter = (number, title) => `<div class="chapter"><p>CHAPTER ${number}</p><h1>${title}</h1></div>`

const pages = [
  {
    id: "introduction", chapter: "Introduction",
    body: chapter(1, "INTRODUCTION") + p(
      "VYQORA is a web-based fitness marketplace and wellness companion that brings product discovery, seller management, and personal wellness activities into a common platform. The project is intended for consumers who want to purchase fitness-related products and maintain basic wellness records, sellers who want to manage a storefront, and administrators who supervise platform activity. Its guiding idea is expressed through the theme ‘Shop. Train. Evolve.’",
      "Fitness-related activities often involve several independent tasks. A user may search for exercise equipment, organize a workout routine, record daily water intake, and look for meal ideas using different applications or informal notes. Sellers face another set of tasks, including organizing products, updating prices and stock, and responding to customer orders. Handling these activities separately can make information difficult to follow and increase repeated work.",
      "The project addresses this situation through three role-specific experiences. Consumers receive a personal dashboard, shop-based product browsing, a shopping cart, order history, wellness tools, and account settings. Sellers receive a dashboard for business summaries, category and product management, and fulfillment controls. Administrators receive interfaces for users, sellers, catalog moderation, orders, reports, and support requests. Each experience presents information and actions relevant to its role.",
      "VYQORA uses Next.js and React for the web application, TypeScript for structured development, and Supabase for authentication, database records, and image storage. The interface uses Tailwind CSS and shadcn/ui components to support a consistent appearance and interaction pattern. A fitness-chat feature can use configured external AI providers or a local fallback response mechanism.",
      "The purpose of this synopsis is to introduce the project, examine the system it proposes, and identify its requirements. The discussion is restricted to Introduction, System Analysis, and Requirement Specifications. It explains what the system is intended to achieve, how its responsibilities are divided, and the technical resources required to develop and operate the present application."
    ),
  },
  {
    id: "problem", chapter: "Introduction",
    body: h("1.1", "PROBLEM DEFINITION") + p(
      "The central problem is the absence of a single, clearly organized workflow connecting fitness-product shopping with basic personal wellness activities and seller operations. When shopping, habit records, and communication are handled in separate places, users must repeatedly switch between services and maintain their own understanding of progress. For a small seller, disconnected catalog and order information can also create avoidable administrative work.",
      "For consumers, an unstructured product list makes it difficult to understand which seller is offering a product and how that seller organizes its catalog. A consumer needs to select a preferred shop, view its categories, and inspect only the relevant products. After checkout, the consumer also needs a dependable record of what was ordered and the status of each item. A shopping workflow is incomplete if an order can be created but its details cannot subsequently be retrieved by the correct user.",
      "For sellers, the problem includes ownership and control of information. A seller should be able to create and edit its own categories, manage its products, maintain stock, and update the items it must fulfill. Shared categories that every seller depends on can create ambiguity: a change intended for one shop should not reorganize another shop's products. Similarly, a seller must not gain access to another seller's order items merely because both sellers participate in the same consumer checkout.",
      "Personal wellness information introduces a further requirement. Workout plans, meal ideas, water and meal entries, fitness goals, and optional profile details must remain associated with the correct account. They should be easy to maintain without being mixed into public shop data. Image updates and account controls should also be understandable to a nontechnical user, rather than requiring the user to find an image URL or navigate repeated profile shortcuts.",
      "VYQORA therefore requires an integrated but role-separated system. The application must support structured discovery, persistent order records, shop-owned catalog management, personal wellness records, accessible account controls, and an administrative support mechanism. These needs must be addressed through both user-interface design and server/database authorization; an interface that hides a control alone cannot protect the underlying information."
    ),
  },
  {
    id: "objectives", chapter: "Introduction",
    body: h("1.2", "OBJECTIVES") + p("The main objective of VYQORA is to provide a connected fitness marketplace and wellness application while maintaining clear responsibilities for consumers, sellers, and administrators. The specific objectives are as follows:") + points([
      ["Provide role-based access", "Allow consumers, sellers, and administrators to enter their appropriate application experience and access only the operations permitted for their account."],
      ["Organize product discovery", "Provide a Shop → Category → Products browsing flow so that consumers can choose a seller and explore a relevant part of its catalog before selecting an item."],
      ["Support consumer ordering", "Allow consumers to maintain a cart, submit delivery details, place an order, and view the resulting order and item statuses."],
      ["Enable seller self-management", "Allow sellers to create, edit, and remove their own categories, maintain product information and images, update stock, and manage visibility and fulfillment."],
      ["Maintain personal wellness records", "Provide practical tools for workout plans, meal ideas, hydration and meal logging, and fitness goals within the consumer account."],
      ["Offer general fitness assistance", "Provide a fitness-focused chat interface with input checks, safety-oriented instructions, optional AI-provider integration, and fallback responses."],
      ["Simplify account interaction", "Use an avatar menu for account actions and a picture-editing dialog that supports image selection, preview, replacement, and removal independently of the other profile fields."],
      ["Provide oversight and support", "Give administrators the means to review users, shops, products, orders, and reports, while letting consumers and sellers submit support requests."],
      ["Protect ownership of information", "Use authenticated server operations, validation, database relationships, and access policies so that ownership is enforced beyond the interface."],
    ]) + p("Together, these objectives define a manageable application scope. The project aims to support everyday shopping and record-keeping activities; it does not present general fitness guidance as medical diagnosis or treatment."),
  },
  {
    id: "scope", chapter: "Introduction",
    body: h("1.3", "SCOPE") + p(
      "The scope of VYQORA covers a responsive web application with public entry pages and three authenticated user roles. The public experience includes a welcome screen, registration, login, password-recovery pages, and informational Terms of Service and Privacy Policy pages. Consumers and sellers enter different application areas after authentication, while administrators use a separate management experience.",
      "The consumer scope includes a dashboard showing personal summaries, a directory of active shops, category-based product browsing, product details, cart operations, checkout using a delivery address and notes, and order history. Wellness functions include manually maintained workout plans, meal ideas, hydration and meal records, and goals. Optional profile fields include date of birth, calculated age, gender, height, weight, fitness goal, activity level, food preferences, and allergies.",
      "The seller scope includes storefront information, independent category management, product creation and editing, prices, stock, product images, listing visibility, and fulfillment updates. The home page summarizes catalog and order activity. Sellers work with the categories and products owned by their shop. Removing a category preserves its products by leaving them uncategorized rather than deleting them.",
      "The administrator scope includes user and seller management, product moderation, category/template management, order oversight, report processing, and account settings. Help & Support is available to consumers and sellers through the avatar menu and submits requests to the administrator's report workflow. Display images use Supabase Storage, and profile pictures are updated through a dedicated selection dialog.",
      "The present scope excludes online payment collection, automatic courier tracking, native mobile applications, wearable-device synchronization, and clinical health recommendations. Order status refers to information maintained within VYQORA, not a connection to a delivery company. External AI responses depend on configured providers; the application also includes a local fallback. These boundaries keep the synopsis aligned with the current project rather than describing unimplemented capabilities."
    ),
  },
  {
    id: "existing", chapter: "System Analysis",
    body: chapter(2, "SYSTEM ANALYSIS") + p("System analysis identifies the activities to be supported, the users responsible for them, and the limitations of the approach being replaced. For VYQORA, this analysis considers a fragmented arrangement in which shopping, seller administration, and personal wellness records are handled separately. It then examines how an integrated role-based application can address those limitations.") + h("2.1", "EXISTING SYSTEM") + p(
      "In the existing approach considered for this project, a consumer uses a shopping service to find fitness products and separate tools, notes, or spreadsheets to maintain workouts, meals, hydration, and goals. Product discovery and wellness tracking are therefore not part of a common account workflow. Users must remember where information is stored and move between unrelated interfaces to complete related activities.",
      "A small seller may maintain product details, stock information, customer messages, and order updates through different tools. When these records are disconnected, a change in one place may not be reflected elsewhere. Categorization can also be inconsistent, especially when the seller cannot independently organize the catalog shown to its customers.",
      "Support and oversight may be handled through informal communication or by checking records in several systems. This makes it harder to connect a user inquiry with the corresponding order, product, or account. The responsibilities of consumers, sellers, and administrators may also be less clearly reflected in the available interfaces.",
      "This description is a conceptual baseline for comparison. It does not claim that every existing commercial platform has these limitations, and it is not presented as the result of a formal competitor survey. Its purpose is to identify the combination of activities that VYQORA is designed to bring together."
    ),
  },
  {
    id: "disadvantages", chapter: "System Analysis",
    body: h("2.2", "DISADVANTAGES") + p("The fragmented existing approach creates the following limitations for the users and activities considered in this project:") + points([
      ["Scattered information", "Product selections, order details, fitness goals, and daily records may be stored in different places. Users must repeatedly search or switch applications to obtain a complete view of their activity."],
      ["Repeated administrative work", "When catalog, stock, and order records are maintained independently, sellers may enter similar information more than once. Repeated entry increases the opportunity for inconsistent values or missed updates."],
      ["Unclear shopping context", "A general product list may not provide a straightforward shop-first and category-first browsing experience. Consumers can find it harder to stay within a preferred seller's catalog."],
      ["Limited catalog independence", "A category structure shared without clear ownership can make one seller's organization depend on changes made elsewhere. Sellers need control over their own categories without affecting another shop."],
      ["Disconnected order follow-up", "If checkout and fulfillment information are not linked consistently, consumers and sellers may not have an easy way to retrieve the relevant order details and current item status."],
      ["Inconsistent account interaction", "Different controls for similar actions, repeated navigation shortcuts, or image fields requiring URLs can make routine profile changes unnecessarily difficult."],
      ["Unclear access boundaries", "A system that does not clearly connect records to their owners risks exposing irrelevant information or permitting actions outside a user's responsibility. This is especially important when one order contains several sellers."],
      ["Separate support and wellness workflows", "Support inquiries may be difficult to relate to platform records, while wellness information remains outside the shopping account. The user has no single place to manage these related activities."],
    ]) + p("These disadvantages justify a more integrated arrangement. However, integration must not mean that every user can see all information. The proposed system must combine workflows while continuing to separate public catalog data, consumer records, seller responsibilities, and administrative access."),
  },
  {
    id: "proposed", chapter: "System Analysis",
    body: h("2.3", "PROPOSED SYSTEM") + p(
      "VYQORA proposes a common web application with separate consumer, seller, and administrator interfaces. Authentication identifies the user, and the account role determines which pages and operations are available. Public pages provide entry to the application, while protected pages obtain the user's identity before presenting account-specific data.",
      "For consumers, the proposed system provides a personal dashboard and structured marketplace discovery. A consumer chooses an active shop, views categories belonging to that shop, and then selects products from a category. Search and sort controls help narrow the selected catalog. Products can be added to a cart, and checkout creates an order using the delivery address and optional notes. The consumer can later inspect order and item statuses through My Orders.",
      "For sellers, the system provides Seller Studio with catalog and fulfillment summaries. Sellers manage their own shop information, categories, products, prices, images, stock, and listing visibility. Order items retain the responsible seller's identity, allowing each seller to view and update only the items it must fulfill. Shop-owned categories prevent catalog changes in one shop from reorganizing another shop's products.",
      "The wellness component supports workout plans, meal ideas, hydration and meal logging, goals, and a fitness-chat interface. These records remain linked to the consumer account. The chat can use configured AI services for general fitness information and can fall back to a local response mechanism. Optional profile information supports account completeness, without implying that every stored preference is automatically used in every recommendation.",
      "The administrator interface supports platform supervision through user management, shop status controls, catalog moderation, order visibility, and reports. Consumers and sellers can submit Help & Support requests, which become part of the administrator's report workflow. Account settings, policy links, and logout are available through avatar menus rather than repeated profile-page shortcuts.",
      "The proposed system uses a relational database to preserve links between accounts, shops, products, orders, and personal records. Server-side validation and database access rules supplement the interface. Images are selected from the user's device and stored through Supabase, while profile-picture changes are saved independently in a dialog."
    ),
  },
  {
    id: "advantages", chapter: "System Analysis",
    body: h("2.4", "ADVANTAGES") + p("The proposed system provides the following advantages within the defined project scope:") + points([
      ["A connected user experience", "Shopping, order follow-up, wellness records, and account controls are available through one application. This reduces the need to maintain a separate workflow for each activity."],
      ["Clear responsibilities", "Consumers, sellers, and administrators receive interfaces suited to their tasks. Role-based access makes the distinction between shopping, shop operation, and platform supervision explicit."],
      ["Structured product discovery", "The shop-to-category-to-product flow gives consumers a clear browsing context. Sellers can organize categories specifically for their storefront, including an uncategorized group when necessary."],
      ["Independent seller management", "Each seller controls its own categories and products. Ownership rules reduce unintended interaction between different shops and support a multi-seller marketplace."],
      ["Connected order information", "A parent order groups a consumer checkout, while seller-attributed items identify fulfillment responsibilities. Consumers can view the order as a whole, and sellers can work with their own items."],
      ["Simpler image and account controls", "Device file selection and preview are more practical than asking users to supply image URLs. A clickable picture and dedicated dialog make the editing action easier to discover."],
      ["Personal wellness organization", "Workout, meal, hydration, and goal records remain associated with the consumer account. Dashboard summaries help users find their recorded activity without placing these details in the public shop catalog."],
      ["A common support path", "Help & Support requests are recorded within the same platform and can be reviewed through the administrator interface, rather than depending only on informal external communication."],
    ]) + p("These are expected functional and usability benefits of the design. The synopsis does not assign numerical improvements in speed, sales, cost savings, or user satisfaction, because such measurements have not been established for the current project."),
  },
  {
    id: "financial", chapter: "System Analysis",
    body: h("2.5", "FEASIBILITY STUDY") + p("A feasibility study examines whether a project can be developed and operated using the available technology, resources, and practical conditions. For VYQORA, the study considers financial, technical, resource, risk, and social/legal factors. It is a qualitative assessment of the present project scope; no institution-approved budget, measured operating cost, or commercial return is assumed.") + sub("2.5.1", "FINANCIAL FEASIBILITY") + p(
      "The financial feasibility of VYQORA depends primarily on the cost of development resources and the usage of hosted services. The application uses publicly available development tools and established software libraries. A web-based implementation also avoids the need to develop and maintain separate native applications for every mobile operating system within the present scope.",
      "The main potential operating expenses are application hosting, Supabase database and authentication usage, image-storage capacity and transfer, a domain name if required, and optional external AI requests. Costs depend on the selected service plans, user activity, the number and size of uploaded images, database traffic, and AI-request volume. Exact prices should be checked for the chosen deployment rather than fixed in this synopsis.",
      "The use of managed authentication, database access, and storage reduces the amount of infrastructure that must be built and administered directly. Reusable interface components can also reduce repeated development effort. However, managed services do not remove the need for configuration, monitoring, access control, backups, or maintenance.",
      "An academic demonstration can operate with a limited set of accounts, products, and sample records, which keeps resource requirements more manageable than a commercial-scale marketplace. The local fitness-response fallback allows the application to provide a basic chat response without depending entirely on paid external AI requests.",
      "The project is therefore financially reasonable for a controlled academic implementation, provided that service usage is monitored and the chosen plans fit the available budget. A production cost estimate would require expected user numbers, traffic, storage growth, AI usage, and support requirements. Those values have not been supplied, so the report does not claim a specific monthly cost or financial return."
    ),
  },
  {
    id: "technical", chapter: "System Analysis",
    body: sub("2.5.2", "TECHNICAL FEASIBILITY") + p(
      "VYQORA is technically feasible because its requirements can be implemented using established web technologies and managed backend services. Next.js provides routing, server-rendered pages, server-side mutations, and request handlers within one application. React supports reusable interactive components, while TypeScript helps keep component properties and application data consistent during development.",
      "Supabase supplies the authentication, PostgreSQL database, and Storage functions required by the current system. The relational database can represent the main relationships: a seller owns a shop and its products, a consumer places an order, and order items identify the sellers responsible for fulfillment. Foreign keys, database functions, and access policies support these relationships without placing all responsibility in browser code.",
      "The user interface is implemented with Tailwind CSS and shadcn/ui components. These tools support common controls such as dropdown selections, dialogs, avatars, forms, and menus. Reusing a consistent component system is suitable for the project's repeated patterns and avoids building every low-level interaction independently.",
      "Image selection is feasible through browser file inputs, local preview support, and Supabase Storage uploads. The server validates file size, type, and expected signatures before saving a display image. Optional AI assistance is provided through server-side API requests, with a local fallback when a usable external response is unavailable.",
      "The current repository contains these application components and local verification scripts, showing that the selected stack can support the defined development scope. This does not establish production capacity or guarantee that every cloud integration has been configured correctly. A deployment still needs compatible runtime versions, the required SQL migrations, storage policies, environment variables, and verification of any external AI configuration.",
      "Technical feasibility is therefore conditional on maintaining the application and service configuration together. Changes to provider APIs, database policies, or runtime versions should be reviewed before deployment. The chosen stack is appropriate for a browser-based academic project, while larger-scale performance and integration requirements require further assessment."
    ),
  },
  {
    id: "resource", chapter: "System Analysis",
    body: sub("2.5.3", "RESOURCE FEASIBILITY") + p(
      "Resource feasibility considers the people, equipment, services, information, and time needed to carry out the project. VYQORA requires a development computer capable of running the Node.js toolchain, a suitable code editor, a modern browser, network access, and an accessible Supabase project. The optional AI integration additionally requires credentials for a supported provider.",
      "The required development skills include JavaScript and TypeScript programming, React components, Next.js routing and server operations, SQL relationships, authentication, access policies, form validation, and basic interface design. These are related areas within web application development, so the project can be maintained in a common repository rather than requiring separate technology stacks for every major function.",
      "Managed services reduce the need to maintain an independent authentication server, database server, and file-storage service during an academic implementation. Nevertheless, someone must still configure the services, apply migrations, manage credentials securely, and resolve connection or permission problems. Optional AI-provider access should be treated as a service dependency rather than an unlimited resource.",
      "The project also requires suitable demonstration information. Sample consumer and seller accounts, categories, products, images with permission for use, delivery details, and wellness entries are sufficient to demonstrate the defined workflows. Real customer information is not necessary for an academic presentation and should not be used merely to make the demonstration appear complete.",
      "Documentation and development scripts help make the work reproducible. The dependency lockfile identifies the software set, SQL files describe database changes, and setup notes identify required environment variables. A clear division between account roles also helps prepare demonstration scenarios without repeatedly changing the same user's privileges.",
      "Within a controlled academic scope, the necessary resources are practical and obtainable. The synopsis does not assume a particular team size, development duration, or institutional equipment allocation. Any expansion in user volume, support obligations, uploaded content, or external AI usage would require a corresponding review of available resources."
    ),
  },
  {
    id: "risk", chapter: "System Analysis",
    body: sub("2.5.4", "RISK FEASIBILITY") + p("Risk feasibility examines problems that could affect successful development or operation and identifies how they should be managed within the project. The main risks considered for VYQORA are as follows:") + points([
      ["Incorrect data access", "A mistake in role checks or database policies could expose another user's records or permit changes to another shop's catalog. Server authorization, ownership-based queries, restricted database policies, and careful policy review are required."],
      ["Order and stock inconsistency", "Simultaneous ordering or incomplete failure handling can affect stock and order records. Checkout uses a database function to coordinate changes, but additional concurrency assessment is needed before relying on the system at commercial volume."],
      ["Service or network interruption", "Authentication, database, Storage, hosting, and AI functions depend on service availability and connectivity. The interface needs clear failure states, and optional AI calls should retain a fallback path."],
      ["Image and record synchronization", "Uploading a file and updating its database URL are separate service operations. Validation and cleanup reduce unused files, while interrupted operations may still require retry or reconciliation."],
      ["Sensitive information and public images", "Wellness records and delivery information require appropriate access restrictions. Display images use public links, so users should not upload confidential documents or private health records as profile or product pictures."],
      ["Unreliable fitness responses", "Keyword-based checks and external AI output may not handle every request correctly. The chat must remain general guidance, avoid medical claims, and make its limitations clear."],
      ["Unexpected usage and maintenance effort", "High image transfer, AI activity, or database traffic can increase operating requirements. Service usage, configuration changes, and dependency updates need periodic review."],
    ]) + p("These risks do not make the academic project impractical, but they limit the claims that should be made about readiness. A controlled demonstration with suitable sample data is feasible. Broader deployment requires verification of failure handling, access controls, service configuration, and the expected workload."),
  },
  {
    id: "social", chapter: "System Analysis",
    body: sub("2.5.5", "SOCIAL/LEGAL FEASIBILITY") + p(
      "The social feasibility of VYQORA depends on whether consumers, sellers, and administrators can understand the application and use it for the intended activities. Shop-first browsing, recognizable menu labels, a consistent selection component, and a clickable profile picture reduce the number of unfamiliar interactions. Responsive layouts and theme support help the application accommodate different devices and viewing preferences.",
      "The system should avoid implying that users need to provide every optional fitness detail to participate in the marketplace. Information such as date of birth, body measurements, preferences, and allergies should have a clear purpose and remain editable. General wellness guidance should also be presented without promises of a particular fitness outcome or the suggestion that an automated response replaces professional medical care.",
      "Privacy is an important consideration because the application stores account details, delivery information, wellness records, chat messages, and uploaded images. Users should understand which information is private to their account, which details are available to relevant sellers or administrators, and which display images are publicly accessible through their links. External AI processing should be described clearly when it is used.",
      "The project includes Terms of Service and Privacy Policy pages to communicate the present behavior of the application. These pages describe account use, marketplace responsibilities, image visibility, optional AI processing, support, and consumer account deletion. Their existence is a communication measure; it is not proof that the application has completed a formal legal or regulatory assessment.",
      "Users and sellers should have permission to use the images, product descriptions, and other content they upload. Sellers must provide accurate product and fulfillment information. Support requests and product reporting provide a way to raise concerns within the platform, while administrator tools support moderation of accounts and listings.",
      "The legal requirements applicable to a real deployment depend on the operating location, users, business arrangements, and services involved. These factors should be reviewed before wider use. For the academic scope, the system should use authorized demonstration content, avoid exposing real personal information, and explain the limitations of the current marketplace and fitness features."
    ),
  },
  {
    id: "requirements", chapter: "Requirement Specifications",
    body: chapter(3, "REQUIREMENT SPECIFICATIONS") + p("Requirement specifications identify the hardware and software needed for the project. The hardware values below are practical planning recommendations for development and demonstration, not measured minimum requirements or performance benchmarks.") + h("3.1", "HARDWARE SPECIFICATION") + table(["Component", "Recommended development / demonstration provision"], [
      ["Processor", "Modern 64-bit dual-core processor or better"],
      ["Memory", "8 GB RAM; additional memory is helpful when running the editor, browser, and build tools together"],
      ["Storage", "Approximately 10 GB free space for the workspace, dependencies, and build files; hosted image capacity is separate"],
      ["Display and input", "Laptop/desktop display with keyboard and pointing device; a phone or mobile browser for responsive-layout checks"],
      ["Connectivity", "Reliable internet access for dependency installation and Supabase/optional AI services"],
    ]) + h("3.2", "SOFTWARE SPECIFICATION") + table(["Software / service", "Project requirement"], [
      ["Operating environment", "An operating system supported by the selected Node.js release; the reviewed development environment is Windows"],
      ["Runtime and package manager", "Node.js and npm; Node.js 22 supports the current TypeScript-stripping test commands"],
      ["Web framework and UI", "Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4, shadcn/ui and Radix"],
      ["Backend services", "Supabase Auth, PostgreSQL database, and Supabase Storage with the required migrations and policies"],
      ["Development utilities", "A suitable code editor, Git, ESLint, Prettier, and a modern browser"],
      ["Optional integration", "Supported Gemini and/or OpenAI API configuration for external fitness-chat responses"],
    ]),
  },
  {
    id: "frontend", chapter: "Requirement Specifications",
    body: h("3.3", "SOFTWARE DESCRIPTION") + p("The software used in VYQORA can be described through its frontend, backend, and database responsibilities. These responsibilities are connected within the application, but they serve different purposes. The frontend presents information and accepts input, the backend validates and authorizes operations, and the database stores related records and enforces selected integrity and access rules.") + sub("3.3.1", "FRONTEND") + p(
      "The frontend is implemented with React and Next.js App Router. It includes public entry pages, consumer pages, Seller Studio, and administrator management interfaces. Reusable components are used for repeated interface elements, while role-specific layouts provide the navigation and surrounding page structure appropriate for the authenticated user.",
      "Next.js Server Components are used for pages that retrieve and display protected information. Client components are introduced where browser interaction is required, such as form state, filters, file previews, dropdown menus, and dialogs. This approach keeps interactive behavior close to the component that needs it rather than making every page depend on client-side state.",
      "Tailwind CSS provides layout, spacing, responsiveness, and theme-related styles. Semantic color tokens support light and dark themes, and logical directional utilities are used where appropriate. shadcn/ui components, built on Radix primitives, provide controls such as Select, Dialog, Dropdown Menu, Avatar, Button, Card, and form inputs. Lucide icons and toast notifications support recognizable actions and feedback.",
      "The consumer interface emphasizes a personal dashboard and a structured shop-to-category-to-product flow. The seller interface emphasizes catalog and fulfillment operations. Both provide an avatar menu for account-related actions. On a profile page, clicking the current picture opens a selection dialog with preview, removal, Save, and Cancel controls. Product images remain part of the product-editing form.",
      "Frontend validation, loading indicators, empty states, and error messages help users understand what is happening. However, browser checks do not replace server authorization or database policies. Every important operation must still be validated and associated with the correct authenticated account before information is saved."
    ),
  },
  {
    id: "backend", chapter: "Requirement Specifications",
    body: sub("3.3.2", "BACKEND") + p(
      "The backend is implemented within the Next.js application using server-side functions, Server Actions, and route handlers. It is responsible for authenticating users, checking their role and account status, validating submitted information, communicating with Supabase, and coordinating changes that must be reflected in the interface.",
      "Supabase Auth manages sign-in credentials and sessions. The application retrieves the verified user and its profile, then uses the account role to control access. Protected layouts and the request proxy help manage authenticated page access, while individual server operations repeat the required checks. A client-supplied account identifier is not used as a substitute for the authenticated identity.",
      "Server Actions support consumer cart and wellness operations, profile updates, seller products and categories, fulfillment changes, support requests, and administrator management. Zod is used for structured validation of important form inputs. After a successful mutation, the relevant application paths are revalidated so that updated records can be displayed.",
      "Checkout uses a PostgreSQL function called through the Supabase API. The function checks the active consumer and delivery information, validates cart products and stock, creates the order and seller-attributed items, decreases stock, and clears the cart. Database triggers maintain related information, including the parent order status when item statuses are changed.",
      "Image handling validates file size, MIME type, and expected file signatures before uploading to Supabase Storage. New images use randomly generated filenames inside the authenticated user's folder. A dedicated profile-picture action changes only the appropriate image field. Cleanup handles previous owned images and newly uploaded files when a database update fails.",
      "The fitness-chat route validates consumer requests and applies local topic/safety checks. It can contact configured external AI providers from the server and use a local fallback when no usable external response is available. Environment variables hold service credentials. Provider availability and the limits of general fitness guidance remain considerations for the running application."
    ),
  },
  {
    id: "database", chapter: "Requirement Specifications",
    body: sub("3.3.3", "DATABASE") + p(
      "VYQORA uses PostgreSQL through Supabase as its relational database. The database stores application information while Supabase Auth manages user identities and Supabase Storage holds uploaded image files. Application records use identifiers and foreign-key relationships to connect information to the account, shop, order, or conversation to which it belongs.",
      "The profiles table stores common account information, including role, status, contact details, and profile preferences. seller_profiles stores storefront information for seller accounts. The categories and products tables represent shop organization and saleable items. Seller-owned categories allow each shop to manage its own grouping, while product-category ownership is checked before an assignment is accepted.",
      "The cart_items table stores a consumer's pending selection. An orders row represents a consumer checkout, and order_items contains the individual products and responsible sellers. This separation allows a single checkout to contain several sellers while keeping their fulfillment responsibilities distinct. Product names and unit prices are recorded in the order items so that the order represents the selected transaction information.",
      "Personal wellness data is stored in workout_plans, meal_ideas, tracker_entries, and fitness_goals. Chat conversations and messages are represented by chat_sessions and chat_messages. reports stores support requests and reports, while admin_activity_logs records selected administrator actions. The separation reflects different purposes and record lifecycles.",
      "Foreign keys, supported-status checks, numeric constraints, database functions, and triggers support data integrity. Row Level Security determines the records that authenticated callers can read or change. Ownership checks use the authenticated user identity, and selected security-definer helpers support order visibility without circular policy lookups. Public display-image access is handled separately from private application records.",
      "SQL migration files define the schema and subsequent changes, including order visibility, consumer deletion, seller category ownership, and image-storage configuration. These migrations must be applied to the selected Supabase project in the correct order. The database therefore provides persistent storage and an additional authorization layer, rather than serving only as a collection of values displayed by the interface."
    ),
  },
]

const toc = [
  ["CHAPTER 1  INTRODUCTION", 1, 0, "introduction"],
  ["1.1  PROBLEM DEFINITION", 2, 1, "problem"],
  ["1.2  OBJECTIVES", 3, 1, "objectives"],
  ["1.3  SCOPE", 4, 1, "scope"],
  ["CHAPTER 2  SYSTEM ANALYSIS", 5, 0, "existing"],
  ["2.1  EXISTING SYSTEM", 5, 1, "existing"],
  ["2.2  DISADVANTAGES", 6, 1, "disadvantages"],
  ["2.3  PROPOSED SYSTEM", 7, 1, "proposed"],
  ["2.4  ADVANTAGES", 8, 1, "advantages"],
  ["2.5  FEASIBILITY STUDY", 9, 1, "financial"],
  ["2.5.1  FINANCIAL FEASIBILITY", 9, 2, "financial"],
  ["2.5.2  TECHNICAL FEASIBILITY", 10, 2, "technical"],
  ["2.5.3  RESOURCE FEASIBILITY", 11, 2, "resource"],
  ["2.5.4  RISK FEASIBILITY", 12, 2, "risk"],
  ["2.5.5  SOCIAL/LEGAL FEASIBILITY", 13, 2, "social"],
  ["CHAPTER 3  REQUIREMENT SPECIFICATIONS", 14, 0, "requirements"],
  ["3.1  HARDWARE SPECIFICATION", 14, 1, "requirements"],
  ["3.2  SOFTWARE SPECIFICATION", 14, 1, "requirements"],
  ["3.3  SOFTWARE DESCRIPTION", 15, 1, "frontend"],
  ["3.3.1  FRONTEND", 15, 2, "frontend"],
  ["3.3.2  BACKEND", 16, 2, "backend"],
  ["3.3.3  DATABASE", 17, 2, "database"],
]

const css = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; color: #111; background: #ececec; font: 12pt/1.5 "Times New Roman", Times, serif; }
.page { position: relative; width: 210mm; height: 297mm; margin: 12px auto; padding: 25mm 25mm 23mm 30mm; background: white; break-after: page; page-break-after: always; }
.page:last-child { break-after: auto; page-break-after: auto; }
.content { display: flow-root; }
.running { position: absolute; top: 12mm; left: 30mm; right: 25mm; border-bottom: .6pt solid #555; padding-bottom: 2mm; display: flex; justify-content: space-between; font-size: 9pt; }
.footer { position: absolute; bottom: 12mm; left: 30mm; right: 25mm; text-align: center; font-size: 10pt; border-top: .6pt solid #555; padding-top: 2mm; }
.chapter { text-align: center; margin: 0 0 8mm; }
.chapter p { margin: 0 0 3mm; text-indent: 0; text-align: center; font-weight: bold; font-size: 14pt; }
h1 { font-size: 16pt; line-height: 1.35; margin: 0; }
h2 { font-size: 13pt; line-height: 1.35; margin: 0 0 5mm; }
h3 { font-size: 12pt; line-height: 1.35; margin: 0 0 5mm; }
p { text-align: justify; margin: 0 0 4mm; }
h2:not(:first-child), h3:not(:first-child) { margin-top: 6mm; }
ol { margin: 3mm 0 4mm; padding-left: 6mm; }
li { text-align: justify; padding-left: 1mm; margin-bottom: 3mm; }
table { width: 100%; border-collapse: collapse; font-size: 10.5pt; line-height: 1.3; margin: 3mm 0 4mm; }
th, td { border: .6pt solid #666; text-align: left; vertical-align: top; padding: 2mm 2.5mm; }
th { font-weight: bold; background: #f2f2f2; }
td:first-child { width: 31%; }
.cover .content { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.cover h1 { font-size: 27pt; letter-spacing: .08em; }
.cover .subtitle { font-size: 16pt; line-height: 1.5; text-align: center; margin: 8mm 0 15mm; }
.cover .report-label { text-align: center; font-size: 17pt; font-weight: bold; margin: 0 0 5mm; }
.cover .chapters { text-align: center; line-height: 1.9; margin: 5mm 0; }
.cover .line { width: 42mm; border-top: 1pt solid black; margin: 7mm 0; }
.toc h1 { text-align: center; margin: 0 0 10mm; }
.toc-row { display: flex; align-items: baseline; gap: 2mm; line-height: 1.35; margin: 0 0 3.4mm; color: black; text-decoration: none; font-size: 11pt; }
.toc-row .dots { flex: 1; border-bottom: 1pt dotted #555; min-width: 4mm; }
.toc-row .num { min-width: 5mm; text-align: right; }
.toc-row.level-0 { font-weight: bold; margin-top: 5mm; }
.toc-row.level-1 { padding-left: 3mm; }
.toc-row.level-2 { padding-left: 8mm; }
#requirements p { font-size: 11pt; line-height: 1.4; }
#requirements h2 { margin-bottom: 3mm; margin-top: 4mm; }
#requirements .chapter { margin-bottom: 5mm; }
#objectives li, #advantages li, #disadvantages li, #risk li { margin-bottom: 2.5mm; }
@media print { body { background: white; print-color-adjust: exact; -webkit-print-color-adjust: exact; } .page { margin: 0; } }
`

const cover = `<section class="page cover" id="cover"><div class="content"><h1>VYQORA</h1><p class="subtitle">A Fitness Marketplace<br>and Wellness Companion</p><div class="line"></div><p class="report-label">PROJECT SYNOPSIS</p><p class="chapters">Mohammed Shamil U P<br>Abhinav M<br>Mohammed Sinan P T V<br>Hafees</p></div></section>`
const contents = `<section class="page toc" id="contents"><div class="content"><h1>CONTENTS</h1>${toc.map(([text, number, level, id]) => `<a class="toc-row level-${level}" href="#${id}"><span>${text}</span><span class="dots"></span><span class="num">${number}</span></a>`).join("")}</div><footer class="footer">i</footer></section>`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VYQORA — College Synopsis — Chapters 1–3</title><style>${css}</style></head><body>${cover}${contents}${pages.map((page, i) => `<section class="page" id="${page.id}"><header class="running"><span>VYQORA</span><span>${page.chapter}</span></header><div class="content">${page.body}</div><footer class="footer">${i + 1}</footer></section>`).join("")}<script>
const pages = [...document.querySelectorAll('.page')];
const measurements = pages.map((page, i) => {
  const content = page.querySelector('.content').getBoundingClientRect();
  const footer = page.querySelector('.footer')?.getBoundingClientRect();
  return { page: i + 1, id: page.id, clearance: footer ? Math.round(footer.top - content.bottom) : 0, overflow: footer ? content.bottom > footer.top - 12 : false };
});
document.body.dataset.layout = JSON.stringify(measurements);
const preview = Number(new URLSearchParams(location.search).get('page'));
if (preview) pages.forEach((page, i) => { if (i + 1 !== preview) page.style.display = 'none'; });
</script></body></html>`

writeFileSync(resolve(output, "VYQORA-College-Synopsis.html"), html)
console.log(JSON.stringify({ pages: pages.length + 2, chapters: 3, contentPages: pages.length, html: resolve(output, "VYQORA-College-Synopsis.html") }))
