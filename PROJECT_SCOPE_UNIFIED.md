# Munshi App - Unified Project Scope & Business Logic

> A digital system that replaces the traditional paper register of a Munshi (Accountant) at brick kilns, capturing labor, production, inventory, and financial operations.

---

## 1. The Vision

This system digitizes the role of a **Munshi** — the traditional accountant who maintains the master register at a brick kiln (Bhatta). The app transforms an error-prone, paper-based system into a reliable digital ledger that works flawlessly in low-connectivity environments, preserving all historical data and enabling accurate seasonal settlements with workers.

---

## 2. Core Domain Entities

### 2.1 The Kiln (Bhatta)
- **Definition**: A brick production facility, typically a Bull's Trench Kiln with 30–32 operational chambers arranged in an oval.
- **Key Attributes**: Name, Location, Chamber count, Owner, Seasonal status
- **Purpose in System**: Top-level organizational unit. All operations (workers, inventory, sales) are isolated per kiln.

### 2.2 Workers & Labor Force
Workers are the backbone of kiln operations. They work in groups (Toli) and fill specific roles with different pay structures.

#### Worker Types & Roles:
| Role | Process | Description |
|---|---|---|
| **Pathera** | Pathair (Molding) | Molds raw clay into brick shapes |
| **Bharai Worker** | Bharai (Loading) | Loads raw bricks into kiln chambers |
| **Jalai Worker** | Jalayi (Firing) | Manages fuel and fire during cooking |
| **Nikasi Worker** | Nikasi (Unloading) | Removes cooked bricks from chambers |
| **Driver** | Transport | Operates vehicles; not production workers |
| **Other** | Administrative | General labor, maintenance, etc. |

#### Worker Management:
- **Toli (Work Group)**: Workers often form family-based groups. Managing by group is critical for collective wages and responsibilities.
- **Status**: Active (working this season) or Inactive (seasonal off-season).
- **Daily Wage**: Base daily rate determined by role and experience.
- **Peshgi Balance**: Opening debt at season start (see Khata section below).

### 2.3 Bricks: The Product Life Cycle

Bricks transition through states during production and storage:

#### Raw Stage: **Kacha (Green/Unburnt)**
- **Created**: After molding (Pathair) by a worker.
- **Storage**: Placed on drying ground (Phadda).
- **Vulnerability**: Exposed to rain damage (Kharaba).
- **Next Stage**: Transition to Bharai (loading) → kiln → cooking.

#### Cooked Stage: **Pakka (Burnt/Finished)**
- **Quality Grades (Post-firing)**:
  - **Awwal (Grade 1)**: Perfect bricks—deep red, sharp edges, metallic ring. Premium price.
  - **Doyum (Grade 2)**: Slightly irregular, partially burnt. Standard price.
  - **Soyum (Grade 3)**: Under-burnt, soft, light-colored. Lower price.
  - **Khenger (Over-burnt)**: Dark, vitrified, often misshapen. Used for foundations; lowest price.

#### Waste/Loss Categories:
- **Tota**: Broken pieces of cooked bricks, sold by the truckload for filling material.
- **Kharaba**: Rain-damaged raw (Kacha) bricks on the Phadda before kiln loading. These represent complete loss for the worker unless "re-molding" fees apply.

### 2.4 Units of Measurement

| Unit | Quantity | Use Case |
|---|---|---|
| **Hazaar** | 1,000 bricks | Base counting unit. Wages, rates, and profits calculated per Hazaar. |
| **Trolley** | 2,000 – 3,000 bricks (typical) | Common dispatch unit for sales. |
| **Truck** | 10,000+ bricks (typical) | Large dispatch unit. |
| **Tons** | Weight (for coal) | Fuel measurement; decimal quantities allowed. |

### 2.5 Chambers

The kiln's physical structure:
- **Count**: 30–32 chambers per Bull's Trench Kiln.
- **Status Cycle**: Idle → Loading (Bharai) → Firing (Jalayi) → Cooling → Ready for Unloading (Nikasi) → returns to Idle.
- **Tracking**: Each chamber's production history is critical for identifying breakage rates and unloading discrepancies.

---

## 3. Operational Workflows & Registers

### 3.1 Hazri (Daily Attendance Register)

**Purpose**: Track daily worker presence to ensure labor availability and document disputes about work completed.

**Data Tracked**:
- **Worker**: Individual ID.
- **Date**: Day of record.
- **Status**:
  - **P (Present)**: Full day worked (1.0 day credited).
  - **H (Half-day)**: 0.5 day worked.
  - **A (Absent)**: 0.0 day worked.
- **Kharchi**: Subsistence allowance given that day (optional, daily pocket money).

