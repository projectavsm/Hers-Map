# Hers Map – System Architecture

## 1. Overview

Hers Map is a full-stack web application that allows users to discover and share locations where menstruation products are available.

The system follows a layered full-stack architecture with clear separation between:

- **Frontend** (React + Vite)
- **Backend** (Flask REST API)
- **Database** (MySQL)
- **Authentication** (JWT-based, role-driven access)

The architecture prioritizes:

- Separation of concerns
- Role-based security
- Extensibility
- Auditability
- Clean API boundaries

## 2. Technology Stack

### Frontend

- React (Vite)
- TailwindCSS
- Axios
- React Context API
- Leaflet.js (Map UI)


### Backend

- Flask
- SQLAlchemy (ORM)
- JWT Authentication
- MySQL
- Middleware-based role enforcement

## 3. High-Level System Flow

**Request Flow:**
```
User → React UI → Axios Instance → Flask Route → Business Logic 
→ SQLAlchemy Model → MySQL → JSON Response → React State Update
```

**Authentication Flow:**
```
LoginPage → /auth/login → JWT issued → Stored in localStorage 
→ AuthContext manages auth state → Axios attaches token to requests 
→ Backend verifies JWT
```

**Admin Flow:**
```
AdminDashboard → ProtectedRoute → axios → admin_routes.py 
→ require_admin middleware → Business logic → Audit log entry
```

## 4. Backend Architecture

### Directory Structure

```
backend/
├── app.py
├── run.py
├── config.py
├── extensions.py
├── schema.sql
├── models/
├── routes/
├── middlewares/
├── utils/
└── logs/
```

### 4.1 Entry & Configuration Layer

**app.py**
- Initializes Flask app
- Registers blueprints
- Applies configuration
- Initializes extensions

**run.py**
- Application execution entry point

**config.py**
- Environment configuration
- Database URI
- JWT secret
- Debug settings

**extensions.py**
- Initializes SQLAlchemy instance
- Initializes JWT manager
- Initializes other shared services
- Ensures global objects are not tightly coupled

### 4.2 Routing Layer (`routes/`)

**Responsibilities:**
- Handle HTTP requests
- Validate inputs
- Call business logic
- Return JSON responses

**Files:**
- `auth_routes.py`
- `location_routes.py`
- `comment_routes.py`
- `product_routes.py`
- `admin_routes.py`

**Rules:**
- ❌ Do not contain heavy business logic
- ❌ Do not directly manipulate DB without abstraction

### 4.3 Middleware Layer (`middlewares/`)

**require_admin.py**
- Enforces role-based authorization
- Validates JWT role claim
- Blocks non-admin users
- Ensures backend security is independent of frontend enforcement

### 4.4 Models Layer (`models/`)

**Database schema using SQLAlchemy:**
- `user.py`
- `location.py`
- `comment.py`
- `product.py`
- `audit_log.py`

**Relationships:**
- User → can submit many Locations
- Location → has many Comments
- Admin actions → logged in AuditLog

**Responsibilities:**
- Database structure
- Relationships
- Data representation

### 4.5 Utility Layer (`utils/`)

**auth_utils.py**
- JWT creation
- Password hashing
- Token verification

**validators.py**
- Input validation
- Data sanitization

Utilities prevent duplication and centralize reusable logic.

### 4.6 Audit Logging (`logs/`)

**audit.py**
- Records admin actions
- Tracks moderation decisions
- Provides traceability
- Ensures transparency and future compliance

## 5. Frontend Architecture

### Directory Structure

```
frontend/src/
├── App.jsx
├── main.jsx
├── routes.jsx
├── api/
├── components/
├── context/
├── pages/
├── services/
└── utils/
```

### 5.1 Application Entry

- **main.jsx** – React root rendering and app initialization
- **App.jsx** – Top-level component wrapper
- **routes.jsx** – Centralized role-based route definitions

### 5.2 Authentication Layer

**context/AuthContext.jsx**
- Store JWT
- Decode token
- Maintain user + role state
- Provide login/logout functions

**Utilities:**
- `utils/jwt.js` – Token decoding helpers
- `utils/auth.js` – Auth utilities

### 5.3 Route Protection

**components/ProtectedRoute.jsx**
- Ensures user is authenticated
- Verifies role matches required role
- Redirects if unauthorized
- **Note:** Frontend protection is UX-level; backend protection is mandatory

### 5.4 API Layer

**api/axiosInstance.js**
- Central HTTP client
- Attaches JWT to headers
- Handles base URL
- Handles interceptors (future token refresh)
- Prevents duplicated request logic

### 5.5 Service Layer (`services/`)

**Purpose:** Abstracts API calls

**Example:** `locationApi.js`

**Rule:** Components never directly call axios; they call service functions to keep UI separate from transport logic.

### 5.6 UI Layer (`pages/`)

**Screen-level components:**
- `HomePage.jsx`
- `MapPage.jsx`
- `AddLocationPage.jsx`
- `AdminDashboard.jsx`
- `LoginPage.jsx`
- `SignupPage.jsx`

**Responsibilities:**
- Manage layout
- Use services for API calls
- Do not contain auth logic

## 6. Role-Based Authorization Model

**Roles:** `user`, `admin`

**Enforcement:**

| Layer | Method |
|-------|--------|
| **Frontend** | ProtectedRoute checks role |
| **Backend** | `require_admin` middleware verifies JWT role |

**Security Principle:** Backend validation is authoritative; frontend validation improves UX only.

## 7. Data Model Overview

| Entity | Fields |
|--------|--------|
| **User** | id, username, email, password_hash, role, created_at |
| **Location** | id, name, latitude, longitude, description, status (pending/approved/rejected), created_by, created_at |
| **Comment** | id, location_id, user_id, content, created_at |
| **Product** | id, name, location_id |
| **AuditLog** | id, admin_id, action, target_entity, timestamp |

## 8. Security Model

- Password hashing via secure algorithm
- JWT for stateless authentication
- Role-based middleware enforcement
- No trust in frontend role checks
- Admin actions logged
- Input validation via validators

## 9. Scalability Strategy

**Current support:**
- Modular expansion of routes
- Adding new roles
- Adding new entities
- Extracting service layer if needed
- Migrating database if required

**Future-ready for:**
- Email verification
- Token refresh flow
- Soft deletes
- Pagination
- Caching

## 10. Design Principles

- Separation of Concerns
- Layered Architecture
- Single Responsibility Principle
- Stateless Backend
- Clear API Boundaries
- Role-Based Security
- Auditability

## 11. Development Guidelines

### When Adding New Features

**Backend:**
1. Add model (if needed)
2. Add route
3. Apply middleware if admin-only
4. Log admin actions
5. Validate input

**Frontend:**
1. Add service method
2. Use axiosInstance
3. Use AuthContext if auth needed
4. Protect routes with ProtectedRoute

### Never:
- ❌ Mix frontend and backend logic
- ❌ Skip backend role validation
- ❌ Duplicate axios logic

## 12. Architectural Strengths

- ✅ Clear folder structure
- ✅ Middleware usage
- ✅ Context-based auth
- ✅ Clean separation of layers
- ✅ Audit logging
- ✅ Expandable model system
