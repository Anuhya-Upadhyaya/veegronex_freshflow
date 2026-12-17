<<<<<<< HEAD
# FreshFlow - Vegetable Price Management System

FreshFlow is a web-based Vegetable Price Management and Analytics System developed to simplify the management, monitoring, and analysis of vegetable prices. The application provides separate user and administrator portals, allowing users to access price information and administrators to manage vegetable data, price entries, user accounts, and application activities.

The system is built using React, FastAPI, and PostgreSQL, with a focus on efficient data management, secure authentication, and a user-friendly interface.

---

## Key Features

### 1. User Portal
- Secure user registration and login.
- Access vegetable price information.
- View previous price entries.
- Submit price correction requests for previously saved entries.
- Track the status of submitted correction requests.
- View correction decisions and administrator notes.
- Access relevant application notifications.

### 2. Administrator Portal
- Secure administrator login.
- Manage administrator accounts.
- Create new administrator accounts.
- Delete existing administrator accounts, subject to account protection rules.
- Manage vegetable information.
- Enter and manage vegetable prices.
- View price history.
- Review and manage price correction requests.
- Access application analytics and dashboard information.

### 3. Price Management
- Add and manage vegetable price records.
- Maintain historical price information.
- View previously recorded prices.
- Support price-entry correction requests.
- Maintain original and updated price information for traceability.

### 4. Price-Entry Correction Requests
The correction request feature allows an authenticated user to request changes to their own previously saved price entries.

The workflow operates as follows:

1. A user selects a previous price entry.
2. The user submits a proposed price, optional updated notes, and a reason for the correction.
3. The request is stored with the original price and notes as a snapshot.
4. The request remains pending until an administrator reviews it.
5. The administrator can approve or reject the request.
6. Only an approved request updates the original price entry.
7. The user can view the correction request status and administrator notes.

The system maintains the original values, proposed values, reason, reviewer information, decision, and timestamps for traceability.

### 5. Analytics and Notifications
- Dashboard-based information display.
- Vegetable price monitoring.
- Historical price information.
- Application notifications and relevant updates.

---

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | React 19 |
| Build Tool | Vite |
| Routing | React Router |
| Backend | Python, FastAPI |
| API Server | Uvicorn |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Data Validation | Pydantic |
| Authentication | JWT |
| Programming Languages | JavaScript, Python |
| Version Control | Git and GitHub |

---

## Project Architecture

FreshFlow follows a frontend-backend architecture.

- **Frontend:** React provides the user interface and handles client-side navigation and interactions.
- **Backend:** FastAPI provides REST API endpoints and handles application logic, authentication, and data processing.
- **Database:** PostgreSQL stores user accounts, administrator information, vegetable details, price records, correction requests, and related application data.

The frontend communicates with the backend through API requests, while the backend interacts with PostgreSQL using SQLAlchemy.

---

## Project Structure

The project is organized into separate frontend and backend directories.

```text
vegetable-price-dashboard/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routers/
│   │   ├── services/
│   │   └── ...
│   ├── alembic/
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── assets/
│   └── ...
│
├── public/
├── package.json
├── package-lock.json
├── vite.config.js
├── index.html
└── README.md
```

*Note: This is a simplified representation of the project structure.*

---

## Prerequisites

Install the following software before setting up the application:

- Python 3.12
- Node.js and npm
- PostgreSQL
- Git
- Visual Studio Code (recommended)

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Anuhya-Upadhyaya/vegetable-price-dashboard.git

cd vegetable-price-dashboard
```

### 2. Frontend Setup

Install the frontend dependencies:

```bash
npm install
```

### 3. Backend Setup

Open a terminal and navigate to the backend directory:

```powershell
cd backend
```

Create a Python virtual environment:

```powershell
python -m venv .venv
```

Activate the environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```powershell
pip install -r requirements.txt
```

### 4. Environment Configuration

Create or maintain a `.env` file inside the backend directory.

Configure the required environment variables according to your local database and application settings.

Example configuration:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/database_name
SECRET_KEY=your_secret_key
```

Replace the example values with your actual local configuration.

**Important:** Never upload `.env` files, database passwords, secret keys, or other sensitive credentials to GitHub.

### 5. Database Configuration

Create the PostgreSQL database required by the application.

Ensure that the database connection details in the backend `.env` file match your PostgreSQL configuration.

---

## Database Migrations

FreshFlow uses Alembic to manage database schema changes.

Before applying migrations, back up your PostgreSQL database.
=======
# Veegronex FreshFlow

