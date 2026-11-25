# Spec Delta

## Purpose

Define the server-side authentication contract that protects Mix Bazar accounts, customer data and future purchase requests.

## ADDED Requirements

### Requirement: API accepts customer registration
The API SHALL accept name, email, phone and password for customer registration and SHALL reject invalid or duplicated account data.

#### Scenario: Valid registration request
- **WHEN** the API receives valid registration data with a unique email
- **THEN** it creates the authentication user and customer profile and returns a successful session response

#### Scenario: Invalid registration request
- **WHEN** the API receives missing, malformed or too-short registration data
- **THEN** it returns `success: false` with `code: VALIDATION_ERROR` and field details

### Requirement: API authenticates customers
The API SHALL accept email and password credentials and SHALL return a generic authentication error for invalid credentials.

#### Scenario: Valid credentials
- **WHEN** the API receives credentials for an existing account
- **THEN** it creates or refreshes the authenticated session and returns the authenticated user context

#### Scenario: Invalid credentials
- **WHEN** the API receives an unknown email or incorrect password
- **THEN** it rejects the request without revealing which credential failed

### Requirement: API exposes the current session
The API SHALL provide the current authenticated user and session when a valid session cookie is supplied.

#### Scenario: Valid session
- **WHEN** a request includes a valid session cookie
- **THEN** the API returns the current user, role and session metadata in a success response

#### Scenario: Missing or expired session
- **WHEN** a request has no valid session cookie
- **THEN** the API returns `success: false` with `code: UNAUTHORIZED`

### Requirement: API protects customer resources
The API SHALL require authentication and ownership checks for customer profile and future customer-owned resources.

#### Scenario: Customer accesses own resource
- **WHEN** an authenticated customer requests a resource owned by their user ID
- **THEN** the API permits the request

#### Scenario: Customer accesses another resource
- **WHEN** an authenticated customer requests a resource owned by another user
- **THEN** the API returns `success: false` with `code: FORBIDDEN` without exposing the resource

### Requirement: API protects staff resources by role
The API SHALL restrict staff operations to `STAFF` or `ADMIN` users and administrative operations to `ADMIN` users.

#### Scenario: Authorized staff operation
- **WHEN** a staff or administrator session calls an allowed staff operation
- **THEN** the API permits the operation

#### Scenario: Customer calls staff operation
- **WHEN** a customer session calls a staff operation
- **THEN** the API returns `success: false` with `code: FORBIDDEN`

### Requirement: API separates native auth responses from application envelopes
The API SHALL preserve Better Auth protocol responses on its native authentication routes while application-owned endpoints SHALL use the standard success and error envelopes.

#### Scenario: Native authentication route
- **WHEN** a client calls a Better Auth route such as sign-in or sign-out
- **THEN** the API returns the Better Auth-compatible response required by that protocol

#### Scenario: Application-owned auth endpoint
- **WHEN** a client calls an application-owned endpoint such as current-session lookup
- **THEN** the API returns `{ success: true, data }` or the standardized error envelope
