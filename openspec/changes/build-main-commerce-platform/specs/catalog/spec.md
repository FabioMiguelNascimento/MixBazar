# Spec Delta

## Purpose

Define the product catalog used by customers to discover products and by authorized staff to maintain the items offered by Mix Bazar.

## ADDED Requirements

### Requirement: Customer can browse the catalog
The system SHALL allow visitors and customers to list active categories and products and to filter products by category or search text.

#### Scenario: Browse active products
- **WHEN** a visitor opens the catalog
- **THEN** the system returns active products organized with their category, primary image and current price

#### Scenario: Filter catalog
- **WHEN** a visitor selects a category or submits search text
- **THEN** the system returns only matching active products

### Requirement: Customer can view product details
The system SHALL provide a product detail view with description, images, current price, category and applicable variations or options.

#### Scenario: Product has options
- **WHEN** a customer opens a product with variations or options
- **THEN** the system displays the available choices and their effects on the selection

#### Scenario: Product is unavailable
- **WHEN** a customer opens an inactive or unavailable product
- **THEN** the system does not allow it to be added to a new cart or basket and communicates that it is unavailable

### Requirement: Staff can manage catalog records
The system SHALL allow authorized staff to create, update, activate, deactivate and organize categories and products.

#### Scenario: Staff creates a product
- **WHEN** authorized staff submits valid product data and category association
- **THEN** the system stores the product and makes it available according to its active state

#### Scenario: Staff deactivates a product
- **WHEN** authorized staff deactivates a product
- **THEN** the product is excluded from new catalog selections while existing request snapshots remain unchanged

### Requirement: Product selections are validated
The system SHALL validate that selected variations and options belong to the product and are currently available before accepting a cart, basket or request item.

#### Scenario: Valid product selection
- **WHEN** a customer selects available options belonging to the product
- **THEN** the system accepts the selection for the prepared item

#### Scenario: Invalid product selection
- **WHEN** a customer submits an option that does not belong to the product or is unavailable
- **THEN** the system rejects the item and does not add the invalid selection
