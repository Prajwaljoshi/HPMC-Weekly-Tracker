# HDFC Pension — Weekly Delivery Tracker Dashboard User Guide

**Audience:** Product Managers, Business Solutions (BSG) Leads, Engineering Leads, and Executive Stakeholders  
**Application Scope:** Unified Product & Engineering (`Sheet 1`) and Business Solutions / BSG (`Sheet 2`) Weekly Delivery Tracker

---

## 1. Overview & Client-Side Security Model

The **HDFC Pension — Weekly Delivery Tracker Dashboard** consolidates multi-sheet delivery workbooks into an interactive executive review workspace. It turns dense Excel columns—stacked revised dates, multi-line weekly remarks, nested delivery phases, and BSG gate stages—into scannable KPIs, timelines, blocker boards, and audit-ready detail drawers.

### 100% Client-Side Security Architecture
> [!IMPORTANT]
> **Zero Outbound Data Transmission:** All Excel/CSV/JSON parsing (`SheetJS`), filtering, editing, view-state persistence (`localStorage`), and PDF/Excel/CSV exports execute **100% inside local browser memory**. No proprietary workbook data or initiative remarks are uploaded to any external backend server.

| Capability | Where It Runs | Persistence Mechanism |
| :--- | :--- | :--- |
| Excel (`.xlsx` / `.xls`), `.csv`, `.json` parsing | In-browser via `SheetJS` (`xlsx`) | Browser `localStorage` (`hpmc_tracker_initiatives_v1`) |
| Dashboard title, sheet tab names & dark mode | In-browser state | Browser `localStorage` (`dashboardTitle`, `sheetNames`, `darkMode`) |
| Hidden rows & hidden summary cards/charts | In-browser state | Browser `localStorage` (`hiddenIds`, `hiddenSummary`, `kpiVisibleOnly`) |
| Snapshot sharing / publishing | Manual download of `tracker-data.json` | Optional static JSON (`./data/tracker-data.json`) |
| Executive PDF / Excel / CSV exports | Local browser print & Blob download | Saved directly to user's Downloads / Print dialog |

### 30-Second Quick Start
1. **Open** the dashboard (loads the published `./data/tracker-data.json` snapshot automatically if available, or the built-in baseline dataset).
2. **Import** your weekly Excel workbook via **`Import Excel / CSV`** or **`Update Data`** (`1. Import Excel / CSV / JSON`).
3. **Curate & Review** using sheet tabs, filters, meeting presets, row hide controls, and the slide-over Detail Drawer.
4. **Present or Export** using **`Presentation Mode`** for live leadership calls or **`Export Visible`** for PDF, `.xlsx`, and `.csv` snapshots.

---

## 2. Dashboard View — Feature-by-Feature Guide

![Full Dashboard Overview](./screenshots/01-dashboard-overview.png)
*Figure 1: Default Dashboard View (`Unified View (All Initiatives)`) showing the branded header, Executive Portfolio Summary KPIs and charts, filter bar, and main initiative table.*

### 2.1 Branded Header & Navigation Bar
1. **HDFC Pension Logo (Click-to-Reset):** Clicking the logo in the top-left resets the view to `Unified View (All Initiatives)`, switches back to `Table View`, and clears all active filters.
2. **Editable Dashboard Title & Timestamp:** Defaults to `Weekly Delivery Tracker Dashboard`. Click the title or the inline pencil icon to rename it (`Enter` or check saves; `Escape` or `×` cancels). Beneath it displays `Data Last Updated: <DD-MMM-YYYY>`. The browser tab title also updates dynamically to reflect the active sheet scope (`Product` / `BSG`) or `Presentation Mode`.
3. **Print / PDF Confidentiality Footer:** When exporting via **`PDF Executive Snapshot`**, a print-only header with the logo/scope/generation date and footer (`HDFC Pension — Internal & Confidential | Generated Locally`) are automatically applied in landscape layout.
4. **Top Action Toolbar:**
   - **`Dark` / `Light`:** Toggles dark mode (`html.dark`).
   - **`Update Data`:** Opens the 3-tab **Dashboard Data Update Mode** modal (Import, Add New Initiative, Publish to GitHub Pages).
   - **`Import Excel / CSV`:** Direct file picker for `.xlsx`, `.xls`, or `.csv` workbooks.
   - **Reset (`RotateCcw` icon):** Restores the built-in baseline dataset and default sheet names.
   - **`Export Visible`:** Dropdown menu for `PDF Executive Snapshot`, `Filtered Excel (.xlsx)`, and `Filtered CSV (.csv)`.
   - **`Presentation Mode`:** Enters distraction-free executive screen-sharing mode.

