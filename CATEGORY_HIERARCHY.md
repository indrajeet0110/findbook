# 📚 Book to Category & Filter Mapping Hierarchy

A simple, level-by-level guide explaining how a **Book** connects to its **Category**, **Filter Groups**, **Filter Options**, and the **Mapping Table**.

---

## 🧭 Level-by-Level Concept Flow

```
[LEVEL 1]  📖 BOOK (The Product)
              │
              ▼ belongs to
[LEVEL 2]  📁 CATEGORY (Top Department)
              │
              ▼ contains
[LEVEL 3]  📂 FILTER GROUPS (Facets / Properties)
              │
              ▼ contains
[LEVEL 4]  🏷️ FILTER OPTIONS (Selectable Values)
              │
              ▼ linked together via
[LEVEL 5]  🔗 BOOK FILTER MAPPING (The Bridge Table)
              ▲
              │
   (Connected back to LEVEL 1 Book)
```

---

## 📊 Simple Labeled Diagram (Concrete Book Example)

```mermaid
flowchart TD
    %% Styling
    classDef l1 fill:#0B444C,stroke:#042125,stroke-width:2px,color:#fff,font-weight:bold;
    classDef l2 fill:#105963,stroke:#0B444C,stroke-width:2px,color:#fff,font-weight:bold;
    classDef l3 fill:#0284C7,stroke:#0369A1,stroke-width:2px,color:#fff,font-weight:bold;
    classDef l4 fill:#F39800,stroke:#B87200,stroke-width:2px,color:#000,font-weight:bold;
    classDef l5 fill:#10B981,stroke:#047857,stroke-width:2px,color:#fff,font-weight:bold;

    %% LEVEL 1: BOOK
    subgraph LEVEL_1 ["LEVEL 1: BOOK (Product)"]
        Book["📖 Physics NCERT Class 12<br/>ID: book_01 · Price: ₹210"]:::l1
    end

    %% LEVEL 2: CATEGORY
    subgraph LEVEL_2 ["LEVEL 2: CATEGORY (Parent)"]
        Cat["📁 School Textbooks<br/>ID: cat_school"]:::l2
    end

    %% LEVEL 3: FILTER GROUPS
    subgraph LEVEL_3 ["LEVEL 3: FILTER GROUPS (Facets)"]
        Grp1["📂 Board"]:::l3
        Grp2["📂 Class"]:::l3
    end

    %% LEVEL 4: FILTER OPTIONS
    subgraph LEVEL_4 ["LEVEL 4: FILTER OPTIONS (Values)"]
        Opt1["🏷️ CBSE<br/>ID: opt_cbse"]:::l4
        Opt2["🏷️ Class 12<br/>ID: opt_c12"]:::l4
    end

    %% LEVEL 5: MAPPING TABLE
    subgraph LEVEL_5 ["LEVEL 5: MAPPING TABLE (BookFilterMapping)"]
        Map1["🔗 Mapping Record 1<br/>book_id: book_01<br/>filter_option_id: opt_cbse"]:::l5
        Map2["🔗 Mapping Record 2<br/>book_id: book_01<br/>filter_option_id: opt_c12"]:::l5
    end

    %% Connections
    Book -->|"category_id"| Cat
    Cat -->|"has group"| Grp1
    Cat -->|"has group"| Grp2
    Grp1 -->|"has option"| Opt1
    Grp2 -->|"has option"| Opt2

    Opt1 -->|"filter_option_id"| Map1
    Opt2 -->|"filter_option_id"| Map2

    Book ==>|"book_id"| Map1
    Book ==>|"book_id"| Map2
```

---

## 🔍 Level-by-Level Breakdown

| Level | Entity | What It Represents | Real Example from FINDBOOKS |
|---|---|---|---|
| **Level 1** | **Book** | The physical product listed for sale | `Physics NCERT Class 12` |
| **Level 2** | **Category** | The department the book belongs to | `School Textbooks` |
| **Level 3** | **Filter Groups** | Categories of filters under this category | `Educational Board` and `Class / Grade` |
| **Level 4** | **Filter Options** | Specific tags the book has | `CBSE` (for Board) and `Class 12` (for Class) |
| **Level 5** | **Mapping Table** | The bridge table storing the links | Pairs `book_01` ➔ `CBSE`<br/>Pairs `book_01` ➔ `Class 12` |

---

## 💡 How the Connection Works in 3 Steps

1. **Step 1: Parent Category Assignment**
   - The book stores `category_id: cat_school`. This puts the book in the *"School Textbooks"* catalog.

2. **Step 2: Category Defines Available Filters**
   - *"School Textbooks"* has groups: **Board** and **Class**.
   - These groups offer options: **CBSE**, **ICSE**, **Class 10**, **Class 12**.

3. **Step 3: The Mapping Table Links Everything**
   - A book can match multiple filter options across different groups.
   - Instead of modifying the Book schema with static columns, **`BookFilterMapping`** creates a clean row for every tag:
     - `Row 1`: `{ book_id: "book_01", filter_option_id: "opt_cbse" }`
     - `Row 2`: `{ book_id: "book_01", filter_option_id: "opt_c12" }`
   - When a buyer selects **"CBSE"** + **"Class 12"** in the sidebar, MongoDB searches `BookFilterMapping` and immediately finds this book!

---

## 🏷️ Single `book_type` Field Architecture (New vs. Reseller)

- **Single Field in Book Schema**:
  ```javascript
  book_type: {
    type: String,
    enum: ['new', 'reseller'],
    default: 'reseller',
    lowercase: true,
    trim: true
  }
  ```
- **Category & Filter Symmetry**:
  - Reseller status is **NOT** a category, filter group, or mapping.
  - The entire Category and Filter hierarchy remains **identical** for both `new` and `reseller` books.
  - A brand new book and a pre-owned/reseller book both belong to `School Textbooks` ➔ `CBSE` ➔ `Class 10`.
  - Buyers or APIs filter by book condition/type using the single `book_type` query parameter (`?book_type=new` or `?book_type=reseller`).
