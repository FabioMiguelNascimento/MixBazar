# Spec Delta

## Purpose

Define safe import of ConnectPlug spreadsheet exports into the Mix Bazar database without requiring a direct ConnectPlug API.

## ADDED Requirements

### Requirement: Staff can submit a ConnectPlug file
The system SHALL allow authorized staff to submit a supported XLSX or CSV export for a declared data type such as products or customers.

#### Scenario: Supported file
- **WHEN** staff submits a readable supported file and data type
- **THEN** the system creates an import run and starts validation

#### Scenario: Unsupported file
- **WHEN** staff submits an unsupported, unreadable or undeclared file
- **THEN** the system rejects the file with an actionable validation error and creates no data changes

### Requirement: Import validates before applying changes
The system SHALL validate required columns, identifiers, formats and row consistency before applying imported changes.

#### Scenario: Valid import
- **WHEN** all required rows pass validation
- **THEN** the system applies the import and reports inserted, updated and ignored records

#### Scenario: Invalid rows
- **WHEN** one or more rows fail validation
- **THEN** the system reports rejected rows and errors without allowing invalid values to overwrite valid platform data

### Requirement: Import is idempotent
The system SHALL use the original ConnectPlug identifier to update matching records and SHALL not create duplicates when the same file is imported more than once.

#### Scenario: Reimport same file
- **WHEN** staff imports the same dataset twice
- **THEN** the second import does not duplicate products or customers

#### Scenario: Existing external record
- **WHEN** an imported row matches an existing external identifier
- **THEN** the system updates only fields owned by the ConnectPlug import

### Requirement: Platform-owned data is protected
The system SHALL keep Mix Bazar-owned data, including favorites, baskets, carts, requests and request history, outside the fields overwritten by ConnectPlug imports.

#### Scenario: Product import after customer activity
- **WHEN** staff imports an updated product or customer record
- **THEN** existing platform-owned relationships and request snapshots remain unchanged

### Requirement: Import history is available
The system SHALL record each import's file metadata, type, actor, start and completion state, counts and validation errors.

#### Scenario: Staff reviews import
- **WHEN** authorized staff opens import history
- **THEN** the system displays the result and diagnostics for each import run

### Requirement: Browser automation is optional
The system SHALL support manual file submission independently of any browser automation used to obtain files from ConnectPlug.

#### Scenario: Automation unavailable
- **WHEN** the ConnectPlug download automation is unavailable
- **THEN** staff can still import a manually downloaded valid file