---

### 2.2 Executive Portfolio Summary (KPI Cards & Interactive Charts)

The collapsible **Executive Portfolio Summary** computes real-time metrics over either **visible items only** or the **full portfolio in scope**, controlled by the **`KPIs: Visible items only` / `KPIs: Full portfolio`** switch.

| KPI Card | Calculation & Definition | Click Behavior |
| :--- | :--- | :--- |
| **Total Initiatives** | Total initiatives in current KPI scope, with `active · done` sub-counts (`active = total - done`). | Resets Status filter to `All Statuses`. |
| **On Track** | Count and percentage (`%`) of initiatives with `Status = On Track`. | Toggles `On Track` status filter. |
| **Delayed / At Risk** | Count and percentage (`%`) of initiatives with `Status = Delayed`. | Toggles `Delayed` status filter. |
| **Active Blockers** | Count of initiatives with an explicit `Blocker (with Owner)` entry, plus `+N in remarks` for active non-Done items with remark-inferred dependencies. | Toggles `Blocker: Has Blocker / Dep` filter. |
| **Due 14d · Slipped** | Left: active (non-`Done`) items whose `Next Milestone Date` is within `-7` to `+14` days or whose latest `Planned End Date` is within `0` to `14` days of the review reference date. Right: items with `>1` date revision (`revised`). | Display card (click `Elements` menu or hover eye-off icon to hide/show). |

#### Interactive Charts & Summary Element Visibility
- **Stage Pipeline Distribution:** Horizontal bar chart across `Req Gathering`, `PRD`, `Dev`, `UAT`, `Live CUG`, `Live` (and `No Update` when present). Clicking any stage bar filters the table by that stage; click `Clear stage (...)` or the bar again to clear.
- **Status Breakdown by Project / Task-Owner:** Stacked horizontal bars (`Done`, `On Track`, `Delayed`, `Not Started`) grouped by `Project / Task-Owner`, showing total count and delayed count (e.g., `30 (1!)` or `2 (ok)`).
- **Hide / Show Individual Summary Elements:** Hover any KPI card or chart to click its Eye-off icon, or use **`Elements (7/7)`** to toggle individual cards/charts. Use **`Collapse` / `Expand Analytics`** to collapse the entire summary section during deep table reviews.

---

### 2.3 Sheet Switcher, Multi-Facet Filters & Column Customizer

![Sheet Tabs, Filters, and Column Customizer](./screenshots/02-sheet-tabs-and-filters.png)
*Figure 2: Sheet switcher (`Unified View (All Initiatives)`, `Tech_Initiatives`, `CR's`), view mode switcher, density toggle, multi-facet filter bar, and open `Columns (5)` popover.*

1. **Sheet View Switcher:**
   - **`Unified View (All Initiatives)`:** Combines both sheets into one portfolio view.
   - **Sheet 1 Tab** (defaults to `Product & Engineering Tracker`, or automatically displays your workbook/snapshot tab name such as `Tech_Initiatives`).
   - **Sheet 2 Tab** (defaults to `Business Solutions / BSG Tracker`, or displays your workbook/snapshot tab name such as `CR's`).
   - Click the **pencil icon** next to either sheet tab to rename it inline (`Enter` to save, `Escape` to cancel).
