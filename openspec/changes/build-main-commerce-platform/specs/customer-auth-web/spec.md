# Spec Delta

## Purpose

Define the production web experience for customer registration, sign-in and session-aware navigation in the Mix Bazar application.

## ADDED Requirements

### Requirement: Web provides customer registration
The web application SHALL provide a Portuguese registration form for name, email, phone and password using the shared validation contract.

#### Scenario: Valid registration form
- **WHEN** the visitor submits valid registration data
- **THEN** the web calls the authentication API, stores the returned session cookie and navigates to the requested destination

#### Scenario: Invalid registration form
- **WHEN** the visitor submits invalid registration data
- **THEN** the web shows field or form feedback and does not send invalid data as a registration request

### Requirement: Web provides customer sign-in
The web application SHALL provide a Portuguese sign-in form for email and password with a generic error state.

#### Scenario: Successful sign-in
- **WHEN** the visitor submits valid credentials
- **THEN** the web navigates to the requested destination and refreshes session-aware content

#### Scenario: Failed sign-in
- **WHEN** the API rejects the credentials
- **THEN** the web shows a user-safe authentication message without displaying raw API messages

### Requirement: Web displays session-aware state
The web application SHALL expose a session lookup and use it to show authenticated or unauthenticated navigation states.

#### Scenario: Session exists
- **WHEN** the web loads with a valid session cookie
- **THEN** it can display the authenticated customer's name and account actions

#### Scenario: Session is absent
- **WHEN** the web loads without a valid session cookie
- **THEN** it displays entry points for sign-in or registration and does not expose protected actions

### Requirement: Web preserves prepared state during authentication
The web application SHALL preserve the visitor's prepared cart or basket state and the intended destination while authentication is in progress.

#### Scenario: Visitor is redirected to sign-in
- **WHEN** a visitor starts a protected finalization flow
- **THEN** the web sends them to authentication with the intended destination preserved

#### Scenario: Authentication succeeds after redirect
- **WHEN** the visitor completes sign-in or registration
- **THEN** the web returns to the preserved destination without discarding the prepared state

### Requirement: Web follows Mix Bazar interface rules
Authentication screens SHALL use Portuguese copy, accessible labels, visible focus states, Phosphor icons and one primary Jungle action per screen.

#### Scenario: Keyboard and assistive navigation
- **WHEN** a customer uses keyboard navigation or assistive technology
- **THEN** fields have labels, validation feedback is announced and the primary action is reachable
