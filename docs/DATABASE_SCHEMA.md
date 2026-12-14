# Database schema

Reddit Clone stores its data in six MongoDB collections. The diagram reflects the Mongoose models on `main` at commit `623e114`.

## Entity relationship diagram

[Download the PNG version](database-schema.png).

```mermaid
erDiagram
    direction LR

    USERS ||..o{ COMMUNITIES : creates
    USERS ||..o{ MEMBERSHIPS : holds
    COMMUNITIES ||..o{ MEMBERSHIPS : has
    USERS ||..o{ POSTS : authors
    COMMUNITIES ||..o{ POSTS : contains
    USERS ||..o{ COMMENTS : writes
    POSTS ||..o{ COMMENTS : receives
    COMMENTS |o..o{ COMMENTS : parent_of
    USERS ||..o{ VOTES : casts
    POSTS ||..o{ VOTES : receives
    POSTS ||--o{ POST_MEDIA : embeds

    USERS {
        ObjectId _id PK
        String username UK "required"
        String email UK "required"
        String password "hash; required without googleId"
        String googleId UK "optional; sparse index"
        String bio
        String displayName
        String avatar
        String profileImage
        String bannerColor
        String gender "enum"
        String website
        Date createdAt
        Date updatedAt
        Number __v
    }

    COMMUNITIES {
        ObjectId _id PK
        String name UK "required; lowercased"
        String description "required"
        String topic "required"
        String type "Public, Restricted, Private"
        ObjectId creator FK
        Date createdAt
        Date updatedAt
        Number __v
    }

    MEMBERSHIPS {
        ObjectId _id PK
        ObjectId user FK
        ObjectId community FK
        String role "member or moderator"
        Boolean approved
        Boolean pending
        Boolean invited
        Date createdAt
        Date updatedAt
        Number __v
    }

    POSTS {
        ObjectId _id PK
        String title "required; max 300 characters"
        String content
        ObjectId author FK
        ObjectId community FK
        Number votes "aggregate score"
        SubdocumentArray media
        Date createdAt
        Date updatedAt
        Number __v
    }

    POST_MEDIA {
        ObjectId _id "embedded subdocument ID"
        String url "required"
        String type "required; image or video"
        String filename "optional"
    }

    COMMENTS {
        ObjectId _id PK
        String body "required; max 10000 characters"
        ObjectId author FK
        ObjectId post FK
        ObjectId parent FK "optional; defaults to null"
        Boolean isDeleted
        Date createdAt
        Date updatedAt
        Number __v
    }

    VOTES {
        ObjectId _id PK
        ObjectId user FK
        ObjectId post FK
        Number voteType "required; 1 or -1"
        Date createdAt
        Date updatedAt
        Number __v
    }
```

`PK` marks a collection document's primary key, `UK` marks a single-field unique key, and `FK` marks a Mongoose `ObjectId` reference. Each reference is required except `comments.parent`. A top-level comment has no parent, and any comment can have zero or more replies. `POST_MEDIA` shows the embedded structure of `posts.media`. Each attachment belongs to one post and has its own subdocument ID.

Mongoose supplies the document IDs, `createdAt` and `updatedAt` timestamps, and the default `__v` version key for the six collection schemas.

## Unique constraints and indexes

Each collection has the MongoDB unique index on `_id`. In the table, `1` indicates ascending order and `-1` indicates descending order.

| Collection | Index keys in order | Constraint or purpose |
| --- | --- | --- |
| `users` | `{ username: 1 }` | Unique username |
| `users` | `{ email: 1 }` | Unique email |
| `users` | `{ googleId: 1 }` | Sparse unique Google account ID |
| `communities` | `{ name: 1 }` | Unique lowercase community name |
| `memberships` | `{ user: 1, community: 1 }` | One membership per user and community |
| `posts` | `{ community: 1, createdAt: -1, _id: -1 }` | Community feed ordered by newest |
| `posts` | `{ community: 1, votes: -1, createdAt: -1, _id: -1 }` | Community feed ordered by score |
| `posts` | `{ createdAt: -1, _id: -1 }` | Home feed ordered by newest |
| `posts` | `{ votes: -1, createdAt: -1, _id: -1 }` | Home feed ordered by score |
| `posts` | `{ author: 1, createdAt: -1 }` | Posts by author and creation date |
| `comments` | `{ post: 1, createdAt: 1 }` | Comments by post, oldest first |
| `votes` | `{ user: 1, post: 1 }` | One vote per user and post |
| `votes` | `{ post: 1 }` | Vote lookup and deletion by post |

## Field defaults and validation

- **Users.** The profile strings default to empty strings except `bannerColor`, which defaults to `#b83900`. The `gender` options are an empty string, `Female`, `Male`, `Other`, and `Prefer not to say`.
- **Communities and memberships.** Community type defaults to `Public`. Membership role defaults to `member`, and `approved`, `pending`, and `invited` default to `false`.
- **Posts.** The title and content are trimmed. Content defaults to an empty string, the vote score starts at zero, and the media array starts empty. A post must have text or at least one attachment.
- **Comments.** The body is trimmed, `parent` defaults to `null`, and `isDeleted` defaults to `false`.