2. **Global Full-History Search:** Searches across `Sr`, `Initiative Name`, `Project / Owner`, `Stage`, `Status`, `Blocker`, `Call Notes`, **all historical lines in `Remarks`** (not just the latest line), and nested sub-phase remarks. Matching text is highlighted in amber, and matches inside older remarks display a **`Match in <Date>`** badge.
3. **Multi-Facet Filter Bar:** Filter simultaneously by **`All Projects / Owners`**, **`All Stages`**, **`All Statuses`**, **`Blocker: All / Has Blocker / Dep / No Blocker`**, and **`Planned End Date` range (`From` – `To`)**. Click **`Clear filters (N)`** to reset all active filters.
4. **Density & Column Visibility:**
   - Switch row padding between **`Compact`** and **`Comfortable`**.
   - Click **`Columns (N)`** to toggle 9 optional table columns (`Source Sheet Tag`, `Start Date`, `Actual End Date & Delta`, `Ageing (days)`, `Dev Effort`, `Blocker (with Owner)`, `Last Update`, `Next Milestone Date`, `Call Notes`) as well as all 9 **`BSG 9 Gate Columns`** (`Show All` / `Hide All` or individual gates).

---

### 2.4 Main Initiative Table, Hierarchy, Slippage & Inline Editing

![Table Hierarchy, Slippage, and Smart Remarks](./screenshots/03-table-hierarchy-and-slippage.png)
*Figure 3: Sheet 1 parent initiative (`Dashboard Phase 1 Implementation - 3 Data Points`) expanded to show nested `Development`, `UAT`, and `Go Live` sub-rows, stacked date slippage (`2 rev +17d`), RAG pills, inferred dependency tag, and Smart Remarks Preview.*

- **Unified `Project / Task-Owner` & Source Tagging:** Maps `Project` (Sheet 1) and `Task- Owner` (Sheet 2) into one sortable column, displaying a color-coded source sheet pill underneath when the dedicated `Source` column is hidden.
- **Collapsible Sheet 1 Sub-Milestone Hierarchy:** Rows with nested `Development`, `UAT`, and `Go Live` phases show a chevron (`>` / `v`) and a phase summary line. Expanding the row reveals each sub-phase's Stage, Status, Start Date, Planned End Date, and latest Remark.
- **Multi-Date Slippage Parser:** Stacked dates in `Planned End Date` (separated by newlines or `→` / `->`) automatically display the **latest planned date** plus a **`N rev +Xd`** pill comparing the latest date against the original baseline. Text statuses such as **`TBD`** or **`Awaited`** are highlighted in amber without false slippage.
- **Delivery Delta & Ageing:** When `Actual End Date` is recorded alongside a valid `Planned End Date`, the table computes an **`On date`**, **`Xd early`**, or **`+Xd late`** pill. When `Ageing (days)` is blank in the source sheet, ageing is computed automatically from `Start Date` to `Actual End Date` (or the review reference date).
- **Smart Remarks Preview:** Multi-line remarks are parsed reverse-chronologically so the table cell stays compact—showing only the latest **`[Date Badge]`** and summary text, plus **`+N older`** when earlier updates exist and **`Stale Update`** when an active (non-`Done`) item has no dated remark within the last 7 days.
- **Dashboard Add / Edit / Remove Controls:**
  - **Add Initiative:** Click **`+ Add Initiative`** in the top bar of the table card to open an inline Quick-Add form (`Sr`, `Initiative Name *`, `Sheet`, `Project / Owner`, `Stage`, `Status`, `Start Date`, `Planned End`).
  - **Edit Initiative Name:** Click the **pencil icon** next to an initiative's name (or in the `Actions` column) to edit the name inline (`Enter` or check saves; `Escape` or `×` cancels).
  - **Remove Initiative (With Confirmation):** Click the **trash icon (`Delete initiative`)** in the `Actions` column—or select multiple rows via checkboxes and click **`Delete Selected (N)`**—to permanently delete initiatives after confirming in the confirmation modal.

