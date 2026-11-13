# TERA KOPI — BRAND & PRODUCT IDENTITY

> **Document Purpose:** Establish a comprehensive understanding of Tera Kopi, including its product identity, business context, objectives, users, functionality, operational workflows, technical foundation, and product boundaries. This document serves as the primary source of truth for AI agents, software architects, system analysts, developers, and other contributors working on the project.

---

# 1. PRODUCT OVERVIEW

## 1.1 Product Name

**Tera Kopi**

Tera Kopi is a digital food and beverage ordering application designed to support the ordering and operational management processes of a coffee shop or beverage and food retail establishment.

The application provides customers with a convenient way to explore available products, customize their orders, manage their shopping carts, place orders, make payments, and monitor order progress through a mobile application.

At the same time, Tera Kopi provides management capabilities that allow shop operators to manage products, categories, pricing, product variations, availability, incoming orders, payment information, and sales transactions.

Tera Kopi is intended to connect the customer ordering experience with the shop's internal operational processes through an integrated digital system.

## 1.2 Product Definition

Tera Kopi is not merely a digital menu or a basic shopping cart application.

It is a mobile-based ordering and shop management system that covers the ordering lifecycle, from product discovery to order completion.

The system consists of two primary user roles:

1. **Customer:** The person who explores the menu, selects products, customizes orders, places orders, makes payments, and monitors order progress.
2. **Shop Operator:** The person responsible for managing product information, maintaining menu availability, receiving customer orders, processing orders, verifying payments, and monitoring sales transactions.

Both roles interact with the same centralized system while receiving different interfaces and permissions according to their responsibilities.

## 1.3 Product Category

- Industry: Food and Beverage (F&B).
- Business Domain: Coffee Shop and Food Retail.
- Product Type: Digital Ordering and Shop Management Application.
- Primary Platform: Android Mobile Application.
- Customer Experience: Digital Menu, Product Customization, Cart, Ordering, Payment, and Order Tracking.
- Operational Experience: Product Management, Order Processing, Payment Verification, and Sales Monitoring.

## 1.4 Core Product Concept

The central concept of Tera Kopi is to simplify the interaction between customers and shop operators through a structured digital ordering process.

Instead of relying entirely on direct communication with cashiers, customers can independently explore the menu, configure their desired products, review their orders, and submit them through the application.

Shop operators can then receive and process those orders through the management interface.

The application should provide a consistent flow of information between customers, products, orders, payments, and operational activities.

---

# 2. BUSINESS BACKGROUND

## 2.1 Business Context

Traditional food and beverage ordering processes commonly require customers to interact directly with cashiers or shop employees.

Customers typically need to:

1. Ask for or inspect the available menu.
2. Select their desired food or beverage.
3. Communicate product variations and additional preferences.
4. Confirm the order.
5. Complete payment.
6. Wait for the order to be prepared.

During busy operating periods, this process can contribute to queues and longer waiting times.

In addition, shop operators must continuously maintain product information, update prices, monitor menu availability, receive orders, process customer requests, and maintain transaction records.

Without an integrated information system, these activities may become less efficient and increase the possibility of operational errors.

## 2.2 Proposed Solution

Tera Kopi addresses these challenges by providing a digital ordering platform that integrates customer-facing ordering functionality with shop management capabilities.

Customers can independently browse the menu, customize products, manage their carts, submit orders, choose an order fulfillment type, make payments, and monitor order status.

Shop operators can manage product information, categories, pricing, variations, availability, incoming orders, payment verification, and transaction records.

The system aims to improve the organization, accessibility, and efficiency of ordering and operational management activities.

## 2.3 Business Objectives

The primary objectives of Tera Kopi are:

1. Simplify the food and beverage ordering process.
2. Provide customers with accessible and organized digital menu information.
3. Support product customization according to available variations.
4. Reduce unnecessary complexity in the ordering and payment process.
5. Help shop operators manage products and menu availability.
6. Provide an organized mechanism for receiving and processing orders.
7. Support payment recording and verification.
8. Provide visibility into order progress and transaction history.
9. Centralize relevant operational information in an integrated system.
10. Establish a technical foundation that can accommodate future product improvements.

---

# 3. TARGET USERS AND USER ROLES

Tera Kopi has two primary user roles. Their permissions, responsibilities, and available functionality must remain clearly separated.

## 3.1 Customer

Customers are the primary users of the ordering experience.