**Business Rules**:
- Attendance is marked daily, creating a historical audit trail.
- Half-day and absent marks may trigger penalties in seasonal settlements (determined by kiln policy).
- Kharchi is additional daily cash given for living expenses.

---

### 3.2 Khata (Financial Ledger / Debt Tracker)

**Purpose**: Manage the complete financial relationship between the kiln and each worker across a season.

**Debt Cycle Model**:
Each worker has a running balance that represents their net debt to the kiln:

$$\text{Total Debt} = (\text{Peshgi + Kharchi}) - \text{Total Earnings}$$

#### Components:

**Peshgi (Advance Loan)**:
- Large sum given at the season's start to cover worker relocation, housing, or family needs.
- Creates an opening **debt** balance.
- Example: Worker receives 50,000 PKR as Peshgi → initial balance is **−50,000** (they owe the kiln).

**Kharchi (Subsistence Cash)**:
- Small weekly or daily amounts for food and living expenses.
- Increases the debt.
- Tracked in Hazri register or separate transactions.

**Earnings (Production Income)**:
- Generated by producing bricks.
- Reduces the debt.
- Calculated per role:
  - **Pathair (Molding)**: Paid per 1,000 Kacha bricks molded. Example: 1,500 PKR per Hazaar.
  - **Bharai/Jalayi/Nikasi**: Often paid as daily wage or per completed Gher (full kiln round), or per 1,000 bricks processed.

**Seasonal Settlement**:
- At season end, `Total Debt` is calculated.
- If **Earnings > Debt**: Worker receives a payout (balance clears or carries forward as credit).
- If **Debt > Earnings**: Worker still owes; debt carries to next season or is negotiated for offset.

---

### 3.3 Production Tracking Registers

#### 3.3.1 Pathair Register (Molding Production)

**Purpose**: Log daily raw brick (Kacha) production by worker/Toli.

**Data Tracked**:
- **Date**: Day of molding.
- **Worker/Toli**: Who molded the bricks.
- **Kacha Count**: Number of raw bricks produced (integer, per Hazaar or total).
- **Earnings**: Count × Rate (per Hazaar).

**Business Impact**:
- Increases Kacha stock in inventory.
- Increases worker's earnings in Khata (reduces debt).

---

#### 3.3.2 Bharai Register (Loading Production)

**Purpose**: Track loading of raw bricks into kiln chambers.

**Data Tracked**:
- **Date**: Loading date.
- **Chamber ID**: Which chamber was loaded.
- **Kacha Loaded**: Quantity of raw bricks pushed into that chamber.

**Business Impact**:
- Confirms Kacha transition from storage to kiln.
- Provides baseline for Nikasi unloading (later compared for discrepancies).

---

#### 3.3.3 Nikasi Register (Unloading Production)

**Purpose**: Record cooked bricks retrieved from each chamber after firing.

**Data Tracked**:
- **Date**: Unloading date.
- **Chamber ID**: Which chamber was unloaded.
- **Cooked Grades**: Breakdown of unloaded bricks by quality:
  - Awwal count
  - Doyum count
  - Soyum count
  - Khenger count
  - Tota (waste) count

**Critical Calculation**:
- **Discrepancy Detection**: `Discrepancy = Bharai Count (chamber loading) − Total Unloaded`
  - If positive: Bricks are unaccounted for (potential theft, breakage, or error).
  - Flagged for investigation and Munshi follow-up.

**Business Impact**:
- Updates Pakka (cooked) brick inventory by grade.
- Reduces Kacha inventory.
- Logs waste (Tota) losses.

---

### 3.4 Khori (Sales & Gate Pass Register)

**Purpose**: Record every vehicle dispatch carrying finished bricks and money received.

**Data Tracked**:
- **Date**: Sale date.
- **Customer Name**: Buyer or distributor.
- **Vehicle Number**: Registration/ID of truck or tractor.
- **Vehicle Type**: Own vehicle vs. customer-provided.
- **Brick Type**: Which grade(s) sold (Awwal, Doyum, etc.).
- **Quantity**: Number of bricks sold (integer, per Hazaar or total).
- **Rate**: Price per Hazaar or per unit.
- **Total Amount**: Quantity × Rate; the inflow of cash.

**Business Rules**:
- Every gate pass must be recorded. This is the revenue register.
- Upon sale, corresponding quantity is **deducted from inventory**.
- Sales are the primary cash inflow to the kiln.

---

### 3.5 Fuel & Energy Management

#### Coal/Fuel Tracking:
- **Fuel Types**: Coal (primary), Diesel (for machinery), Petrol (for equipment).
- **Units**: Tons (coal, decimal support), Liters (liquids).
- **Storage**: Running fuel inventory with purchase and consumption logs.