---

### 2.5 Secondary Executive Views (`Timeline View` & `Blocker Board`)

#### Timeline / Gantt View
![Delivery Timeline & Slippage Gantt](./screenshots/07a-timeline-gantt.png)
*Figure 4a: `Timeline View` plotting `Start Date` to latest `Planned End Date` bars against monthly gridlines and the dashed `Review Date (28 Nov)` line.*

- Plots active initiatives from `Start Date` to latest `Planned End Date` (or `Actual End Date`). Toggle **`Include Done / Historical Live`** in the top-right to include completed initiatives.
- **Red hollow circles (`Original Baseline`)** mark the original baseline planned date whenever a timeline has slipped, paired with a **`+Xd`** slippage indicator on the bar.
- Hover any initiative on the left rail to **Hide** or **Delete** (with confirmation), or click any bar/row to open its Detailed View drawer.

#### Blocker Board View
![Blocker Board](./screenshots/07b-blocker-board.png)
*Figure 4b: `Blocker Board` triaging `Active Blockers`, `Delayed Initiatives`, and `Dependencies in Remarks`.*

- Organizes risk items into three actionable columns:
  1. **`Active Blockers`:** Items with an explicit `Blocker (with Owner)` entry, highlighting owner and summary.
  2. **`Delayed Initiatives`:** Items marked `Delayed` that do not yet have an explicit blocker logged.
  3. **`Dependencies in Remarks`:** Non-delayed items whose remarks mention external/vendor/team dependencies (e.g., `Infobip (Vendor)`, `Engineering Team`, `Finance (CBA)`). Click **`Promote to Official Blocker`** on any card to move the inferred dependency directly into the official `Blocker (with Owner)` field.

---

## 3. Line-Item Hide / Unhide & Presentation Mode

### 3.1 Hiding, Restoring & Meeting Presets

![Hidden Items Manager Modal](./screenshots/04-hide-unhide-manager.png)
*Figure 5: `Hidden Line Items (2)` manager modal showing single-item `Restore` and `Restore All` controls alongside active `Hide Completed / Done` preset and `KPIs: Visible items only` scope toggle.*

1. **Hide a Single Row:** Hover over any row in Table, Timeline, or Blocker Board view (or open its Detail Drawer) and click the **Eye-off (`Hide line item during review`)** icon. Hiding a Sheet 1 parent row automatically hides its expanded/nested sub-milestones in the table.
2. **Bulk Hide via Checkboxes:** Use the row checkboxes (or header select-all checkbox) and click **`Hide Selected (N)`** in the filter bar.
3. **One-Click Meeting Presets:** Use the pill toggles in the filter bar to instantly focus the review:
   - **`Hide Completed / Done`**
   - **`Hide Not Started`**
   - **`Hide Sub-Milestones`**
   - **`Show Blockers & Delayed Only`**
4. **Manage Hidden Rows:** Click **`Hidden: X items`** in the bottom-right sticky dock to open the **Hidden Line Items** modal. Click **`Restore`** on an individual item or **`Restore All`** (also available directly in the bottom dock) to unhide everything.
5. **KPI Scope Toggle:** Switch **`KPIs: Visible items only`** ON to recalculate KPI cards and charts exclusively for currently visible rows, or OFF (**`KPIs: Full portfolio`**) to keep executive KPIs anchored to the full sheet scope.

> [!NOTE]
> **Persistence Behavior:** Hidden row IDs are stored in browser `localStorage` (`hpmc_tracker_hidden_v1`), so hidden selections persist across page reloads and snapshot syncs (`Sync Published`). When you import a brand-new Excel/CSV/JSON dataset via **`Import Excel / CSV`** or **`Update Data`**, hidden items and row selections are automatically reset so newly imported initiatives are never unintentionally concealed.