Their responsibilities and capabilities include:

- Registering a new account.
- Logging into the application.
- Managing personal profile information.
- Browsing product categories.
- Viewing available food and beverage products.
- Inspecting product descriptions, prices, images, and availability.
- Selecting product variations.
- Choosing available sugar and ice preferences.
- Adding additional toppings when supported.
- Adding products to the shopping cart.
- Updating product quantities.
- Removing products from the cart.
- Reviewing order summaries.
- Confirming checkout information.
- Selecting dine-in or takeaway fulfillment.
- Choosing an available payment method.
- Submitting orders.
- Monitoring order status.
- Receiving order-related notifications.
- Viewing previous orders and transaction history.

Customers must only be able to access and manage information associated with their own accounts and orders.

## 3.2 Shop Operator

Shop operators are responsible for managing the shop's operational activities.

Their responsibilities and capabilities include:

- Logging into the management interface.
- Viewing and managing customer information when authorized.
- Managing product categories.
- Creating new products.
- Updating existing product information.
- Removing or deactivating products.
- Managing product descriptions and images.
- Managing product prices.
- Managing product variations and additional options.
- Managing menu availability.
- Viewing incoming customer orders.
- Inspecting complete order details.
- Accepting and processing orders.
- Verifying payments made through cashiers or digital payment methods.
- Updating order statuses.
- Monitoring completed and pending orders.
- Viewing sales transaction information.
- Accessing order and transaction history.

The management interface should prioritize operational clarity, speed, and accuracy.

The system must ensure that management permissions cannot be accessed through ordinary customer accounts.

---

# 4. PRODUCT CATALOG AND MENU CONCEPT

## 4.1 Product Categories

Tera Kopi focuses on food and beverage products.

The catalog may include the following product groups:

### Beverages

- Coffee-based beverages.
- Non-coffee beverages.
- Other available drinks.

### Food

- Bread.
- Pastries.
- Desserts.
- Snacks.
- Other food products.

These are product examples rather than a fixed catalog. The actual categories and products should be configurable through the management interface.

## 4.2 Product Information

Each product may contain information such as:

- Product identifier.
- Product name.
- Product category.
- Product description.
- Base price.
- Product image.
- Availability status.
- Creation timestamp.
- Last updated timestamp.

The product structure must support different types of food and beverages without requiring separate application logic for every individual product.

## 4.3 Product Customization

One of the important characteristics of Tera Kopi is the ability to customize products before adding them to the cart.

Depending on the product configuration, available options may include:

- Product size.
- Sugar level.
- Ice level.
- Additional toppings.
- Other configurable product options.

Not every product necessarily supports every customization option.

The system must distinguish between applicable and non-applicable variations.

Additional options may have their own prices. The final item price must accurately reflect the selected configuration.

The product customization model should be flexible enough to accommodate future menu changes.

---

# 5. CORE PRODUCT FUNCTIONALITIES

## 5.1 Authentication and Account Management

The application provides customer registration and login functionality.

It also supports authenticated access and profile management.

Account-related capabilities include:

- Registration.
- Login.
- Authentication.
- User role identification.
- Profile viewing.
- Profile updates.
- Account-related information management.

Authentication and authorization must be treated as separate concerns.

## 5.2 Product Discovery

Customers can explore the available catalog through:

- Product categories.
- Product listings.
- Product details.
- Product images.
- Product prices.
- Availability information.

The catalog should communicate product information clearly and consistently.

## 5.3 Product Customization

Customers can configure supported product options before placing an item into the cart.

The application must validate selected options according to each product's configuration.

Price calculations must account for applicable additional charges.

## 5.4 Shopping Cart

The shopping cart allows customers to prepare their orders before checkout.

Required capabilities include:

- Adding products.
- Updating quantities.
- Removing items.
- Reviewing selected variations.
- Reviewing additional options.
- Displaying item subtotals.
- Calculating the cart total.

The system must preserve the relationship between cart items and their selected product configurations.

## 5.5 Checkout and Order Placement

Checkout represents the transition from a customer's prepared cart into a submitted order.

The checkout process must provide:

- Order item summaries.
- Product quantities.
- Selected variations.
- Additional options.
- Price calculations.
- Total payment information.
- Fulfillment selection.
- Payment method selection.

Customers can choose between:

- Dine-in.
- Takeaway.

The final checkout process must validate the information before submitting an order.

