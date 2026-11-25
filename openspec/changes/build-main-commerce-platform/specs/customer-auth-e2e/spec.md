# Spec Delta

## Purpose

Define browser-level acceptance scenarios that prove customer authentication works across the production web app and API.

## ADDED Requirements

### Requirement: E2E covers successful registration
The browser test suite SHALL verify that a new customer can register with valid data and reaches an authenticated destination.

#### Scenario: Customer registers
- **WHEN** the test fills name, email, phone and password and submits registration
- **THEN** the web leaves the registration screen and the authenticated session is available

### Requirement: E2E covers successful sign-in
The browser test suite SHALL verify that a registered customer can sign in and see authenticated account state.

#### Scenario: Customer signs in
- **WHEN** the test submits valid email and password
- **THEN** the web navigates to the intended destination and shows authenticated state

### Requirement: E2E covers invalid authentication
The browser test suite SHALL verify that invalid registration and sign-in attempts remain on the authentication flow with safe feedback.

#### Scenario: Invalid sign-in
- **WHEN** the test submits incorrect credentials
- **THEN** the web stays on the sign-in flow and shows a generic error without exposing server internals

#### Scenario: Invalid registration
- **WHEN** the test submits invalid registration data
- **THEN** the web shows validation feedback and does not create an account

### Requirement: E2E covers session persistence and logout
The browser test suite SHALL verify that a session persists across navigation and is removed by logout.

#### Scenario: Session persists
- **WHEN** the test signs in and reloads a protected destination
- **THEN** the authenticated state remains available

#### Scenario: Customer logs out
- **WHEN** the authenticated customer chooses to leave the account
- **THEN** the session is invalidated and protected account state is no longer available

### Requirement: E2E covers protected access
The browser test suite SHALL verify that unauthenticated visitors cannot complete a request or access customer-only resources.

#### Scenario: Visitor reaches protected flow
- **WHEN** an unauthenticated visitor opens a protected finalization route
- **THEN** the web redirects to authentication and preserves the destination

#### Scenario: Customer cannot access administration
- **WHEN** a customer opens an administrative route
- **THEN** the web and API deny access without exposing administrative data