### 3.2 Presentation / Executive Mode

![Presentation Mode](./screenshots/08-presentation-mode.png)
*Figure 6: `Presentation Mode` active—compact header with logo and `Exit Presentation Mode` button, with upload/filter/edit/row-action controls hidden for clean screen sharing.*

Click **`Presentation Mode`** in the top-right header to enter leadership screen-sharing mode:
- **What stays visible:** Compact branded header (`52px` min-height), Dashboard Title, Executive Portfolio Summary KPIs & Charts, Sheet Switcher, View Mode Switcher (`Table` / `Timeline` / `Blocker Board`), and your curated visible rows (click any row to open read-only Detailed View).
- **What is hidden:** Dark mode toggle, `Update Data`, `Import Excel / CSV`, `Reset`, `Export Visible`, inline title/name edit pencils, `Elements` & `KPI Scope` toggles, `Compact/Comfortable` & `Columns` buttons, the entire Search/Filter/Presets bar, table checkboxes, `+ Add Initiative` bar, and row `Actions` icons.
- Click **`Exit Presentation Mode`** to return to full interactive controls.

---

## 4. Detailed View (Slide-Over Activity Timeline Drawer)

Click any initiative name, `Planned End` revision pill, `Blocker / Dependency` pill, `Latest Remark` cell, or the `MessageSquare` (`View History & Details`) icon to open the **Slide-Over Detail Drawer**. Click the **`×`** button in the top-right header to close it.

### 4.1 Sheet 1 (Product & Engineering) Detailed View

![Sheet 1 Detailed View Drawer](./screenshots/05-detail-view-sheet1.png)
*Figure 7: Sheet 1 Detailed View for `Dashboard Phase 1 Implementation - 3 Data Points` showing header edit controls, pinned Blocker & Leadership Call Notes cards, Planned End Date Revision History, Nested Delivery Phases, and the Activity & Weekly Remarks Timeline.*

1. **Header Metadata Strip & Actions:**
   - Displays **`Sr #<no>`**, Source Sheet badge, Current Stage pill, RAG Status badge, **`Initiative Name`**, **`Project / Task-Owner`**, **`Dev Effort`** (when recorded), and **`Ageing`** (labeled `(computed)` when derived from Start Date).
   - **Edit Initiative Name:** Click the initiative title or the **pencil icon** next to it to edit the name inline (`Enter` / check saves; `Escape` / `×` cancels), or click **`Edit Fields`** to edit `Initiative Name`, `Current Stage`, `Status`, `Start Date`, `Actual End Date`, `Dev Effort`, `Last Update Tag`, `Next Milestone Date`, and `Planned End Date History` together.
   - **Header Visibility & Delete Controls:** Click **Eye-off** to hide the item from review, or click the **Trash** icon to permanently delete the initiative (prompts for confirmation).
2. **Key Dates Grid:** Displays **`Start Date`**, **`Planned End`**, **`Actual End`** (with delivery delta badge such as `5d early` or `+55d late`), and **`Next Milestone`** (with `Last Update` tag). Hovering any populated Key Date card reveals a delete icon (prompts for confirmation before clearing).
3. **Pinned `Blocker (with Owner)` & `Leadership Call Notes`:**
   - Editable directly inside the drawer (`Save Changes` persists edits locally).
   - When an initiative has an inferred remark dependency and no explicit blocker yet, click **`Use Remark Dependency`** to copy it into the official Blocker field.
   - Clicking the delete (`Trash`) icon on either card—or clearing an existing note/date in **`Edit Fields`** and saving—prompts for confirmation before deleting.
