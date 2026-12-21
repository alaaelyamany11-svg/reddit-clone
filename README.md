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
- Send, accept, and decline community invitations.
- View community posts and information.
- Community moderation.
- Moderator member management and removal.
- Moderators can remove any post in their community, including its associated votes and comments.

### Posts and Voting

- Create, view, edit, and delete posts.
- Upload image and video attachments.
- Support text-only and media-only posts.
- Home feed and community posts.
- Sort posts by New and Top.
- Paginated post feeds.
- Upvote and downvote posts.
- Change or remove existing votes.

### Comments and Replies

- Add comments to posts.
- Create nested replies.
- Edit and delete personal comments.
- Preserve replies when a parent comment is deleted.
- Moderator removal of comments.

### AI Integration

- AI-powered post summarization using Google Gemini.
- Display generated summaries within the application.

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
  - `models/` – Database schemas.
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

### 1. Clone the Repository

```bash
git clone https://github.com/alaaelyamany11-svg/reddit-clone.git
cd reddit-clone
```

### 2. Install Dependencies

```bash
npm --prefix backend ci
npm --prefix frontend ci
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` directory:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model_id
```

Configure Gemini credentials to enable AI summarization.

For Google Sign-In, configure matching OAuth client IDs in `frontend/src/googleConfig.js` and `backend/googleConfig.js`. Add the frontend URL to the authorized JavaScript origins in the Google OAuth configuration.

For a custom backend URL, create a `.env` file inside the `frontend` directory:

```env
VITE_API_URL=http://localhost:5000
```

Keep environment variables and private credentials secure. Do not commit `.env` files to GitHub.

## Running the Application

### Start the Backend

```bash
npm --prefix backend start
```

Backend URL: `http://localhost:5000`

### Start the Frontend

Open a separate terminal:

```bash
npm --prefix frontend run dev
```

Frontend URL: `http://localhost:5173`

## Database Overview

The application uses MongoDB with Mongoose to manage six main collections.

| Collection | Purpose |
|---|---|
| Users | Account information and user profiles |
| Communities | Community information and settings |
| Memberships | Membership, invitations, roles, and approval status |
| Posts | Published content and media attachments |
| Comments | Comments and nested replies |
| Votes | User voting records |

The database schema defines document fields, data types, relationships, unique constraints, and indexes.

- [Database Schema Diagram](docs/DATABASE_SCHEMA.md)
- [Database Schema – PNG Version](docs/database-schema.png)

## API Overview

The application provides RESTful APIs for the following modules:

| Module | Operations |
|---|---|
| Authentication | Registration, login, and Google authentication |
| Users | Profile management and user search |
| Communities | Creation, discovery, membership, invitations, and moderation |
| Posts | Creation, retrieval, editing, and deletion |
| Voting | Upvotes, downvotes, and vote removal |
| Comments | Comments, replies, editing, and deletion |
| AI | Post summarization |

Protected endpoints require JWT authentication.

For the complete route list, authentication requirements, request formats, and response details, see the [API Documentation](docs/API.md).

Postman collections are available in the `postman/` directory.

## Deployment (Bonus)

The application is deployed on Railway using MongoDB Atlas.

- [Live Website](https://graceful-caring-production-9b60c289.up.railway.app)
- [Backend API](https://reddit-clone-production-6cee92e2.up.railway.app)

## Project Documentation

- [Database Schema Diagram](docs/DATABASE_SCHEMA.md)
- [Database Schema Image](docs/database-schema.png)
- [API Documentation](docs/API.md)
- [AI Integration Documentation](docs/AI_INTEGRATION.md)

## Team Contributions

### Alaa – Authentication & User Management

- User registration, login, and logout
- Google Sign-In
- Profile viewing and editing
- Profile customization
- User search and public profiles
- User authentication and authorization
- JWT authentication and password hashing
- User database management

### Hana – Communities & Moderation

- Community creation and discovery
- Community search
- Joining and leaving communities
- Community details page
- Community membership management
- Membership requests and approval
- Community invitations and member management
- Community moderation and content management

### Rama – Posts, Feed & Voting

- Post creation, editing, and deletion
- Post display and home feed
- Image and video attachments
- Upvoting and downvoting
- Post sorting and pagination

### Sarah – Comments & AI Integration

- Comment creation, editing, and deletion
- Comment replies and nested threads
- Comment display and management
- Google Gemini API integration
- AI-powered post summarization

## Academic Purpose

This project demonstrates full-stack web development, RESTful API design, database integration, user authentication, AI integration, and collaborative software development using Git and GitHub.