## 5.6 Payment Management

Tera Kopi supports two general payment approaches:

1. Cashier-based payment.
2. Digital payment.

The system must record payment information and provide shop operators with the ability to verify payment status.

Payment status must be distinguishable from order status.

The architecture must accommodate payment-related states without incorrectly treating an order as paid merely because it has been submitted.

Specific digital payment providers and integration mechanisms have not yet been finalized.

## 5.7 Order Management

Order management connects customer requests with shop operations.

Customers can submit orders and monitor their progress.

Shop operators can:

- View incoming orders.
- Inspect order details.
- Accept orders.
- Process orders.
- Update order statuses.
- Monitor completed orders.

The order lifecycle must be explicitly defined during system architecture research.

Possible states should be evaluated rather than assumed to be final.

## 5.8 Notifications

The system provides notifications related to order progress and relevant order status changes.

The notification architecture should be evaluated for reliability, consistency, and appropriate delivery mechanisms.

Specific notification channels and providers have not yet been finalized.

## 5.9 Order History

Customers can review their previous orders and related transaction information.

Shop operators can review historical orders and sales transactions for operational monitoring.

Historical records should remain understandable even when product information changes in the future.

---

# 6. BUSINESS WORKFLOW

## 6.1 Customer Ordering Workflow

The expected customer journey is:

1. Customer opens the mobile application.
2. Customer registers or logs in.
3. Customer accesses the home interface.
4. Customer explores product categories.
5. Customer selects a product.
6. Customer reviews product details.
7. Customer selects available variations and additional options.
8. Customer specifies the desired quantity.
9. Customer adds the configured product to the cart.
10. Customer reviews the cart.
11. Customer updates or removes items if necessary.
12. Customer proceeds to checkout.
13. Customer reviews the order summary.
14. Customer selects dine-in or takeaway.
15. Customer chooses an available payment method.
16. Customer confirms and submits the order.
17. The system records the order.
18. The shop operator receives the order.
19. The shop operator processes the order.
20. The customer monitors the order status.
21. The order is prepared.
22. The customer receives the prepared order according to the fulfillment method.
23. The transaction becomes part of the customer's order history.

## 6.2 Shop Operator Workflow

The expected management workflow is:

1. Shop operator logs into the management interface.
2. Shop operator accesses operational information.
3. Shop operator manages product categories.
4. Shop operator manages product information.
5. Shop operator updates pricing and product variations.
6. Shop operator updates menu availability.
7. Shop operator monitors incoming orders.
8. Shop operator inspects order details.
9. Shop operator accepts and processes orders.
10. Shop operator verifies payment information.
11. Shop operator updates order progress.
12. Shop operator completes the order preparation process.
13. Shop operator monitors transaction information.
14. Shop operator reviews historical operational records.

## 6.3 Order Fulfillment

The system supports two fulfillment types:

**Dine-in:** Customers intend to consume their orders at the shop.

**Takeaway:** Customers intend to collect their orders for consumption elsewhere.

The detailed operational requirements for table selection, table identification, queue management, pickup numbering, and collection verification must be investigated before implementation.

These capabilities must not be assumed to exist without an explicit product decision.

---

# 7. TECHNICAL FOUNDATION

The following technologies have already been established as the intended technical foundation of Tera Kopi.

## 7.1 Mobile Application

**Technology: Flutter**

Flutter is used to develop the primary mobile application.

The mobile application serves as the interface through which customers interact with the ordering system.

The application is expected to support:

- Authentication.
- Profile management.
- Product discovery.
- Product customization.
- Shopping cart.
- Checkout.
- Payment-related interactions.
- Order tracking.
- Notifications.
- Order history.

The management interface is also part of the system's intended functionality, although its final interface organization and deployment arrangement require further architectural evaluation.

## 7.2 Backend

**Technology: Node.js, Express.js, and TypeScript**

The backend provides the application's centralized business logic and data processing capabilities.

Its responsibilities include:

- Authentication and authorization.
- User management.
- Product management.
- Category management.
- Product variation management.
- Cart and order processing.
- Payment record management.
- Order status management.
- Notification-related operations.
- Transaction management.

The backend exposes RESTful API endpoints for communication with the Flutter application.

## 7.3 Database

**Technology: PostgreSQL**

PostgreSQL is the intended relational database management system.

It stores structured information required by the application, including:

- Users.
- Categories.
- Products.
- Product variations.
- Additional product options.
- Shopping carts.
- Orders.
- Order items.
- Payments.
- Notifications.
- Transaction records.

The database design must prioritize data integrity, relational consistency, maintainability, and accurate transaction handling.

## 7.4 API Communication

**Communication Format: REST API and JSON**

The Flutter application communicates with the backend through REST API endpoints.

JSON is used as the primary data exchange format.

API design should consider:

- Consistent endpoint naming.
- HTTP methods and status codes.
- Request validation.
- Response consistency.
- Authentication requirements.
- Authorization rules.
- Pagination where appropriate.
- Error handling.
- API versioning where necessary.

## 7.5 File Storage

Product images are stored using an external file storage service.

PostgreSQL stores the relevant file references and associated metadata rather than storing image binaries directly in ordinary product records.

The specific storage provider remains subject to confirmation.

---

# 8. DESIGN AND BRAND DIRECTION

## 8.1 Brand Personality

Tera Kopi should communicate the identity of a modern, approachable, and professionally managed food and beverage business.

The product experience should feel:

- Modern.
- Welcoming.
- Clean.
- Practical.
- Comfortable.
- Trustworthy.
- Consistent.
- Easy to understand.

The application should avoid unnecessary visual complexity.

## 8.2 User Experience Principles

The application should prioritize:

1. Clarity: Information must be easy to understand.
2. Simplicity: Common actions should require minimal effort.
3. Consistency: Similar components must behave consistently.
4. Efficiency: Customers should be able to complete orders without unnecessary steps.
5. Feedback: Important actions should provide appropriate system feedback.
6. Accessibility: Interfaces should remain usable across different supported screen sizes.
7. Reliability: Order and payment information must be presented accurately.

## 8.3 Visual Design Direction

The visual identity should reflect a contemporary coffee shop environment.

The interface should be polished, restrained, and functional rather than overly decorative.

Design decisions should consider:

- A cohesive color system.
- Readable typography.
- Consistent spacing.
- Clear visual hierarchy.
- Well-structured product cards.
- Appropriate product imagery.
- Intuitive navigation.
- Consistent button and form behavior.
- Responsive mobile layouts.
- Accessible color contrast.

The final color palette, typography, design tokens, component specifications, and detailed UI direction have not yet been established.

These must be investigated and proposed during the dedicated design architecture phase.

Do not invent an established brand color or claim that an unapproved palette is the official Tera Kopi identity.

---

# 9. PRODUCT SCOPE AND BOUNDARIES

## 9.1 Confirmed Scope

The current product scope includes:

- Customer registration and authentication.
- Customer profile management.
- Product category management.
- Product catalog browsing.
- Product detail viewing.
- Product customization.
- Shopping cart management.
- Checkout.
- Dine-in and takeaway selection.
- Cashier-based payment.
- Digital payment support.
- Order submission.
- Order processing.
- Payment verification.
- Order status monitoring.
- Order history.
- Customer notifications.
- Product and category management.
- Sales transaction monitoring.

## 9.2 Features Not Yet Established

The following capabilities must be treated as unresolved architectural or product decisions:

- Multiple shop branches.
- Table reservation.
- Table selection and table numbering.
- QR-code-based ordering.
- Delivery services.
- Delivery address management.
- Courier integration.
- Loyalty points.
- Membership programs.
- Discount campaigns.
- Promotional vouchers.
- Customer reviews and ratings.
- Inventory and ingredient management.
- Recipe and bill-of-materials management.
- Supplier management.
- Advanced sales analytics.
- Employee management.
- Shift management.
- Receipt printing.
- POS hardware integration.
- Offline ordering.
- Multi-tenant infrastructure.

These features must not automatically be added to the initial system scope.

Their business value, technical complexity, and compatibility with the current product concept must be evaluated before recommending inclusion.

## 9.3 Scope Protection

The initial architecture should focus on the confirmed ordering and shop management requirements.

Additional features should only be recommended when they solve a clearly identified problem or provide a meaningful improvement.

Avoid unnecessary complexity, premature abstraction, and overengineering.

---

# 10. IMPORTANT DOMAIN CONSIDERATIONS

The following concepts require particular attention during system design.

## 10.1 Product and Product Variation

Products may have different customization requirements.

The architecture should avoid assuming that every product shares an identical set of variations.

A flexible relationship between products, option groups, and option values should be investigated.

