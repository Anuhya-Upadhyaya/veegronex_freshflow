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

From PowerShell:

```powershell
cd E:\Anuhya\vegetable-price-dashboard\backend

.\.venv\Scripts\Activate.ps1
```

Check the current migration:

```powershell
alembic current
```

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

```text
http://127.0.0.1:8000
```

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

---

## Troubleshooting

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