**Enterprise Vegetable Price Management and Analytics System**

Veegronex FreshFlow is an internal web application developed for managing vegetable prices and related operational information. It provides separate employee/user and administrator portals, allowing employees to record and review vegetable prices while administrators manage users, vegetables, price corrections, customer information and operational analytics.

The application uses React for the frontend, FastAPI for the backend and PostgreSQL for persistent data storage.

> **Current project scope:** The AI chatbot/Ollama assistant has been removed from the application. The user and administrator portals, price entry and history, price corrections, vegetable management, analytics, notifications and existing customer-related functionality are intended to remain available. Do not remove database models, migration files, API routes or customer-related files merely because they are not part of the chatbot.

---

## Contents

1. [Main Features](#main-features)
2. [Technology Stack](#technology-stack)
3. [System Architecture](#system-architecture)
4. [Project Structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [First-Time Local Setup](#first-time-local-setup)
7. [Environment Configuration](#environment-configuration)
8. [Database Setup and Migrations](#database-setup-and-migrations)
9. [Run the Application Locally](#run-the-application-locally)
10. [Administrator Account Management](#administrator-account-management)
11. [Application Routes and API Documentation](#application-routes-and-api-documentation)
12. [Testing and Quality Checks](#testing-and-quality-checks)
13. [Build and Production Preparation](#build-and-production-preparation)
14. [Routine Maintenance](#routine-maintenance)
15. [Database Backup and Restore](#database-backup-and-restore)
16. [Troubleshooting](#troubleshooting)
17. [Security and Deployment Checklist](#security-and-deployment-checklist)

---

## Main Features

### 1. Employee/User Portal

The employee portal provides functionality for recording and reviewing vegetable prices.
>>>>>>> company-deployment

- **Account Registration:** Employees can register for an application account.
- **Administrator Approval:** Newly registered accounts follow an administrator approval workflow.
- **Authentication:** Secure login and authenticated access to the user portal.
- **Daily Price Entry:** Record daily vegetable prices through the application.
- **Price History:** View previously submitted vegetable price entries.
- **Price Trends:** Review historical price information and trends.
- **Price Correction Requests:** Submit requests to correct previously saved price entries.
- **Notifications:** Receive updates about relevant application activities and correction requests.
- **Session Management:** Authentication sessions and online-user tracking.
- **Customer-Related Functionality:** Access existing customer-related screens and operations where enabled for the account.

### 2. Administrator Portal

The administrator portal provides centralized management of the application.

- **Administrator Dashboard:** View administrative information and operational summaries.
- **User Management:** View and manage registered employee accounts.
- **User Approval:** Approve or manage pending user registrations.
- **Administrator Management:** Create and manage administrator accounts.
- **Administrator Deletion:** Delete existing administrator accounts with confirmation and backend validation.
- **Vegetable Management:** Manage vegetable records and their status.
- **Price Correction Management:** Review, approve or reject submitted correction requests.
- **Price Analytics:** Review price information, summaries and trends.
- **Customer Management:** Access customer information and related administrative functionality.
- **Notifications:** View and manage in-app notifications.
- **Online User Monitoring:** Monitor currently active users separately from total registered users.

### 3. Administrator Deletion Safeguards

The administrator management page provides a Delete action for each administrator account.

The deletion workflow includes:

1. An administrator selects the Delete button beside an account.
2. The application displays a confirmation message.
3. The administrator confirms or cancels the operation.
4. If confirmed, the frontend sends a DELETE request to the backend.
5. The backend validates the administrator account and deletion restrictions.
6. If deletion succeeds, the administrator list refreshes automatically.
7. The application displays a success or error message.

The backend enforces the following safeguards:

- An administrator cannot delete their own account.
- The last remaining administrator account cannot be deleted.
- An administrator account that cannot be deleted because of associated database records returns an appropriate conflict response.
- The associated administrator sessions are removed during successful deletion.

**Important:** The total registered-user metric and online-user metric must remain separate. Online users should not replace the total registered-user count.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19 | User interface and application components |
| Frontend tooling | Vite | Development server and production build |
| Routing | React Router | Frontend navigation |
| Programming language | JavaScript | Frontend application logic |
| Styling | CSS | Application layout and visual design |
| Backend | Python | Server-side application logic |
| Backend framework | FastAPI | REST API development |
| ASGI server | Uvicorn | Runs the FastAPI application |
| Database | PostgreSQL | Persistent application data |
| ORM | SQLAlchemy | Database operations and object mapping |
| Database migrations | Alembic | Database schema version management |
| Validation | Pydantic | Request and response validation |
| Configuration | pydantic-settings | Backend configuration management |
| Authentication | JWT | Token-based authentication |
| Version control | Git | Source code management |
| Repository hosting | GitHub | Source code hosting and collaboration |

The GitHub Actions workflow uses Python 3.12 for automated tests. Python 3.12 is therefore the recommended baseline for a fresh developer environment. Existing working environments should be retained until a replacement has been tested.

---

## System Architecture

FreshFlow follows a frontend-backend-database architecture.

```mermaid
flowchart TD
    A[Employee / Administrator] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[Authentication and Authorization]
    C --> E[Application API Routes]
    E --> F[SQLAlchemy ORM]
    F --> G[(PostgreSQL Database)]
    H[Alembic Migrations] --> G
```

### Frontend

The React frontend provides the application's user interface. It contains pages, shared components, navigation and API service functions.

### Backend

FastAPI handles application requests, authentication, authorization, validation and business logic.

### Database

PostgreSQL stores application information, including user accounts, administrator accounts, vegetable records, price entries, correction requests and related operational data.

### ORM and Migrations

SQLAlchemy handles database interactions. Alembic manages database schema changes through version-controlled migration files.

### API Communication

The frontend communicates with the backend through versioned API endpoints under `/api/v1`.

Authentication-protected operations use the application's authentication mechanism.

---

## Project Structure

```text
vegetable-price-dashboard/
├── .github/
│   └── workflows/              # Automated test workflow
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/          # Backend API route modules
│   │   ├── core/                # Settings and security helpers
│   │   ├── db/                  # Database engine and sessions
│   │   ├── models/              # SQLAlchemy database models
│   │   ├── schemas/             # Request and response schemas
│   │   └── services/            # Application business logic
│   │
│   ├── alembic/                 # Database migration history
│   ├── tests/                  # Automated tests
│   ├── features/               # Behaviour-driven test scenarios
│   ├── .env.example            # Environment-variable template
│   ├── requirements.txt        # Runtime Python dependencies
│   └── requirements-testing.txt
│
├── public/                     # Public static assets
│
├── src/
│   ├── assets/                 # Frontend images and assets
│   ├── components/             # Shared React components and layouts
│   ├── pages/                  # Login, registration, user and admin pages
│   ├── services/
│   │   └── api.js              # Frontend API client
│   ├── App.jsx                 # Frontend route definitions
│   └── main.jsx                # React entry point
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

Generated folders such as `node_modules/`, `backend/.venv/`, Python `__pycache__/` folders and `dist/` are not source code.

The `dist/` directory is generated by the frontend production build. The current FastAPI configuration serves the built frontend from this directory, so rebuild it before using the FastAPI-hosted frontend after making frontend changes.

---

## Prerequisites

Install the following software before setting up the project:

1. **Git:** For cloning and managing the repository.
2. **Node.js and npm:** For frontend dependencies and development.
3. **Python 3.12:** Recommended backend development version.
4. **PostgreSQL:** Database server. The current development setup has used PostgreSQL 17.
5. **Visual Studio Code:** Recommended code editor, optional.
6. **pgAdmin:** Optional graphical interface for PostgreSQL management.

Verify the installations using PowerShell:

```powershell
git --version
node --version
npm --version
python --version
psql --version
```

Use the repository's `.nvmrc`, if present, as the authoritative Node.js version reference.

---

## First-Time Local Setup

Open PowerShell in the project directory.

Example:

```powershell
cd E:\Anuhya\vegetable-price-dashboard
```

Replace the example path with the actual location of your project.

### 1. Install Frontend Dependencies

Run:

```powershell
npm ci
```

This installs the exact dependency versions recorded in `package-lock.json`.

Run this command again if `node_modules/` is deleted or the dependency lock file changes.

### 2. Create the Python Virtual Environment

If `backend/.venv` already exists and works correctly, continue using it.

Otherwise, run:

```powershell
cd backend

py -3.12 -m venv .venv

.\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip

pip install -r requirements.txt

cd ..
```

If PowerShell blocks virtual-environment activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

.\.venv\Scripts\Activate.ps1
```

The terminal normally displays `(.venv)` when the environment is active.

### 3. Create the PostgreSQL Database

Open pgAdmin or the PostgreSQL command-line tool.

Create a database:

```sql
CREATE DATABASE freshflow;
```

Use your actual PostgreSQL database name, username, password, host and port when configuring the backend.

---

## Environment Configuration

Create the backend environment file from the example template.

From the project root, run:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Open `backend/.env` and configure the required values.

Example configuration:

```dotenv
APP_NAME=Veegronex FreshFlow API
APP_VERSION=1.0.0
DEBUG=false

DATABASE_URL=postgresql+psycopg://DB_USER:DB_PASSWORD@localhost:5432/freshflow

JWT_SECRET_KEY=REPLACE_WITH_A_LONG_RANDOM_SECRET
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

SMTP_HOST=
SMTP_PORT=587
SMTP_USERNAME=
SMTP_PASSWORD=
SMTP_FROM_EMAIL=
SMTP_USE_TLS=true

ADMIN_NOTIFICATION_EMAIL=
```

### Configuration Notes

- Replace all placeholders with values appropriate for your environment.
- `DATABASE_URL` must point to the PostgreSQL database used by FreshFlow.
- Generate a strong and unique JWT secret for each environment.
- URL-encode special characters in database passwords when placing them in a connection URL.
- SMTP settings should be configured when email-dependent workflows are required.
- Keep `DEBUG=false` in production.
- Never commit `backend/.env` to GitHub.
- The settings loader in the current local project uses the backend directory to locate `.env`. Keep the file at `backend/.env`.

The root `.gitignore` should exclude private environment files, virtual environments, dependency folders, generated builds, Python caches, logs and local database dumps.

Keep `.env.example` in the repository with placeholder values only.

---

## Database Setup and Migrations

Activate the backend virtual environment and navigate to the backend directory.

```powershell
cd E:\Anuhya\vegetable-price-dashboard\backend

.\.venv\Scripts\Activate.ps1
```

<<<<<<< HEAD
Check the current migration:
=======
### 1. Check the Current Migration
>>>>>>> company-deployment

```powershell
alembic current
```

<<<<<<< HEAD
Apply the latest migrations:

```powershell
alembic upgrade head
```

Verify the migration status:

```powershell
alembic current
```

The current database migration revision in the development environment is:

```text
5af59aa8a76d (head)
```

---

## Running the Application

### 1. Start the Backend

From the backend directory, activate the virtual environment and start the FastAPI server using the application's configured entry point.

For example, if the application entry point is `app.main:app`:

```powershell
uvicorn app.main:app --reload
```

The backend API will be available at:
=======
This displays the migration revision currently applied to the configured database.

### 2. Check the Latest Migration

```powershell
alembic heads
```

This displays the latest available migration revision.

### 3. Apply Database Migrations

For a new database, run:

```powershell
alembic upgrade head
```

This applies all committed migrations up to the latest revision.

Verify the result:

```powershell
alembic current
```

The local database was previously verified at revision `8f3c2a91d6b4` (head). This is a snapshot-specific verification. Always check the current repository's migration history before deployment.

### Creating a New Migration

When a database model changes:

1. Update the relevant SQLAlchemy model.
2. Ensure the model is imported by the application's model initialization module where required.
3. Back up the database.
4. Generate a migration:

```powershell
alembic revision --autogenerate -m "describe the schema change"
```

5. Review the generated migration manually.
6. Apply it to a development database:

```powershell
alembic upgrade head
```

7. Test the affected API and frontend functionality.

Never delete or rename historical migration files as a shortcut for resolving schema differences.

Do not run production database downgrades without a reviewed rollback plan and a verified backup.

---

## Run the Application Locally

The normal development workflow uses two terminals.

### Terminal 1: FastAPI Backend

Open PowerShell:

```powershell
cd E:\Anuhya\vegetable-price-dashboard\backend

.\.venv\Scripts\Activate.ps1

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend should be accessible at:

| Resource | URL |
|---|---|
| Backend health check | http://127.0.0.1:8000/health |
| Interactive API documentation | http://127.0.0.1:8000/docs |
| OpenAPI specification | http://127.0.0.1:8000/openapi.json |

### Terminal 2: React/Vite Frontend

Open another PowerShell terminal:

```powershell
cd E:\Anuhya\vegetable-price-dashboard

npm run dev
```

Open the local URL printed by Vite. The usual development address is:

```text
http://localhost:5173
```

The Vite configuration should proxy `/api` requests to:
>>>>>>> company-deployment

```text
http://127.0.0.1:8000
```

<<<<<<< HEAD
FastAPI documentation, when enabled:

```text
http://127.0.0.1:8000/docs
```

### 2. Start the Frontend

Open another terminal in the project root directory.

Install dependencies if required:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### 3. Production Build

To generate an optimized frontend build:

```bash
npm run build
```

The production build is generated in the `dist` directory.

If the application is configured to serve the built frontend through FastAPI, use the configured backend serving process to access the integrated application.

---

## Administrator Management

The administrator management module allows authorized administrators to manage administrator accounts.

Available operations include:

- View existing administrators.
- Create new administrator accounts.
- Delete existing administrator accounts.

Account protection rules are applied during deletion:

- An administrator cannot delete their own account.
- The last remaining administrator cannot be deleted.
- Deletion may be rejected if database relationships prevent the operation.

These restrictions help protect access to the administration system.

---

## Price Correction Workflow

The price correction feature provides a controlled process for updating previously saved price entries.

**User responsibilities:**
- Select an existing price entry.
- Submit the proposed price and correction reason.
- Track the request through Correction Request History.

**Administrator responsibilities:**
- Open Price Corrections from the administrator sidebar.
- Review the original and proposed values.
- Review the correction reason.
- Add an optional administrator note.
- Approve or reject the request.

The backend verifies ownership, authentication, and request status. Duplicate pending requests for the same entry are rejected, and requests cannot be reviewed more than once.

---

## Security

The application incorporates security measures such as:

- JWT-based authentication.
- Protected application routes.
- Backend-side authentication and authorization checks.
- Administrator account protection.
- User ownership validation for correction requests.
- Environment-based configuration for sensitive credentials.
- Validation of incoming application data.

Never commit sensitive configuration files or credentials to the repository.

---

## Testing and Verification

The application should be tested after installation and configuration.

Recommended verification areas:

- User registration and login.
- Administrator authentication.
- Administrator creation and deletion.
- Vegetable management.
- Price entry and price history.
- Price correction request submission.
- Administrator approval and rejection of correction requests.
- Correction request history.
- Dashboard and notification functionality.
- Frontend and backend API communication.
=======
Keep the frontend API client using the relative API base `/api/v1` for this proxy arrangement.

Do not hardcode `127.0.0.1` into frontend production API calls. After deployment, that address would refer to the end user's own computer.

### Running the Built Frontend Through FastAPI

The current backend configuration also serves the built React application from the root `dist/` directory.

To create the production frontend build, run from the project root:

```powershell
npm run build
```

Then start FastAPI:

```powershell
cd backend

.\.venv\Scripts\Activate.ps1

uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open:

```text
http://127.0.0.1:8000
```

After rebuilding, use `Ctrl + Shift + R` to hard-refresh the browser if an older frontend version is still displayed.

---

## Administrator Account Management

FreshFlow includes an administrator management feature within the administrator portal.

Administrators can create new administrator accounts and delete existing administrator accounts through the application interface.

### 1. Open Administrator Management

1. Start the frontend and backend.
2. Open FreshFlow in the browser.
3. Log in using an authorized administrator account.
4. Navigate to **Administrator Management**.
5. View the registered administrator accounts.

### 2. Create an Administrator

1. Open the Administrator Management page.
2. Select **Add Administrator**.
3. Enter the required information:
   - Full name
   - Username
   - Email address
   - Phone number
   - Password
   - Confirm password
4. Select **Create Administrator**.
5. The application validates the submitted information.
6. After successful creation, the administrator list refreshes.

Passwords must satisfy the application's configured validation requirements.

### 3. Delete an Administrator

The administrator management page provides a Delete button beside each administrator record.

To delete an account:

1. Open **Administrator Management**.
2. Locate the administrator account to be deleted.
3. Select the **Delete** button in the Actions column.
4. Read the confirmation message.
5. Confirm the deletion.
6. Wait for the deletion request to finish.
7. Verify that the account no longer appears in the administrator list.

The application displays a success message when deletion is completed successfully.

If deletion fails, an error message is displayed.

### 4. Backend Deletion Validation

The backend exposes the administrator deletion endpoint:

```text
DELETE /api/v1/admin/admins/{admin_id}
```

The endpoint performs the following checks:

| Validation | Expected behaviour |
|---|---|
| Administrator exists | Returns an error if the account is not found |
| Self-deletion | Prevents the currently authenticated administrator from deleting their own account |
| Last administrator | Prevents deletion when only one administrator remains |
| Associated database records | Returns a conflict response when related records prevent deletion |
| Successful deletion | Removes the administrator account and associated sessions |

The backend returns an appropriate response after processing the deletion request.

**Security note:** Administrator deletion is a privileged operation. Only authorized administrators should have access to this functionality. Database backups should be maintained according to company policy.

---

## Application Routes and API Documentation

### Frontend Routes

The following table describes the application's main frontend routes.

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/login` | Employee/user login |
| `/register` | Employee/user registration |
| `/adminlogin` | Administrator login |
| `/user` | User portal |
| `/user/history` | User price-entry history |
| `/user/trends` | User price trends |
| `/user/customers` | User customer-related functionality |
| `/admin` | Administrator dashboard |
| `/admin/administrators` | Administrator account management |
| `/admin/vegetables` | Vegetable management |
| `/admin/corrections` | Price correction management |
| `/admin/analytics` | Price analytics |
| `/admin/customers` | Customer information |

Protected routes require an authenticated account with the appropriate role.

The actual registered frontend routes in `src/App.jsx` should be checked whenever routes are added, removed or renamed.

### Backend API Route Groups

The backend API is mounted under:

```text
/api/v1
```

Main API route groups include:

| API route group | Purpose |
|---|---|
| `/api/v1/auth` | Registration, login, current-user information, heartbeat and logout |
| `/api/v1/admin` | Administrative operations and management |
| `/api/v1/entries` | Price entries, history, trends and correction requests |
| `/api/v1/vegetables` | Vegetable listing and management |
| `/api/v1/customers` | Customer-related operations |
| `/api/v1/notifications` | Notification listing, unread counts and read actions |

The administrator management API includes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/admin/admins` | Retrieve administrator accounts |
| POST | `/api/v1/admin/admins` | Create an administrator account |
| DELETE | `/api/v1/admin/admins/{admin_id}` | Delete an administrator account |

Use the running FastAPI documentation at `/docs` and `/openapi.json` as the authoritative list of registered API endpoints.

A route file existing in the repository does not necessarily mean its router is included in the running application.

---

## Testing and Quality Checks

Testing should be performed before merging or deploying application changes.

### Frontend Checks

Run from the project root:

```powershell
npm run lint
npm run build
```

These commands check frontend code quality and generate the production build.

Resolve errors before deployment.

### Backend Checks

Navigate to the backend directory and activate the virtual environment:

```powershell
cd backend

.\.venv\Scripts\Activate.ps1
```

Install testing dependencies:

```powershell
pip install -r requirements-testing.txt
```

Run unit tests:

```powershell
pytest tests/unit -v
```

Run integration tests where Docker and the required test infrastructure are available:

```powershell
pytest tests/integration -v
```

Run behaviour-driven tests where configured:

```powershell
behave features
```

The repository's testing setup also includes service, BDD, Pact contract and PostgreSQL Testcontainers tests.

### Chatbot-Related Test Cleanup

The older `tests/service/test_price_query_service.py` was identified as importing the removed chatbot price-query service.

Before relying on the complete service-test suite or CI workflow:

1. Review the obsolete chatbot-specific test.
2. Remove or replace the chatbot-specific test as appropriate.
3. Review `.github/workflows/freshflow-tests.yml`.
4. Ensure the workflow runs only valid tests and commands.

Do not restore removed chatbot functionality just to satisfy an obsolete test.

### Manual Application Testing Checklist

#### User Portal

- [ ] Landing page opens successfully.
- [ ] User registration works.
- [ ] Newly registered accounts follow the approval workflow.
- [ ] Valid approved users can log in.
- [ ] Invalid login attempts are handled correctly.
- [ ] Daily vegetable price entries can be submitted.
- [ ] Previous price entries can be viewed.
- [ ] Price trends display correctly.
- [ ] Price correction requests can be submitted.
- [ ] Notifications display correctly.
- [ ] Logout clears the authenticated session.

#### Administrator Portal

- [ ] Administrator login works.
- [ ] Administrator dashboard loads correctly.
- [ ] User management displays registered users.
- [ ] Pending users can be approved.
- [ ] Vegetable management works.
- [ ] Price correction requests can be reviewed.
- [ ] Administrators can approve or reject correction requests.
- [ ] Analytics display expected information.
- [ ] Customer-related functionality remains available.
- [ ] Notifications work correctly.
- [ ] Total registered users and online users are displayed separately.
- [ ] Administrator accounts can be created.
- [ ] The Delete button appears in the administrator accounts table.
- [ ] Administrator deletion confirmation works.
- [ ] Successful deletion removes the account from the list.
- [ ] The currently logged-in administrator cannot delete their own account.
- [ ] The last remaining administrator cannot be deleted.
- [ ] Protected routes require appropriate authentication.
- [ ] No chatbot or Ollama functionality is visible or invoked.

---

## Build and Production Preparation

Create the production frontend build:

```powershell
npm ci

npm run lint

npm run build
```

The generated frontend files are stored in:

```text
dist/
```

### Before Backend Deployment

1. Provision a production PostgreSQL database.
2. Configure production environment variables using the hosting provider's secure environment settings.
3. Generate a unique production JWT secret.
4. Set `DEBUG=false`.
5. Configure the approved SMTP service if email functionality is required.
6. Back up the production database.
7. Apply reviewed Alembic migrations.
8. Confirm the correct ASGI application entry point.
9. Ensure the frontend assets are built and available wherever the backend expects `dist/`.
10. Verify HTTPS, CORS, frontend routing, health checks, logs and database connectivity.

### Vercel Deployment Considerations

The actual deployment configuration must be checked against the current repository files and Vercel project settings before deployment.

Do not assume that local Uvicorn instructions alone configure a production Vercel deployment.

A production deployment requires an appropriately hosted or accessible PostgreSQL database. A PostgreSQL instance running on a developer's computer at `localhost` cannot be accessed directly by a deployed Vercel application.

Verify the following before production deployment:

- Vercel project configuration.
- Backend deployment entry point.
- Python dependency installation.
- Environment variables.
- Database connectivity.
- Frontend build output.
- API routing and frontend fallback behaviour.

---

## Routine Maintenance

### Application Monitoring

Regularly:

- Check the backend health endpoint.
- Review backend application logs.
- Monitor failed login and API requests.
- Verify database connectivity.
- Check notification and email delivery.
- Monitor database storage and available connections.
- Review active-user monitoring.

### Frontend Maintenance

When changing frontend code:

1. Make the required changes in `src/`.
2. Run lint checks.
3. Run the production build.
4. Test the affected page.
5. Verify user and administrator navigation.
6. Commit the intended source changes.

Commands:

```powershell
npm run lint

npm run build
```

### Backend Maintenance

When changing backend code:

1. Make the changes in `backend/app/`.
2. Run the relevant backend tests.
3. Check whether database models have changed.
4. Create and review an Alembic migration if required.
5. Back up the database before production migrations.
6. Test the affected API endpoints.
7. Deploy the changes through the approved release process.

### Dependency Maintenance

- Keep `package.json` and `package-lock.json` synchronized.
- Keep Python runtime and testing dependencies in their respective requirements files.
- Upgrade dependencies in a separate, controlled change.
- Run frontend and backend tests after dependency changes.
- Do not remove migration history or dependency lock files as routine cleanup.

### Git Workflow

Before committing:

```powershell
git status

git diff --check

git diff
```

Review the changes and commit only the intended files.

Never commit:

- `.env` files
- Database passwords
- JWT secrets
- Access tokens
- Virtual environments
- `node_modules/`
- Local database backups
- Real user data

---

## Database Backup and Restore

Regular database backups help protect application information.

### 1. Create a PostgreSQL Backup

Ensure PostgreSQL command-line tools are installed.

Run:

```powershell
pg_dump -h localhost -p 5432 -U DB_USER -F c -b -v -f freshflow_backup.dump freshflow
```

Replace `DB_USER` and the database name with the actual values.

The command creates a PostgreSQL custom-format backup.

Store backup files outside the source repository in a protected location.

### 2. Restore a Database Backup

Create an empty target database before restoring.

Example:

```sql
CREATE DATABASE freshflow_restore;
```

Then run:

```powershell
pg_restore -h localhost -p 5432 -U DB_USER -d freshflow_restore --clean --if-exists -v freshflow_backup.dump
```

Verify that the restored database contains the expected tables and records.

Never run restore commands against a production database without confirming the target and obtaining the required approval.

A backup should be periodically restore-tested. A backup that cannot be restored is not a reliable recovery plan.
>>>>>>> company-deployment

---

## Troubleshooting

<<<<<<< HEAD
### Database Connection Issues
- Verify that PostgreSQL is running.
- Check the database name, username, and password.
- Verify the `DATABASE_URL` configuration in `.env`.

### Backend Startup Issues
- Activate the correct Python virtual environment.
- Install dependencies from `requirements.txt`.
- Verify the environment configuration.
- Check the terminal for application errors.

### Frontend Issues
- Run `npm install` to install dependencies.
- Verify that the backend API is accessible.
- Check the browser console for frontend errors.
- Run `npm run build` to verify the production build.

### Database Migration Issues
- Back up the database before applying migrations.
- Check the current revision using `alembic current`.
- Apply migrations using `alembic upgrade head`.
- Review the terminal output for migration errors.

---

## Maintenance

For reliable application maintenance:

- Back up PostgreSQL data regularly.
- Keep environment variables secure.
- Review database migrations before applying them.
- Maintain frontend and backend dependencies.
- Test application functionality after updates.
- Keep the GitHub repository updated with application documentation.

---

## Repository

**GitHub:** https://github.com/Anuhya-Upadhyaya/vegetable-price-dashboard

---

## License

Add the applicable license information before distributing or publishing the application.

---

**FreshFlow**  
Vegetable Price Management and Analytics System
=======
| Problem | Possible Cause | Recommended Solution |
|---|---|---|
| npm or Vite command not found | Node.js or npm is not installed or configured | Install Node.js and verify `node --version` and `npm --version` |
| Frontend dependency installation fails | Dependency or lock-file mismatch | Run `npm ci` from the project root |
| Frontend cannot reach backend | FastAPI is not running or proxy configuration is incorrect | Start FastAPI and verify the Vite `/api` proxy |
| Backend cannot load settings | Missing or incorrectly configured `.env` file | Check `backend/.env` and required settings |
| PostgreSQL connection refused | Database server is stopped or connection details are incorrect | Verify PostgreSQL service, host, port and credentials |
| Database table does not exist | Required migration has not been applied | Check `alembic current` and run reviewed migrations |
| Login says account is pending | Employee account has not been approved | Ask an authorized administrator to approve the account |
| Administrator route redirects | Invalid session or insufficient role | Verify authentication and administrator permissions |
| Delete button is not visible | Old frontend build or table horizontally scrolled | Scroll the table to the right and run `npm run build` |
| Administrator deletion fails | Self-deletion, last-admin protection or related database records | Read the displayed error and check backend logs |
| Old frontend version still appears | Browser cache or outdated `dist/` build | Run `npm run build` and hard-refresh using `Ctrl + Shift + R` |
| Chatbot-related test import error | An obsolete test references removed chatbot functionality | Review and update the obsolete test and CI workflow |
| Port 8000 is already in use | Another backend process is running | Stop the existing process or configure a different port |

---

## Security and Deployment Checklist

Before releasing the application:

### Application Security

- [ ] `backend/.env` is excluded from Git.
- [ ] No passwords, tokens or secret keys are included in source code.
- [ ] Production JWT secret is strong and unique.
- [ ] Production database credentials are protected.
- [ ] `DEBUG=false` is configured in production.
- [ ] HTTPS is enabled.
- [ ] CORS allows only trusted origins.
- [ ] Authentication and role-based authorization are working.
- [ ] Administrator account creation is restricted to authorized processes.
- [ ] Administrator deletion safeguards are working.
- [ ] The last administrator account cannot be deleted.
- [ ] Database backups are protected and restore-tested.

### Application Verification

- [ ] Frontend lint checks pass.
- [ ] Frontend production build succeeds.
- [ ] Backend tests have been executed.
- [ ] Database migrations have been reviewed and applied.
- [ ] User login and registration work.
- [ ] Administrator login works.
- [ ] Price entry and history work.
- [ ] Price correction workflows work.
- [ ] Vegetable management works.
- [ ] Analytics display expected information.
- [ ] Customer-related functionality remains available.
- [ ] Notifications work correctly.
- [ ] Administrator creation and deletion work.
- [ ] No chatbot/Ollama functionality remains in the final release.

### Deployment Verification

- [ ] Production environment variables are configured.
- [ ] Production database is reachable.
- [ ] Backend starts successfully.
- [ ] Frontend assets are available.
- [ ] API endpoints respond correctly.
- [ ] Nested frontend routes load correctly.
- [ ] Health checks work.
- [ ] Logs can be reviewed.
- [ ] Database backup and recovery procedures are documented.

---

## Support and Change History

This README should be updated whenever the application's setup instructions, environment variables, API endpoints, database migrations, deployment architecture or maintenance procedures change.

For each major release, maintain a record of:

- Release date.
- Summary of changes.
- Updated API endpoints.
- Database migration revision.
- Testing and verification performed.
- Deployment details.

The README serves as the primary technical reference for developers and authorized company personnel maintaining Veegronex FreshFlow.

**Project:** Veegronex FreshFlow  
**Organization:** Veegronex Global Trade  
**Application:** Enterprise Vegetable Price Management and Analytics System
>>>>>>> company-deployment