## 10.2 Order and Order Item

An order contains one or more ordered products.

Each order item should preserve the relevant product information and selected configurations at the time the order is placed.

Historical orders must not change unexpectedly when the original product name, description, or price is modified.

## 10.3 Price Calculation

The system must establish a consistent price calculation mechanism.

Consider:

- Base product price.
- Variation-related price adjustments.
- Additional topping prices.
- Quantity.
- Item subtotal.
- Order total.
- Applicable discounts, if introduced.
- Payment amount.

All important monetary calculations must be handled reliably on the backend.

The client application must not be treated as the authoritative source for final payment amounts.

## 10.4 Payment and Order Status

Payment status and order processing status represent different business concepts.

For example, an order may be awaiting payment while its operational status has not yet advanced.

The architecture must define their relationship and valid transitions explicitly.

## 10.5 Product Availability

Product availability must be distinguishable from product existence.

A product may remain in the catalog while temporarily unavailable for ordering.

The system must prevent customers from submitting orders containing unavailable products.

## 10.6 Historical Data

Orders and transactions are important historical business records.

The system should preserve sufficient information to reconstruct what a customer ordered, how much it cost, and how the transaction progressed.

Deleting or updating catalog data must not compromise historical records.

---

# 11. PROJECT SUCCESS CRITERIA

Tera Kopi should be considered successful when it provides:

1. A clear and convenient customer ordering experience.
2. Accurate product information and customization.
3. Reliable shopping cart and checkout operations.
4. Consistent order and payment records.
5. Effective order processing for shop operators.
6. Clear separation between customer and management permissions.
7. Accurate transaction history.
8. Maintainable backend and database architecture.
9. Consistent mobile interface design.
10. A technical foundation suitable for future improvements.

---

# 12. SOURCE OF TRUTH AND AI AGENT GUIDELINES

This section is particularly important for AI agents working on Tera Kopi.

## 12.1 Document Authority

This document is the primary reference for understanding the identity and intended functionality of Tera Kopi.

AI agents must use it to establish product context before conducting architectural research or proposing implementation decisions.

However, this document is not a complete technical specification.

It intentionally leaves detailed implementation decisions for subsequent research.

## 12.2 Understanding Before Designing

Before recommending any architecture, database schema, API structure, or interface design, AI agents must understand:

- The product's actual purpose.
- The intended business workflow.
- The responsibilities of each user role.
- The confirmed system scope.
- The existing technical foundation.
- The unresolved product decisions.

Do not design features without understanding their business purpose.

## 12.3 Avoid Unsupported Assumptions

AI agents must distinguish between:

- Confirmed requirements.
- Reasonable architectural recommendations.
- Unresolved decisions.
- Optional future enhancements.

Do not present assumptions as established business requirements.

When information is missing, document the uncertainty and explain the implications of possible decisions.

## 12.4 Technical Consistency

All proposed technical decisions must remain consistent with the established foundation:

- Flutter for the mobile application.
- Node.js for the backend runtime.
- Express.js for the backend framework.
- TypeScript for backend development.
- PostgreSQL for relational data storage.
- REST API for client-server communication.
- JSON for data exchange.

Alternative technologies may be discussed for comparison, but replacing an established technology requires a clear technical justification.

## 12.5 Quality Expectations

All architectural recommendations must prioritize:

- Correctness.
- Maintainability.
- Security.
- Data integrity.
- Scalability appropriate to the project's needs.
- Operational reliability.
- Developer experience.
- Simplicity where possible.

Avoid unnecessary enterprise-level complexity when a simpler solution satisfies the requirements.

---

# 13. FINAL PRODUCT STATEMENT

Tera Kopi is a Flutter-based mobile food and beverage ordering application supported by a centralized Node.js and Express.js backend and a PostgreSQL relational database.

It connects customers and shop operators through an integrated ordering and management experience.

Customers can discover food and beverage products, customize available options, manage their shopping carts, place orders, choose dine-in or takeaway fulfillment, complete payments, and monitor their order progress.

Shop operators can manage products, categories, pricing, variations, menu availability, customer orders, payment verification, and sales transactions.

The fundamental purpose of Tera Kopi is to make food and beverage ordering more organized, accessible, and efficient while providing shop operators with a structured digital system for managing their daily ordering activities.

**Tera Kopi should be designed as a coherent ordering and shop management ecosystem, not merely a collection of disconnected application features.**
