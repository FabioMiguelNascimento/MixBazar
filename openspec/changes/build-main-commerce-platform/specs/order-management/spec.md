# Spec Delta

## Purpose

Define customer visibility and staff management for purchase requests from initial submission through completion or cancellation.

## ADDED Requirements

### Requirement: Request uses an explicit lifecycle
The system SHALL support the statuses `REQUESTED`, `IN_SERVICE`, `CONFIRMED`, `PREPARING`, `COMPLETED` and `CANCELLED`, with Portuguese labels in user interfaces.

#### Scenario: New request
- **WHEN** an authenticated customer submits a valid request
- **THEN** the request starts in `REQUESTED`

#### Scenario: Request is cancelled
- **WHEN** an authorized staff member cancels a request according to the business rules
- **THEN** the request changes to `CANCELLED` and is no longer treated as active

### Requirement: Status transitions are controlled
The system SHALL allow only valid status transitions and SHALL reject unauthorized or out-of-order changes.

#### Scenario: Staff advances service
- **WHEN** authorized staff advances a request from a valid current status
- **THEN** the system updates the status and records the transition

#### Scenario: Invalid transition
- **WHEN** a user attempts a transition not allowed from the current status
- **THEN** the system rejects the change and preserves the current status

### Requirement: Status history is recorded
The system SHALL record each status transition with the previous status, new status, actor, timestamp and optional note.

#### Scenario: Transition is recorded
- **WHEN** an authorized staff member changes a request status
- **THEN** the system appends an immutable history entry for that change

### Requirement: Customer can track own requests
The system SHALL allow an authenticated customer to list and open only their own requests, including current status, items, totals and relevant history.

#### Scenario: Customer tracks request
- **WHEN** a customer opens one of their requests
- **THEN** the system displays the request snapshot and current service status

#### Scenario: Customer has no requests
- **WHEN** an authenticated customer opens request history without submitted requests
- **THEN** the system returns an empty state without an error

### Requirement: Staff can manage requests
The system SHALL allow authorized staff to list, filter, open and update requests while preserving the request snapshot.

#### Scenario: Staff filters requests
- **WHEN** staff filters requests by status or customer
- **THEN** the system returns matching requests available to that staff member

#### Scenario: Staff updates request
- **WHEN** staff changes a request to a valid next status
- **THEN** the customer-visible status changes and the history is updated