4. **Planned End Date Revision History:** Appears automatically whenever 2 or more planned dates exist. Shows the crossed-out baseline and intermediate dates leading (`→`) to the active target date, a **`+N days slipped vs baseline`** badge when slipped, and a per-date **`×`** button to remove an individual revision (with confirmation).
5. **Nested Delivery Phases (Sheet 1 Only):** Lists `Development`, `UAT`, and `Go Live` sub-phases with their own Stage, Status, Start Date, Planned Date (plus baseline if revised), and phase-specific remarks.
6. **Activity & Weekly Remarks Timeline:**
   - Reverse-chronological vertical timeline with **`LATEST`** tag on the newest entry and **`Stale Update (Nd ago)`** warning badge when active items have not had a dated update in `>7` days.
   - Type a new dated update (e.g., `28 Nov: UAT sign-off completed`) and click **`+ Add`** (or press `Enter`) to prepend it immediately.
   - Hover any remark to **Edit** its date badge and text inline, or click **Delete** (`Trash`) to remove it after confirming in the confirmation dialog.

---

### 4.2 Sheet 2 (BSG / Cross-Functional) Detailed View

![Sheet 2 Detailed View Drawer](./screenshots/06-detail-view-sheet2.png)
*Figure 8: Sheet 2 Detailed View for `Zoho Mail Management` showcasing the 6-date revision trail (`+119 days slipped vs baseline`), horizontal `BSG 9-Gate Delivery Stepper`, and 6-entry vertical remarks timeline.*

- **BSG 9-Gate Delivery Stepper:** Renders the 9 standard BSG governance gates horizontally across the drawer:
  1. `Req` (`Req Gathering`)
  2. `PRD` (`PRD Creation`)
  3. `Sign-off` (`PRD Signed Off`)
  4. `Effort` (`Dev Effort`)
  5. `Budget` (`Budget Approval`)
  6. `Vendor` (`Vendor Onboarding`)
  7. `Dev` (`Development`)
  8. `UAT` (`UAT`)
  9. `Live` (`Go Live`)
- **Gate Status Resolution:** If explicit gate values exist in the imported Sheet 2 columns, they are styled as `done` (green checkmark), `active` (blue badge), or `pending`. When gate columns are blank, the stepper automatically infers progress (`Passed`, `Current Gate`, `Pending`, or `Completed` when `Status = Done`) from the initiative's `Current Stage`.

---

### 4.3 Delete Confirmations Across the Dashboard

To prevent accidental data loss during live review meetings, **every delete action** opens a confirmation modal displaying the item or value being removed before committing:
- **Dashboard Initiatives:** Deleting a row from Table, Timeline, Blocker Board, or Detail Drawer, or bulk deleting via **`Delete Selected (N)`**.
- **Comments / Remarks:** Deleting any entry from the **Activity & Weekly Remarks Timeline**.
- **Notes:** Deleting **`Blocker (with Owner)`** or **`Leadership Call Notes`** via their trash buttons, or clearing existing note text and clicking **`Save Changes`**.
- **Dates:** Deleting **`Start Date`**, **`Planned End`**, **`Actual End`**, **`Next Milestone`**, removing an individual entry in **`Planned End Date Revision History`**, or clearing existing date fields in **`Edit Fields`** before saving.

---

## 5. Data Schema & Complete Column Mapping Reference

The client-side Excel/CSV parser (`parseUploadedSpreadsheet` in `src/utils/spreadsheetIo.ts`) matches headers case-insensitively (ignoring punctuation/spaces) and maps them as follows:

| Source Sheet | Excel Column Header (Aliases) | Parsing & Formatting Rule | Where Displayed |
| :--- | :--- | :--- | :--- |
| **Both** | `Sr No.` (`Sr No`, `SrNo`, `Sr`) | String/numeric serial; blank `Sr No.` + `Development`/`UAT`/`Go Live` on Sheet 1 attaches as a nested sub-row to the previous parent. | Table `Sr` col, Drawer header, Board/Timeline cards |
| **Both** | `Initiative name` (`Initiative Name`, `Initiative`) | Required text; sub-phase keywords (`Development`, `UAT`, `Go Live`) become nested `subRows` on Sheet 1. | Table `Initiative` col, Drawer header, Charts/Search |
| **Both** | `Project` / `Task- Owner` (`Task-Owner`, `Project / Task-Owner`) | Unified into `ownerOrProject`; defaults to `BSG` on Sheet 2 or `Unassigned` on Sheet 1 if blank. | Table `Project / Owner` col, Owner filter, Owner chart |
| **Both** | `Current Stage` (`Stage`) | Normalized to `Req Gathering`, `PRD`, `Dev`, `UAT`, `Live CUG`, `Live`, or `No Update`. | Table `Stage` col, Stage chart, BSG Gate Stepper |
| **Both** | `Status` | Normalized to `Done`, `On Track`, `Delayed`, or `Not Started`. | Table `Status` col, KPI cards, Timeline/Board |
| **Both** | `Start Date` | Flexible date parser (`DD-MMM-YY`, `M/D/YYYY`, `YYYY-MM-DD`, `DD MMM`, `TBD`, `Awaited`). | Table (`Columns`), Drawer Key Dates, Timeline |
| **Both** | `Planned End Date` | Splits multi-line or `→` stacked dates into baseline → latest; tracks `revisionCount` & `slippageDays`; preserves `TBD` / `Awaited`. | Table `Planned End`, Drawer Revision Trail, Timeline |
| **Both** | `Actual End Date` | Flexible date parser; computes `On date`, `Xd early`, or `+Xd late` against latest `Planned End Date`. | Table (`Columns`), Drawer Key Dates |
| **Both** | `Ageing (days)` (`Ageing`) | Uses numeric sheet value if present; otherwise auto-computes days from `Start Date` to `Actual End` (or review reference date). | Table (`Columns`), Drawer header |
| **Both** | `Dev Effort` | Free-text effort value (e.g., person-days). | Table (`Columns`), Drawer header & `Edit Fields` |
| **Both** | `Remarks` | Splits by newline; parses `DD MMM:` / `DD MMM-` prefixes into reverse-chronological dated nodes (`Note` for undated lines); flags `Stale Update` if `>7` days old on non-`Done` items; infers vendor/team dependencies. | Table `Latest Remark`, Drawer Timeline, Search, Blocker Board |
| **Both** | `Blocker (with Owner)` (`Blocker`) | Parses `Owner: Summary`, `[Owner] Summary`, `Summary (Owner)`, or `Owner - Summary`. | Table (`Columns`), Drawer Pinned Blocker, KPI, Blocker Board |
| **Both** | `Last Update` | Short stage/tag label (e.g., `PRD`). | Table (`Columns`), Drawer `Next Milestone` badge |
| **Both** | `Next Milestone Date` | Flexible date parser; highlights `overdue` (`<0` days on non-`Done`) in rose and `due-soon` (`0–7` days) in amber. | Table (`Columns`), Drawer Key Dates, KPI (`Due 14d`) |
| **Both** | `Call Notes` | Multi-line leadership call notes & action items. | Table (`Columns`), Drawer Pinned Call Notes |
| **Sheet 2 Only** | `Req Gathering`, `PRD creation`, `PRD signed off`, `Dev Effort`, `Budget approval`, `Vendor Onb`, `Development`, `UAT`, `Go Live` | Captured per gate key; classified as `done` (`done`/`complete`/`sign`/`live`/date), `active` (`progress`/`active`/`wip`), or `pending`. | Table (`Columns` → BSG 9 Gate Columns), Drawer 9-Gate Stepper |

---

## 6. Weekly Data Update SOP, View Sharing & Exports

![Local Upload and Snapshot Modal](./screenshots/09-local-upload-and-export.png)
*Figure 9: `Dashboard Data Update Mode` modal (`1. Import Excel / CSV / JSON`) showing local browser-only file processing, `Sync Published`, and `Reset Baseline` controls.*

