# Spec Delta

## Purpose

Define account creation, authentication, sessions, profiles and access boundaries for Mix Bazar customers and authorized staff.

## ADDED Requirements

### Requirement: Customer can create an account
The system SHALL allow a customer to create an account with name, email, phone and password, rejecting duplicate emails and invalid required data.

#### Scenario: Successful registration
- **WHEN** a visitor submits valid name, unique email, phone and password
- **THEN** the system creates the account and customer profile and establishes an authenticated session

#### Scenario: Duplicate email
- **WHEN** a visitor submits an email already associated with an account
- **THEN** the system rejects registration with a user-safe conflict error and does not create a second account

### Requirement: Customer can sign in with email and password
The system SHALL authenticate a registered customer using email and password and SHALL not reveal whether only the email or only the password was incorrect.

#### Scenario: Successful sign-in
- **WHEN** the customer submits valid credentials
- **THEN** the system establishes a session and returns the authenticated user context

#### Scenario: Invalid credentials
- **WHEN** the customer submits invalid credentials
- **THEN** the system rejects the attempt with a generic authentication error

### Requirement: Account is required to submit a request
The system SHALL require an authenticated customer before creating a purchase request, while allowing unauthenticated visitors to browse and prepare cart or basket state.

#### Scenario: Visitor starts finalization
- **WHEN** an unauthenticated visitor attempts to submit a request
- **THEN** the system requires sign-in or registration and preserves the prepared cart or basket state

#### Scenario: Authenticated customer finalizes
- **WHEN** an authenticated customer submits a valid request
- **THEN** the created request is associated with that customer account

### Requirement: Customer can access only their own account data
The system SHALL restrict customer profile and request history access to the authenticated customer who owns the data.

#### Scenario: Customer opens own history
- **WHEN** an authenticated customer requests their account or request history
- **THEN** the system returns only data owned by that customer

#### Scenario: Customer requests another customer's data
- **WHEN** a customer attempts to access another customer's profile or request
- **THEN** the system denies access without disclosing the protected data

### Requirement: Staff access is role controlled
The system SHALL distinguish customer, staff and administrator access and SHALL restrict administrative operations to authorized staff roles.

#### Scenario: Staff opens administration
- **WHEN** an authenticated staff member accesses an allowed administrative operation
- **THEN** the system permits the operation according to the staff role

#### Scenario: Customer opens administration
- **WHEN** a customer accesses an administrative operation
- **THEN** the system denies the operation
