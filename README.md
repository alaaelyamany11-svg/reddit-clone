# Reddit Clone

**Web Development – Fall 2026**

## Project Overview

A full-stack web application inspired by Reddit, developed as part of the Fall 2026 Web Development course. The platform allows users to create communities, publish posts, interact through voting and threaded comments, and generate AI-powered post summaries.

## Features

### Authentication and User Management

- User registration and login.
- Login using email or username.
- Google Sign-In.
- JWT-based authentication.
- View and edit personal profiles.
- Customize profile pictures, avatars, and banner colors.
- Search for users and view their public profiles.
- Logout functionality.

### Community Management

- Create Public, Restricted, and Private communities.
- Search and discover communities.
- Join and leave communities.
- Membership requests and moderator approval.
- View community posts and information.
- Community moderation.

### Posts and Voting

- Create, view, edit, and delete posts.
- Upload image and video attachments.
- View posts through the home feed and community pages.
- Sort posts by New and Top.
- Paginated post feeds.
- Upvote and downvote posts.
- Change or remove existing votes.

### Comments and Replies

- Add comments to posts.
- Create nested replies.
- Edit and delete personal comments.
- Preserve replies when a parent comment is deleted.
- Moderator removal of inappropriate comments.

### AI Integration

- Generate post summaries using the Google Gemini API.
- Display summaries directly within the application.
- Provide AI summarization for authenticated users.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, CSS |
| Routing | React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs, Google OAuth |
| AI Integration | Google Gemini API |
| API Testing | Postman |
| Version Control | Git and GitHub |

## Project Structure

- `frontend/` – React frontend application.
  - `src/` – Application pages, routing, and API clients.
  - `src/components/` – Reusable UI components.
  - `src/communities/` – Community management interfaces.
- `backend/` – Express backend application.
  - `controllers/` – Request handling and application logic.
  - `models/` – MongoDB database schemas.
  - `routes/` – API routes.
  - `middleware/` – Authentication and authorization.
  - `services/` – External service integration.
  - `utils/` – Utility functions.
  - `server.js` – Backend entry point.
- `docs/` – Project documentation.
- `postman/` – API testing collections.
- `README.md` – Project overview and setup instructions.

## Installation and Setup

### Prerequisites

- Node.js 24
- npm
- Git
- MongoDB Atlas or a local MongoDB replica set
- Google OAuth client ID for Google Sign-In
- Gemini API key for AI summarization

### 1. Clone the Repository

    git clone https://github.com/alaaelyamany11-svg/reddit-clone.git
    cd reddit-clone

### 2. Install Dependencies

    npm --prefix backend ci
    npm --prefix frontend ci

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` directory:

    MONGO_URI=your_mongodb_connection_string
    JWT_SECRET=your_jwt_secret
    PORT=5000
    FRONTEND_URL=http://localhost:5173
    GEMINI_API_KEY=your_gemini_api_key
    GEMINI_MODEL=your_gemini_model_id

The Gemini configuration is required for AI summarization. Other application features can run independently.

Google Sign-In requires matching OAuth client IDs in `frontend/src/googleConfig.js` and `backend/googleConfig.js`.

Environment files containing credentials must not be committed to GitHub.

## Running the Application

### Start the Backend

Open a terminal in the project root:

    npm --prefix backend start

The backend runs at:

    http://localhost:5000

### Start the Frontend

Open another terminal:

    npm --prefix frontend run dev

The frontend runs at:

    http://localhost:5173

## Database Overview

The application uses MongoDB to manage:

| Collection | Purpose |
|---|---|
| Users | Account information and user profiles |
| Communities | Community information and settings |
| Memberships | Community membership and approval status |
| Posts | Published content and media attachments |
| Comments | Comments and nested replies |
| Votes | User voting records |

Mongoose is used to define schemas and manage database operations.

## API Overview

The backend provides RESTful APIs for the following modules:

| Module | Operations |
|---|---|
| Authentication | Registration, login, and Google authentication |
| Users | Profile management and user search |
| Communities | Creation, discovery, membership, and moderation |
| Posts | Creation, retrieval, editing, deletion, and sorting |
| Voting | Upvotes, downvotes, and vote removal |
| Comments | Creation, replies, editing, and deletion |
| AI | Post summarization |

Protected endpoints require a valid JWT through the Authorization header.

Moderator operations require appropriate community permissions.

## Security

- Password hashing using bcryptjs.
- JWT-based authentication for protected operations.
- Authorization checks for protected resources.
- Ownership checks for content editing and deletion.
- Community moderator permissions.
- Environment variables for sensitive credentials.

## Known Limitations

- Some frontend API clients currently use a fixed local backend address.
- AI summarization requires valid Gemini configuration.
- Private community authorization requires further backend validation.
- Some database cleanup and validation operations can be improved.

## Team Contributions

The project was developed collaboratively across four main areas:

- Authentication and User Management.
- Posts and Voting.
- Community Management.
- Comments and AI Integration.

## Academic Purpose

This project was developed for the Fall 2026 Web Development course to demonstrate full-stack development, RESTful API design, database integration, authentication, and collaborative software development using Git and GitHub.
