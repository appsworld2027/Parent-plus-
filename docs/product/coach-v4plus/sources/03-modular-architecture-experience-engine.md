# **Coach Plus V4 — Personalised product and modular architecture**

I believe we should make a fundamental architectural decision at this stage, before adding more features to Coach Plus.

**Build one coaching platform with a dynamic experience engine, rather than building a separate application for every type of coach.**

A drawing tutor, phonetics teacher, gymnastics coach, football coach and music teacher should all feel that Coach Plus was specifically designed for their profession. Underneath, however, they should be using the same reliable product, database, functionality and engineering infrastructure.

This distinction will determine whether Coach Plus remains sustainable when we have 50 different coaching disciplines, hundreds of features and thousands of coaches.

## **1. The proposed product model**

[Video Super Agent – AI Video Scripts & Storyboards | Alici.AI](https://images.openai.com/static-rsc-4/LGk7-oQMBEmKipAlgMcvOdC6_98FfFg4gK6dfn-Tbo_t75ayyeBF1oRQ0X-SFF3Ly0sOzXyqwBXw7Ay2hSNjRzFGpTCbQmsVPzk1J6VlFeCty22TCZsH-CjqpbdXECcXRXrSX1pgCJzt0EG9ADQYuRNjbYCk-gwtHaq6nGw3OdQ?purpose=inline)

**Drawing**

Creativity-led experience

[Quais são os Passos Suaves para Ensinar a Junção de Sons Passo a Passo e Ajudar as Crianças a se Tornarem Leitoras? - Giggle Academy Blog](https://images.openai.com/static-rsc-4/58WEoz9TpX_wZWKjAttkbuLfaB_9gSvKyD4ijT8IpndcMKjqSbmeBt7Hez7Gl42i7FhYtUzw5bOOwElWVUyMSTHikphTAW4d9Se3Q2YElqthWAKA8fx5TtREikVArSVi3vxGslJQ67VgxALDQ41SLKkMmwQ7Ll8Izir0fuOLxxY?purpose=inline)

**Phonetics**

Language-led experience

[君のために垢抜けたんだ。 - zeta](https://images.openai.com/static-rsc-4/NDNyMCE6w5SwV01-mnP9OHZ8gDQ2WRjCTMNiv-mHHNlQqfVlEsR-OePdPG5FroFzpaXmnNxLAzTiivZEgtPpqFk6C874N6sd9RepLzS3nh_rukh7iEDYjSsFlwUFdQNQfIBdVTR-_PjRaEycxaSP24-kqK0l3g0nNeKLWFaE2Xo?purpose=inline)

**Gymnastics**

Movement-led experience

## **Dynamic Experience Engine**

Personalisation · Themes · Content · Recommendations · Journey orchestration

## **Common Coach Plus platform**

Classes

Students

Attendance

Feedback

Fees

Coaching page

Teaching tools

Insights

Sharing

**Common data and infrastructure**

Authentication · Database · Storage · Security · APIs

The illustrations above represent the visual direction. They are not additional approved designs.

There are three distinct parts to this model:

| Product layer          | Purpose                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Functional layer**   | What a coach can do: create batches, record attendance, provide feedback, collect fees.                                    |
| **Experience layer**   | How the coach experiences the product: design, personalisation, discovery, teaching inspiration and professional identity. |
| **Intelligence layer** | How the app decides what is relevant, what to recommend and when to surface it.                                            |

These layers should work together but should not be tightly dependent on each other's implementation.

## **2. How this fits into the existing V4**

I inspected the available V4 prototype source, particularly its Today screen logic.

V4 already has important operational capabilities, including role-based visibility, batch and class handling, attendance, feedback, fees, parent approvals, messages, trials and outstanding-action queues.

Its existing Today screen is primarily an **operations dashboard**. It shows metrics, the next class, pending tasks and today's classes. The prototype uses a shared state object and JavaScript view functions to compose these screens.

We should not throw away that thinking.

Instead, we should evolve it.

| Existing V4                           | Proposed evolution                                              |
| ------------------------------------- | --------------------------------------------------------------- |
| Next-class card                       | Personalised next-class experience with suggested teaching plan |
| Today's classes                       | Retain existing operational functionality                       |
| Needs you queue                       | Context-aware, prioritised action centre                        |
| Fees, attendance and feedback metrics | Smart coaching insights                                         |
| Empty workspace                       | First-value and activation experience                           |
| Coach profile                         | Personal identity engine                                        |
| Fixed Today layout                    | Dynamic, context-driven content composition                     |
| Standard theme                        | Discipline-specific visual identity using V4 foundations        |

**The existing V4 defines much of what the product does. The new architecture will transform how the product delivers that functionality.**

The goal is an incremental evolution, not an unnecessary rebuild of working features.

The existing V4 Today implementation provides a useful baseline for this transition.&#x20;

Coach Plus prototype v4.html



## **3. Modularise the entire product into six areas**

I would organise Coach Plus into the following product domains. A domain is a distinct area of responsibility, with its own functionality, rules and data ownership.

## **01**

## **Core Coaching**

The everyday work of a coach

Batches & classes

Students & enrolments

Attendance

Fees

Feedback

Parent communication

## **02**

## **Personalised Experience**

How the product feels to each coach

Dynamic Today screen

Persona & preferences

Theme engine

Avatar system

Discovery cards

Activation journey

## **03**

## **Teaching Intelligence**

Helping coaches improve their teaching

Session planner

Try this today

Monthly roadmaps

Activity library

Assessment frameworks

Feedback assistance

## **04**

## **Coaching Identity**

Helping coaches establish their own identity

Personal webpage

Digital visiting card

WhatsApp identity

Programme brochure

Shareable creatives

QR codes

## **05**

## **Coaching Insights**

Helping coaches understand and grow

Business at a glance

Schedule intelligence

Growth opportunities

Revenue simulator

Operational insights

Progress milestones

## **06**

## **Platform Foundation**

Capabilities shared across the product

Authentication

Permissions

Database access

Notifications

Analytics

Configuration & security

These are logical product domains, not six separately deployed applications.

For example, Teaching Intelligence should be able to read the next class from Core Coaching through a defined interface. But it should not independently modify the coach's class schedule.

This separation allows us to continuously experiment with experience-led features without destabilising important operational features such as attendance or fees.

## **4. The most important component — Dynamic Experience Engine**

Today we are designing three different Today screens. Tomorrow we could have 50 coaching professions and multiple types of coaches within each profession.

We cannot create and maintain separate hardcoded screens for every combination.

Instead, we should build a **Dynamic Experience Engine**.

### **What does it understand?**

| Personalisation dimension | Examples                                          |
| ------------------------- | ------------------------------------------------- |
| Profession                | Drawing, phonetics, gymnastics, music             |
| Coaching model            | Independent tutor, academy owner, employed coach  |
| Lifecycle                 | Newly onboarded, active, established, returning   |
| Current context           | Next class, time of day, upcoming sessions        |
| Teaching context          | Student age group, skill level, batch duration    |
| Behaviour                 | Frequently accessed features, saved activities    |
| Preferences               | Avatar, visual theme, language, content interests |
| Operational context       | Pending attendance, feedback, enquiries           |

The engine should distinguish declared information, observed behaviour and inferred preferences.

We should never assume, for instance, that a female coach prefers pink or that a male coach is primarily interested in business growth.

### **How the engine works**

Coach profile

Class & schedule data

App usage & preferences

**Coach Context Builder**

Understands the current situation

### **Experience decision engine**

Eligibility rules

Content relevance

Priority & ranking

Frequency control

**Experience composer**

Selects the right sections, order, theme and content

### **Personalised Today screen**

Personalised hero

Your next class

Try something new

Discover your roadmap

Your coaching identity

This is conceptually similar to a discovery-led consumer application. The product has a collection of experiences available, and an intelligence layer determines which ones are most useful at a particular moment.

## **5. How dynamic the application can become**

Below is an interactive illustration of how one common experience engine could produce different home experiences based on coach profession and stage of usage.

Coach profession

DrawingPhoneticsGymnasticsMusic

Coach lifecycle

Just created first batch

Regularly conducting classes

Established coach

## **coachplus.**

Hi Ananya

# **Little strokes.**

# **Big imagination.**

Your classes are ready

NEXT CLASS · MONDAY, 4 PM

### **Shapes to characters**

Peek at your suggested plan

TRY THIS TODAY

### **One circle, five creations**

A little inspiration for your next class.

## **A month of creativity awaits**

Explore your suggested four-week plan.

Your own coaching page

Made for you to share

Today

Classes

Feedback

Profile

Architecture demonstration with sample content. The approved high-fidelity Figma designs remain the visual reference.

This is not merely about changing the colour or avatar. It is about changing the content, priorities and value proposition based on the coach's context.

The core navigation and important functional capabilities should remain predictable.

# **Technical Architecture**

## **6. Which software architecture should we use?**

My recommendation is a **domain-driven modular monolith with a configuration-driven experience layer**.

In simple terms, we maintain one application with strongly separated internal modules. Each module has a defined responsibility and communicates through approved interfaces.

We do not need to build dozens of independent microservices at this stage.

| Architectural approach                            | Suitability for Coach Plus                                                  |
| ------------------------------------------------- | --------------------------------------------------------------------------- |
| Single application with everything interconnected | Fast initially, increasingly difficult to maintain                          |
| **Modular monolith**                              | Best balance of development speed, maintainability and operating cost       |
| Microservices                                     | Potential future option when individual modules require independent scaling |
| Fully AI-generated UI                             | Too unpredictable for important operational journeys                        |

Modular architecture with well-defined domain boundaries is an established approach to reducing dependencies between engineering teams and product capabilities.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://martinfowler.com\&sz=32)

martinfowler.com+2



Assuming our existing production code uses React, TypeScript and Supabase, I would retain that technology foundation rather than introduce another technology stack solely for personalisation. That stack assumption must be verified against the repository.

## **7. The complete system architecture**

USER-FACING APPLICATIONS

Coach Plus

Parent Plus

Public coach page

FRONTEND ARCHITECTURE

**App shell & journey wrappers**

Navigation · Theme · Access · Error boundaries

**Design system & component registry**

Reusable UI · Cards · Typography · Avatars

**Feature hooks**

Data fetching · UI state · Mutations · Cache

**API & application boundary**

Validation · Authentication · Authorisation · Typed contracts

APPLICATION SERVICES

Coaching service

Experience service

Teaching service

Identity service

Insights service

Communication service

#### **Domain logic & orchestration pipelines**

Business rules · Recommendations · Events · Publishing

DATA ACCESS & INFRASTRUCTURE

Repositories

External adapters

Background jobs

Cache & telemetry

PostgreSQL

Auth & storage

External providers

The Coach Plus app, Parent Plus app and public coach webpages can use common underlying domain capabilities, but each must have its own appropriate access boundaries.

## **8. How Hooks, APIs, Services, Pipelines and Wrappers work together**

These terms are extremely useful, provided we give each one a clear responsibility.

Let's take the example of the **Next Class card** from our approved design.

**UI Component**

NextClassCard

Displays the next class, suggested theme and CTA.

**Hook**

useNextClass()

Fetches the data and manages loading, refresh and error states.

**API**

GET /coach/next-class

Defines how the frontend requests the information.

**Service Layer**

NextClassService

Coordinates schedule, permissions and teaching recommendations.

**Domain Logic**

findNextEligibleSession()

Applies the actual business rules for selecting the next class.

**Repository**

ClassRepository

Retrieves the required class data from the database.

**Database**

classes / batches

Stores authoritative class information.

### **Technical terminology explained**

| Concept           | What it means                                          | Coach Plus example                      |
| ----------------- | ------------------------------------------------------ | --------------------------------------- |
| **Component**     | Reusable visual building block                         | Next-class card                         |
| **Hook**          | Reusable React UI and state logic                      | `useNextClass()`                        |
| **API**           | Defined contract for communicating across a boundary   | Request upcoming classes                |
| **Service**       | Coordinates a product use case                         | Create a batch and prepare its schedule |
| **Pipeline**      | Ordered processing stages                              | Generate coaching identity assets       |
| **Wrapper**       | Surrounds a component or feature with common behaviour | Authentication or theme wrapper         |
| **Provider**      | Makes shared context available to components           | Coach theme provider                    |
| **Repository**    | Encapsulates storage and database access               | Class repository                        |
| **Adapter**       | Connects our internal system to an external technology | WhatsApp sharing adapter                |
| **Registry**      | Catalogue of available implementations                 | Today card registry                     |
| **Schema**        | Defines valid data structures                          | Coaching profile schema                 |
| **Event**         | Records that something meaningful happened             | `BatchCreated`                          |
| **Feature flag**  | Enables or disables a feature safely                   | Personalised Today rollout              |
| **Design tokens** | Central definitions of colours, spacing and typography | V4 navy and lavender theme              |

React's official architecture guidance supports extracting reusable stateful logic into custom hooks. However, business rules should not become dependent on React hooks, because those rules may also be needed by APIs, background jobs and Parent Plus.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://react.dev\&sz=32)

React+1



The important thing is not to create more layers for the sake of architecture. Each layer must solve an actual problem.

## **9. Build an Experience Card Factory**

This is how we can make the Today page highly dynamic without hardcoding entire pages.

Each experience card becomes an independently developed and tested product capability.

### **Next class**

Registered experience component

### **Try this today**

Registered experience component

### **Monthly roadmap**

Registered experience component

### **Your coaching page**

Registered experience component

### **Schedule insight**

Registered experience component

### **Growth opportunity**

Registered experience component

### **Business at a glance**

Registered experience component

### **Your achievements**

Registered experience component

Every experience card should have a standard contract.

For example:

```
type ExperienceCard = {
  id: string;
  type: CardType;
  version: number;
  priority: number;
  title: string;
  description?: string;
  artworkKey?: string;
  action?: ApprovedAction;
  contextRef?: string;
  expiresAt?: string;
};
```

The backend experience engine decides which registered cards are relevant. The frontend renders them through a controlled component registry.

It does not receive arbitrary executable UI code from the server.

### **Why this matters**

Suppose we introduce a new feature called **Weekend Workshop Ideas** six months from now.

The engineering team creates its domain logic, component, content, eligibility rules and tests. It then registers the new card.

The existing Today screen can automatically display the card when it becomes relevant, without another major redesign.

This becomes our mechanism for continuously improving the product.

## **10. The Personalisation Theme Engine**

The theme needs to be much more sophisticated than dark mode versus light mode.

I would separate it into five levels.

| Theme layer        | What it controls                                    |
| ------------------ | --------------------------------------------------- |
| V4 foundation      | Core colours, typography, spacing, accessibility    |
| Discipline theme   | Drawing, music, sports, phonetics visual identity   |
| Persona artwork    | Avatar, profession-specific illustrations           |
| Contextual content | Headlines, banners, activity artwork                |
| Coach preferences  | Selected avatar, accent, language and customisation |

### **Discipline theme registry**

**Drawing**

Creative · Expressive · Imaginative

**Phonetics**

Playful · Curious · Learning-led

**Gymnastics**

Energetic · Confident · Movement-led

**Music**

Expressive · Rhythmic · Warm

The same identity can be applied to Today, class plans, feedback screens, public webpages, brochures and sharing assets.

A `CoachThemeProvider` or equivalent wrapper makes the selected design tokens available throughout the application.

We should use pre-generated, curated artwork initially. We do not need an image-generation model to create an entirely new avatar every time a coach opens the app.

This will make the experience faster, cheaper and visually more consistent.

## **11. Use pipelines for complex multi-step experiences**

A service handles a use case. A pipeline breaks a complex use case into ordered stages.

Coach Plus will need several such pipelines.

### **Pipeline A — First meaningful value**

1. **Coach creates the first batch**

   Profile and schedule are validated and saved.
2. **BatchCreated event**

   The system records a successful batch creation.
3. **Build coach context**

   Profession, profile, schedule and lifecycle are resolved.
4. **Resolve theme**

   Select the correct persona artwork and visual identity.
5. **Prepare initial experiences**

   Next-class plan, activity suggestion, schedule insights and webpage draft.
6. **Compose personalised Today**

   Display available value immediately; load optional assets independently.

Batch creation must not fail simply because a brochure or illustration could not be generated. The primary operation and optional enrichment need separate failure handling.

### **Pipeline B — Professional coaching identity**

**Coach profile + approved class information**

**Identity generation service**

Theme · Layout · Introduction · Content validation

Webpage draft

Visiting card

Group icon

Brochure

Creative

QR code

**Coach reviews and approves**

Only approved public fields can be published.

**Publish, export and share**

When a coach changes a batch timing, the system can identify which identity assets are outdated.

The webpage can reflect the newly approved information, and the app can offer to regenerate the brochure or visiting card. Previously shared images will not magically update, so we must handle that clearly.

### **Other important pipelines**

| Pipeline                | Purpose                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| Session preparation     | Context → eligible activities → suggested class plan → coach approval  |
| Monthly roadmap         | Profession → age and skill context → sequence of learning objectives   |
| Student feedback        | Coach observations → structured draft → review → publication           |
| Schedule intelligence   | Recurrence rules → calendar calculation → observations                 |
| Insights                | Actual operational data → metrics → explanation                        |
| Parent enquiry          | Question → recognised intent → approved information → response         |
| Personalisation refresh | Profile or activity change → context update → experience recomposition |

For reliability, background pipelines should support safe retries, version checks and duplicate prevention. For example, retrying an identity-generation job must not create several public profiles for the same coach.

## **12. Personalisation without expensive AI**

I would introduce four levels of intelligence into Coach Plus.

Level 1

Build first

**Deterministic intelligence**

Calculations, schedule conflicts, next-class selection, known facts.

Level 2

Build first

**Curated content intelligence**

Profession-specific activities, session templates, artwork and teaching resources.

Level 3

Develop next

**Contextual recommendation engine**

Prioritisation based on lifecycle, preferences, class context and usage.

Level 4

Selective use

**Generative AI**

Advanced customised teaching plans, feedback assistance and content generation.

Most of the high-quality experience we have conceptualised can be built using the first three levels.

For example, a curated library of drawing activities can select an appropriate warm-up based on class duration and student age. We do not need to call an LLM to invent a new activity every time the Today screen loads.

Similarly, the public webpage FAQ can use predefined intent matching and approved information rather than generative AI.

Where information is missing, the system must label content as suggested or illustrative and invite the coach to refine it naturally.

## **13. Proposed data architecture**

The most critical principle is **one source of truth for each type of information**.

The same class schedule should not be stored independently by the Today screen, coaching webpage, schedule insights and brochure modules.

| Data entity                         | Responsible domain      |
| ----------------------------------- | ----------------------- |
| Coach profile                       | Identity and access     |
| Workspace and role membership       | Platform foundation     |
| Coaching discipline                 | Profession catalogue    |
| Batches and recurring schedules     | Core Coaching           |
| Individual class sessions           | Core Coaching           |
| Student enrolments                  | Core Coaching           |
| Attendance records                  | Attendance              |
| Fees and payments                   | Fees                    |
| Feedback records                    | Feedback                |
| Activity and lesson templates       | Teaching Intelligence   |
| Persona and theme preferences       | Personalised Experience |
| Experience-card definitions         | Experience Engine       |
| Public profile publication          | Coaching Identity       |
| Generated assets and their versions | Coaching Identity       |
| Derived insights                    | Coaching Insights       |
| Product usage events                | Analytics               |

These are logical entities, not a requirement to create a separate database table for each one. The existing database schema should be assessed before introducing new tables.

### **Private and public data separation**

**Private workspace**

Student information

Attendance and fees

Private coach details

Individual feedback

**Public coaching profile**

Approved coach name

Expertise

Published batch details

Approved contact options

**Controlled publishing boundary**

Only explicitly approved information crosses into the public webpage.

This is especially important because Parent Plus and Coach Plus handle information about children.

We should enforce access permissions at the API and database level, not merely hide information in the UI. OWASP identifies object-level and property-level authorisation failures as major API security risks.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://api-security.owasp.org\&sz=32)

OWASP API Security Top 10+1



## **14. Proposed code organisation**

The following is an illustrative target folder structure. It is not a statement of the existing repository's implementation.

```
src/
│
├── app/
│   ├── routes/
│   ├── providers/
│   └── wrappers/
│
├── features/
│   ├── coaching/
│   │   ├── batches/
│   │   ├── classes/
│   │   ├── students/
│   │   ├── attendance/
│   │   ├── fees/
│   │   └── feedback/
│   │
│   ├── experience/
│   │   ├── today/
│   │   ├── personalisation/
│   │   ├── card-registry/
│   │   └── themes/
│   │
│   ├── teaching/
│   │   ├── session-planner/
│   │   ├── activity-library/
│   │   └── roadmaps/
│   │
│   ├── identity/
│   │   ├── coaching-page/
│   │   ├── visiting-card/
│   │   ├── sharing/
│   │   └── brochure/
│   │
│   ├── insights/
│   │   ├── schedule/
│   │   ├── business-glance/
│   │   └── growth/
│   │
│   └── communication/
│
├── shared/
│   ├── design-system/
│   ├── components/
│   ├── hooks/
│   ├── contracts/
│   └── utilities/
│
├── server/
│   ├── domains/
│   ├── services/
│   ├── pipelines/
│   ├── repositories/
│   ├── adapters/
│   └── events/
│
└── tests/
```

We should adapt this organisation to the existing code rather than mechanically moving every file.

Each product feature should ideally be independently understandable. A developer or AI agent working on the Monthly Roadmap should be able to locate its UI, hooks, contracts, rules and tests without searching through unrelated modules.

Imports across modules should use public interfaces. A feature should not reach into another feature's private implementation.

## **15. How to ensure the app remains sustainable**

There are certain architectural rules I would make mandatory for all future Coach Plus development.

| Engineering rule                                       | Reason                                  |
| ------------------------------------------------------ | --------------------------------------- |
| Never duplicate business logic across screens          | Avoid inconsistent functionality        |
| No hardcoded screens for individual professions        | Support unlimited coaching disciplines  |
| No direct database access from presentation components | Separate UI from data access            |
| Keep business logic outside React hooks                | Make it reusable across products        |
| Use typed API contracts and runtime validation         | Prevent integration failures            |
| Use approved component and action registries           | Keep dynamic UI predictable             |
| Centralise visual identity through design tokens       | Preserve design consistency             |
| Keep public and private coach data separate            | Protect coach and child information     |
| Use feature flags for experimental experiences         | Allow safe rollout and rollback         |
| Record versioned product events                        | Enable reliable analytics and pipelines |
| Cache server data appropriately                        | Reduce latency and repeated requests    |
| Give optional experiences independent error handling   | Protect essential functionality         |

For caching and synchronisation, an established server-state library such as TanStack Query may be appropriate if it matches the existing frontend stack.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://tanstack.com\&sz=32)

TanStack Query React Docs+1



We should also avoid the opposite extreme: building a wrapper, service, repository and pipeline for every tiny button. Simple features should remain simple.

## **16. How we should migrate from V4**

I would use incremental migration rather than stopping all current development and rebuilding the product.

**01**

**Establish the V4 baseline**

Map existing features, code, APIs, database entities, dependencies, journeys and tests.

Outcome: Verified architecture and feature inventory

**02**

**Establish modular foundations**

Define module boundaries, shared contracts, service responsibilities and V4 design tokens.

Outcome: Common development architecture

**03**

**Build personalisation foundation**

Introduce context builder, theme provider, profession catalogue and artwork registry.

Outcome: One app, multiple visual identities

**04**

**Transform the Today experience**

Build the card registry, composer and first-batch activation journey behind a feature flag.

Outcome: Personalised high-fidelity Today

**05**

**Introduce teaching intelligence**

Implement next-class suggestions, activity discovery and monthly roadmaps.

Outcome: Useful expertise-specific teaching tools

**06**

**Introduce coaching identity**

Build public webpage, publishing workflow, QR, visiting cards and shareable assets.

Outcome: Consistent professional coach identity

**07**

**Introduce insights and growth**

Develop schedule observations, business summaries and scenario simulation.

Outcome: Contextual coaching insights

**08**

**Optimise and validate**

Test journeys, performance, security, accessibility and visual fidelity. Retire obsolete implementations only after verification.

Outcome: Founder-testing-ready experience

The new Today experience can coexist with the existing V4 operational dashboard while we validate it. As the new experience proves reliable, we progressively replace the old presentation layer and reuse its functional capabilities.

## **17. How AI Org should develop this product**

The modular architecture will also make our AI-led development model significantly more manageable.

Different engineering agents can work on different product domains without constantly modifying the same files or introducing conflicting logic.

| Workstream                | Ownership                                                            |
| ------------------------- | -------------------------------------------------------------------- |
| Platform and architecture | Shared contracts, security, services and module boundaries           |
| Core coaching             | Existing operational features and reliability                        |
| Experience engineering    | Dynamic Today, themes, components and discovery                      |
| Teaching intelligence     | Activities, class plans, roadmaps and content                        |
| Coaching identity         | Webpages, sharing, publishing and asset generation                   |
| Independent QA            | Cross-module journeys, contracts, screenshots and regression testing |

For every new feature, I would require the engineering team to establish its functional purpose, experience purpose, data ownership, dependencies, API contract, UI components, failure states, tests and acceptance criteria.

This will help prevent AI agents from independently creating duplicate implementations or making conflicting architectural decisions.

## **18. Quality gates for a dynamic application**

Because Coach Plus will now display different experiences depending on context, conventional feature testing alone will not be enough.

| Testing area          | What we must verify                                           |
| --------------------- | ------------------------------------------------------------- |
| Personalisation       | Correct profession, lifecycle and preference combinations     |
| Functional regression | All existing V4 core journeys still work                      |
| Visual fidelity       | Screenshot comparison against approved high-fidelity designs  |
| Dynamic composition   | Cards appear only when relevant and permitted                 |
| Content quality       | Profession-specific, age-appropriate and accurate suggestions |
| Missing information   | Useful fallback without fabricated facts                      |
| Security              | No unauthorised workspace or public data exposure             |
| Pipeline reliability  | Retries, duplicate prevention and partial failure recovery    |
| Performance           | Fast Today rendering without waiting for optional enrichment  |
| Accessibility         | Readable contrast, touch targets, navigation and text scaling |

For gymnastics and other physical activities, recommendations should be selected from appropriately reviewed content and remain subject to coach supervision and skill assessment.

The product should also continue functioning when optional AI, artwork generation or recommendation services are unavailable.

## **19. What success should look like**

**First-value activation**

Coaches use or save something meaningful immediately after batch creation.

**Personalisation relevance**

Coaches find suggested experiences genuinely relevant to their profession.

**Operational reliability**

Core coaching functionality continues to work across releases.

**Engineering sustainability**

New professions and features require minimal changes outside their own modules.

In particular, we should measure how much engineering effort is required to introduce the tenth coaching profession compared with the first three.

If adding a new profession requires changes across 20 different screens, the architecture has failed its purpose.

If it requires primarily a new profession configuration, curated content and artwork, with limited changes for genuinely unique requirements, we have built the right foundation.

## **20. My recommended long-term product direction**

Coach Plus should progressively become a configurable, intelligent coaching operating system.

# **coachplus.**

One platform. A deeply personal experience.

Shared capabilities. Individual identity. Contextual intelligence. Continuous product improvement.

### **Recommended next deliverable**

Before implementation, I would consolidate this thinking into a canonical **Coach Plus Product & Engineering Architecture Blueprint**, containing the product module map, experience engine specification, integration with existing V4, data architecture, component contracts, development ownership and migration plan.

That blueprint should become the architectural source of truth for future features, rather than allowing each feature to determine its own architecture independently.

**Current session and readiness**

CONTINUE

Product direction

Proposed

V4 prototype review

Relevant logic inspected

Production repository audit

Not performed

Architecture implementation

Not started

Persistent checkpoint

Not saved to repository

**Important distinction:** I have proposed the target architecture and reviewed relevant V4 prototype logic, but I have not audited the full production code, database schema or deployment architecture in this exercise. The module boundaries, technology assumptions and migration sequence therefore remain proposed engineering decisions requiring repository-level validation before implementation.