#### Coal Rounds (Ghers):
- **Definition**: One complete rotation of fire through all 30–32 chambers (full cycle).
- **Tracking**:
  - Round number
  - Tons of coal fed
  - Start date
  - Chambers involved
  - Duration

**Business Logic**: 
- Fuel consumption efficiency (tons fed vs. bricks cooked) is tracked for operational analysis.
- Coal costs are deducted from seasonal profit.

#### Machinery Fuel Usage:
- Linked to specific equipment (Tractor-01, Generator-Main, Pump-01, etc.).
- Consumed via purchase/consumption logs.

---

## 4. Inventory Management

### 4.1 Brick Inventory
- **Kacha**: Raw bricks available for loading into kiln.
- **Cooked Grades** (Awwal, Doyum, Soyum, Khenger): Finished stock ready for sale.
- **Tota**: Waste bricks (less valuable, for filling material).

**Inventory Movements**:
- **In**: +Kacha from Pathair register; +Cooked from Nikasi register.
- **Out**: −Kacha from Bharai register; −Cooked from Khori (sales) register; −Kacha from Kharaba (loss); −Cooked from Tota (loss).

### 4.2 Fuel Inventory
- **Coal**: Tons; purchased bulk; consumed per Gher.
- **Diesel/Petrol**: Liters; purchased; consumed by specific machinery.

### 4.3 Clay (Mitti) Tracking
- **Inflow**: Truckloads of raw clay delivered to kiln.
- **Tracking**: Date, quantity (truckloads), source, notes.
- **Purpose**: Monitor raw material availability and seasonal supply chain.

---

## 5. Loss & Waste Management

### 5.1 Kharaba (Pre-Cooking Rain Loss)
- **When**: Kacha bricks destroyed on the Phadda (drying ground) by rain/flood.
- **Impact**: Total loss for the worker (usually unpaid unless re-molding is offered).
- **Tracking**: Date, quantity destroyed, cause, worker/area affected.

### 5.2 Tota (Post-Cooking Waste)
- **When**: Broken pieces discovered during Nikasi (unloading) or during packaging.
- **Impact**: Lower-grade waste product; sold for filling at minimal price.
- **Tracking**: Automatically logged in Nikasi register; quantity per chamber.

### 5.3 Loss Analysis
- **Kharaba Rate**: Percentage of Kacha lost to weather annually.
- **Tota Rate**: Percentage of cooked bricks lost to breakage per chamber or gher.
- **Trend Tracking**: Historical comparison to identify chamber weakness or seasonal patterns.

---

## 6. Business Rules & Constraints

### 6.1 Kiln Isolation & Multi-Kiln Support
- A system may manage multiple kilns (future expansion).
- All data is scoped by kiln_id: workers' Peshgi balances, inventory, sales—all are kiln-specific.
- Switching kilns requires changing the active context.

### 6.2 Integer Brick Counts
- All brick quantities are **integers**. No fractional bricks.
- Decimal support is limited to fuel (tons) and monetary amounts.

### 6.3 Temporal Data Integrity
- All transactions are **date-stamped** for audit trail and dispute resolution.
- Historical data is never deleted (only marked inactive if needed).
- Seasonal cutoffs are enforced: a new season clears Peshgi balances (or carries them forward) but maintains historical records.

### 6.4 Worker Seasonal Policy
- Workers are tied to kilns and seasons.
- Seasonal start/end dates define the period for Peshgi and earnings calculations.
- Off-season workers are marked Inactive but their records persist.

### 6.5 Discrepancy Investigation
- Nikasi discrepancies (missing bricks vs. Bharai) trigger alerts.
- These are tracked separately for investigation and accountability.

### 6.6 The Seasonal Settlement
- **Trigger**: End of operational season (defined by kiln management).
- **Process**:
  1. Lock further edits to historical data.
  2. Calculate each worker's final `Total Debt`.
  3. Generate settlement report: Payout due, debt remaining, or zero balance.
  4. Finalize and archive the season.
  5. Optionally, carry forward unpaid debt to next season.

---

## 7. Key Operational Scenarios

### Scenario A: Daily Molding & Loading Workflow
1. At dawn, patheras mold Kacha bricks and place them on the Phadda.
2. Pathair register is updated: Worker A molded 5,000 Kacha, earns 7,500 PKR.
3. Later, Bharai workers load mature Kacha from Phadda into Chamber #5.
4. Bharai register is updated: 5,000 Kacha loaded into Chamber #5.
5. Worker A's Khata decreases their debt by 7,500 (earnings increase).