### 6.1 30-Second Weekly Update SOP
1. **Update Workbook Locally:** Update your internal secured `.xlsx` workbook (keeping Sheet 1 and Sheet 2 tab names and column headers intact).
2. **Load Into Dashboard:** Click **`Import Excel / CSV`** in the header—or open **`Update Data` → `1. Import Excel / CSV / JSON`**—and select your `.xlsx`, `.xls`, `.csv`, or `tracker-data.json` file. All parsing runs strictly in browser memory, and Excel sheet tab names are captured automatically.
3. **Verify & Curate:** Confirm the imported initiative counts, review any new `Stale Update` or `+N rev` flags, add or edit initiatives/notes in the dashboard or Detail Drawer, and hide completed/off-scope rows if needed.
4. **Publish or Share Snapshot (Optional):** Open **`Update Data` → `3. Publish to GitHub Pages`** and click **`Download tracker-data.json`** to export the consolidated dataset (`initiatives` + `sheetNames` + `updatedAt`). Teams hosting on static GitHub Pages can commit `public/data/tracker-data.json` so stakeholders load the latest snapshot automatically via **`Sync Published`** / **`Reload Published JSON`**, or colleagues can load the `.json` file locally via Tab 1.
5. **Export Meeting Snapshots (`Export Visible`):**
   - **`PDF Executive Snapshot`:** Opens the browser Print/Save-as-PDF dialog in landscape layout, automatically stripping all interactive buttons/filters and exporting only currently visible rows.
   - **`Filtered Excel (.xlsx)`:** Downloads `portfolio-weekly-tracker.xlsx` containing only visible rows and computed columns (`Delivery Delta`, `Revisions Count`, `Slippage (days)`, `All Remarks`).
   - **`Filtered CSV (.csv)`:** Downloads `portfolio-weekly-tracker.csv` (UTF-8 BOM encoded for clean Excel opening) for visible rows.

### 6.2 Quick Troubleshooting Table

| Symptom / Edge Case | Likely Cause | Resolution |
| :--- | :--- | :--- |
| **Sheet tab names changed after import** | Excel sheet tab names are captured automatically on `.xlsx` upload (detecting Sheet 2 via `bsg` in tab name or BSG-specific headers). | Click the **pencil icon** beside either sheet tab to rename it inline, or verify tab order (`Sheet 1` first, `Sheet 2` second). |
| **Hidden rows reappeared after uploading new Excel** | Importing a fresh workbook resets `hiddenIds` so new/updated rows are not accidentally hidden. | Re-apply one-click **Meeting Presets** (`Hide Completed / Done`) or hide rows for the session. |
| **Dates display raw text or no slippage badge** | Date string is `TBD`, `Awaited`, or uses an unrecognized format (e.g., typo in month name). | Standardize dates to `DD-MMM-YY` (e.g., `28-Nov-26`), `M/D/YYYY`, or `YYYY-MM-DD`, with one date per line for revisions. |
| **Sheet 1 sub-rows not nesting under parent** | `Sr No.` cell on the sub-row was populated, or phase name was not `Development`, `UAT`, or `Go Live`. | Leave `Sr No.` blank on Sheet 1 child phase rows and use exact phase names (`Development`, `UAT`, `Go Live`). |
| **Browser shows stale edits instead of newly published `tracker-data.json`** | `localStorage` flag `hpmc_tracker_local_dirty_v1` is `true` to protect unexported local edits. | Open **`Update Data` → `Sync Published`** (or click **`Reset`** in the header) to pull the latest published snapshot or baseline. |
| **Need a completely fresh browser state** | Cached `localStorage` keys (`hpmc_tracker_*`) retain prior edits/titles/hidden items. | Click the **`Reset`** (`RotateCcw`) button in the top bar, or clear site data in browser DevTools (`Application → Local Storage`). |
