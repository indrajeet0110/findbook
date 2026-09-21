# FINDBOOKS - Project Documentation

## 1. Module Planning
The FINDBOOKS platform is architected into several distinct, highly cohesive modules to handle the lifecycle of a C2C (Consumer-to-Consumer) book reselling marketplace. 

### 1.1 User Management Module
Handles all aspects of user identity and account settings.
- **Authentication:** Registration and Login for both standard users and administrators.
- **Profile Management:** Dashboard for users to view personal information and account creation date.
- **Address Book:** Allows users to save, edit, and manage multiple delivery and pickup addresses (Home/Work), with default address tagging.

### 1.2 Catalog & Discovery Module
Powers the core browsing experience, heavily optimized for academic textbooks.
- **Dynamic Categorization:** Uses a flexible EAV (Entity-Attribute-Value) schema to dynamically load filters. For example, the "Academics" category automatically loads "Board" and "Standard/Class" filters, while "Fiction" would load "Genre".
- **Search & Filtering:** Real-time filtering by condition (Like New, Good, Fair), price range, and category-specific attributes.
- **View Toggles:** Allows users to switch seamlessly between Grid and List layouts for comfortable browsing.

### 1.3 Inventory & Seller Module
Empowers users to become sellers by listing their old books.
- **Listing Wizard:** A guided multi-step form for submitting a book.
- **Condition & Verification:** Captures specific details including the book's physical condition, original price, expected price, and a dedicated photo of the "Price Page" (MRP) to verify original value.
- **Listing Management:** Sellers can view their active listings from their profile and toggle listing statuses (Active/Inactive).

### 1.4 Order & Checkout Module
Provides a seamless, frictionless purchasing experience.
- **Shopping Cart:** Temporary storage of intended purchases with interactive quantity adjusters (`+` and `-`).
- **Checkout Stepper:** A structured 3-step wizard (Cart Review &rarr; Address Selection &rarr; Payment).
- **Payment Processing:** Integrates UI flows for multiple payment methods including UPI (with ID validation), Credit/Debit Cards, and Cash on Delivery.

### 1.5 Tracking & Post-Order Module
Keeps the buyer informed after a transaction is completed.
- **Order Tracking:** A visual timeline displaying the current status of the order (Placed &rarr; Confirmed &rarr; Out for Delivery &rarr; Delivered).
- **Agent Integration:** Displays delivery agent contact details.
- **Document Generation:** Allows users to export their order invoices natively to PDF.

### 1.6 Communication & Admin Module
Handles internal system messaging and platform oversight.
- **System Notifications:** A dropdown alert system for order updates, promos, and system alerts.
- **Contact/Support:** A portal for users to submit tickets or queries to the platform admins.
- **Admin Dashboard:** A restricted area for administrators to view aggregate metrics (Total Revenue, Active Users), manage listings, and export analytical reports.

---

## 2. UI Prototype (Screen Descriptions)
The user interface is designed with a modern, glassmorphic, and dynamic aesthetic, utilizing Tailwind CSS for responsive layouts and Lucide Icons for clean iconography. 

### 2.1 Core Screens
- **Home Page (`HomePage.jsx`)**
  - Features a promotional hero banner (e.g., "Back to School Sale").
  - Displays a horizontal, scrollable carousel of "Trending Books".
  - Includes quick-access circular category thumbnails.
- **Catalog Page (`CatalogPage.jsx`)**
  - **Left Sidebar:** A dynamic filter panel that adapts its sections based on the selected top-level category (e.g., displaying CBSE/ICSE checkboxes for Academics).
  - **Main View:** Displays book cards with eye-catching badges for condition (e.g., `LIKE NEW` in green) and discount percentages. Includes a Grid/List toggle in the header.
- **Product Details Page (`ProductDetailsPage.jsx`)**
  - A split-pane layout showing a large image gallery on the left (Front Cover, Back Cover, Price Page).
  - The right pane displays the title, seller information, deep condition breakdown, and highly visible "Add to Cart" / "Buy Now" CTAs.

### 2.2 Functional Wizards
- **Sell Book Page (`SellBookPage.jsx`)**
  - **Step 1:** Book Details (Title, Category selection, Price inputs, and image upload zones).
  - **Step 2:** Pickup Address (Form to select or enter the location where the delivery agent should pick up the book).
- **Checkout Page (`CheckoutPage.jsx`)**
  - A persistent top progress bar indicating the current step.
  - **Cart Step:** Displays line items with sub-totals, discounts, and interactive quantity steppers.
  - **Address Step:** Selectable cards of previously saved addresses or a form to add a new one.
  - **Payment Step:** Accordion-style layout for selecting UPI, Card, or COD.

### 2.3 Account & Tracking
- **Profile Page (`ProfilePage.jsx`)**
  - Uses a vertical tab navigation on the left (Desktop) or a collapsible menu (Mobile).
  - Switches the right-hand content pane between "Personal Info", "My Orders" (showing past and active orders), "Books I'm Selling", and "Saved Addresses".
- **Order Tracking Page (`OrderTrackingPage.jsx`)**
  - Features a vertical connecting-line timeline showing the exact status of the package.
  - Includes a "Download Invoice" button that hooks into the browser's native Print-to-PDF engine.
- **Admin Dashboard (`AdminDashboardPage.jsx`)**
  - A clean, metrics-first dashboard displaying KPI cards (Revenue, Orders, Active Listings).
  - Includes tabular data of recent transactions and a global "Export Report" function.

### 2.4 Additional Supporting Pages
- **Authentication Pages (`AuthPage.jsx`, `AdminAuthPage.jsx`)**
  - Clean forms for User and Admin login/registration with validation.
- **Notifications Page (`NotificationsPage.jsx`)**
  - A dedicated view displaying a list of all unread and read system alerts.
- **Contact Page (`ContactPage.jsx`)**
  - A simple form for users to reach out to the platform support team.
- **About Page (`AboutPage.jsx`)**
  - A static page detailing the platform's mission and team.
- **Standalone Order Tracking (`TrackOrderPage.jsx`)**
  - A streamlined page specifically for guests/users to quickly input an Order ID and track its status without going to their profile.