### Scenario B: Unloading & Quality Assessment
1. After 3–4 days firing, Chamber #5 is ready for Nikasi (unloading).
2. Nikasi workers extract cooked bricks, sorting by grade:
   - 3,800 Awwal (perfect)
   - 900 Doyum (slightly chipped)
   - 150 Tota (waste)
   - **Total unloaded = 4,850 bricks**
3. Bharai record showed **5,000 loaded** → Discrepancy = 150 (1 Hazaar + 50 bricks missing/broken).
4. Nikasi register logged; Cooked inventory updated; Kacha inventory reduced by 5,000; Tota waste logged.

### Scenario C: Sales & Revenue
1. Customer orders 2,000 Awwal bricks at 1,200 PKR per Hazaar.
2. Khori register entry: 2 Hazaar Awwal, Rate 1,200, Total = 2,400 PKR.
3. Cooked inventory (Awwal) deducted by 2,000.
4. Cash is recorded as seasonal revenue.

### Scenario D: Worker Peshgi Settlement
1. Worker B joined season with Peshgi 40,000 PKR.
2. Over season:
   - Earnings from Pathair: 60,000 PKR.
   - Kharchi given: 8,000 PKR.
   - **Total Debt = (40,000 + 8,000) − 60,000 = −12,000** (Worker is owed 12,000 PKR).
3. At season end, settlement releases 12,000 PKR to Worker B.
4. Ledger is marked settled; data archived.

---

## 8. Data & Record Preservation

### Data Ownership & Durability
- The Munshi is the **data custodian**. All records are their responsibility.
- System must preserve all historical entries without loss.
- Regular backup mechanism (manual or automatic) to prevent data loss from hardware failure.

### Audit Trail
- Every transaction (attendance, earning, sale, loss) has a date and timestamp.
- Edits to past records are allowed (corrections) but should ideally log who made the edit and when (future feature).

### Privacy & Security
- Worker financial (Peshgi, earnings) and attendance data is sensitive.
- System must prevent unauthorized access on shared devices (future authentication layer).

---

## 9. User Interactions & Workflows

### The Munshi's Daily Routine
1. **Morning**: Mark attendance for workers present.
2. **Throughout Day**: Log Pathair production, Bharai loading, and Nikasi unloading as they occur.
3. **Afternoon**: Record any sales (Khori) and fuel purchases.
4. **Evening**: Verify daily totals, investigate discrepancies, and note any losses (Kharaba).

### End-of-Season Workflow
1. Stop all new entries.
2. Review and correct any outstanding discrepancies.
3. Check final inventory balances vs. sales.
4. Calculate each worker's final settlement.
5. Generate settlement summary (payout sheet, debt carry-over, etc.).
6. Archive the season; prepare for new season.

---

## 10. System Objectives

### Primary Goals
1. **Digitize the Munshi's Register**: Replace paper with a reliable, searchable digital system.
2. **Enable Accurate Settlements**: Track all earnings and deductions so workers receive fair, dispute-free payouts.
3. **Preserve Historical Data**: Create an indelible record for audits, corrections, and future analysis.
4. **Minimize Data Loss**: Work reliably in low-connectivity environments; never lose data due to network outages.
5. **Reduce Disputes**: Clear, timestamped records reduce worker–kiln conflicts over earnings and payments.

### Success Metrics
- Zero data loss over a season.
- All worker settlements completed with full auditability.
- Discrepancies (missing bricks) identified and investigated.
- Seasonal waste rates (Kharaba, Tota) calculated for operational insights.

---

## 11. Out-of-Scope (Future Enhancements)

These features are acknowledged but deferred:
- **Automated Inventory Deduction**: No system-triggered transitions from Kacha to Pakka; manual logging only.
- **Multi-Kiln Chain Management**: Managing multiple kilns from a single admin dashboard (future).
- **Worker Self-Service App**: Workers checking their own Peshgi balance via mobile (future).
- **Coal & Machinery Fuel Analysis**: Advanced burn-rate reports and predictions.
- **Weather Alerts**: Automated rain warnings to protect Kacha inventory.
- **Biometric Attendance**: Fingerprint or face-based attendance marking.
- **WhatsApp Integration**: Automated sharing of daily reports via messaging.
- **Multilingual UI**: Urdu, Punjabi language support (future localization).

---

## 12. Summary

The **Munshi App** is a focused tool to manage the financial and operational lifecycle of brick kiln workers across a season. It tracks attendance (Hazri), finances (Khata), production (Pathair/Bharai/Nikasi), sales (Khori), and losses (Kharaba/Tota). By maintaining accurate, timestamped records, it enables fair settlements and preserves the historical trail for the kiln's operations, all while functioning reliably in offline and low-connectivity environments.
