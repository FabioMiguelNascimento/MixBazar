# Spec Delta

## Purpose

Define how customers collect products, compose personalized baskets and submit purchase requests without online payment.

## ADDED Requirements

### Requirement: Customer can prepare a cart
The system SHALL allow a visitor or customer to add valid products and baskets to a cart, change quantities and remove items before submission.

#### Scenario: Add product to cart
- **WHEN** a visitor selects an available product and quantity
- **THEN** the system adds the item to the cart with the selected options and calculated subtotal

#### Scenario: Change cart quantity
- **WHEN** a customer changes an item quantity to a valid value
- **THEN** the system recalculates the cart subtotal

### Requirement: Customer can compose a mixed basket
The system SHALL allow a customer to create a named basket containing products from different categories and applicable complementary options.

#### Scenario: Add products from different categories
- **WHEN** a customer adds flowers, gifts and other valid products to the same basket
- **THEN** the system keeps all selected items under that basket

#### Scenario: Add basket complement
- **WHEN** a customer chooses an available complement such as packaging or a card
- **THEN** the system includes the complement and its value in the basket total

### Requirement: Customer can review the request
The system SHALL present the selected products, quantities, options, basket composition, customer data and calculated totals before request submission.

#### Scenario: Review valid request
- **WHEN** the customer opens the review step with valid items
- **THEN** the system displays a complete summary and allows submission

#### Scenario: Review has unavailable item
- **WHEN** an item is no longer available during review
- **THEN** the system blocks submission and identifies the item that must be removed or changed

### Requirement: Request preserves commercial snapshots
The system SHALL store the product name, selected options, quantity and unit price at the moment a request is submitted.

#### Scenario: Product price changes later
- **WHEN** a product price changes after a request is submitted
- **THEN** the historical request retains the original item price and total

### Requirement: Request submission does not process payment
The system SHALL create a purchase request without charging the customer or requiring a payment gateway.

#### Scenario: Submit request
- **WHEN** an authenticated customer confirms a valid review
- **THEN** the system records the request with initial status `REQUESTED` and no payment transaction

### Requirement: System generates WhatsApp handoff
The system SHALL generate a human-readable WhatsApp message containing the request identifier, customer name, items, totals and relevant delivery or pickup information.

#### Scenario: Generate handoff
- **WHEN** a request is successfully recorded
- **THEN** the system provides a WhatsApp target or URL with the request summary encoded for the customer to send

#### Scenario: Handoff is repeated
- **WHEN** the customer opens the WhatsApp handoff again for the same request
- **THEN** the system reuses the recorded request data and does not create a duplicate request
