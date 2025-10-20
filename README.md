# Backend Application

This is a backend application built using Node.js, Express.js, and MongoDB, featuring JWT authentication and an Admin Panel API. The project follows the MVC architecture and is structured to provide a clear separation of concerns.

## Features

- User registration and authentication
- Admin login and user management
- JWT-based authentication
- Error handling middleware
- User profile management
- Referral tracking
- Admin analytics

## Technologies Used

- Node.js
- Express.js
- MongoDB (with Mongoose)
- JSON Web Tokens (JWT)
- Bcrypt for password hashing
- dotenv for environment variable management

## Project Structure

```
backend-app
├── src
│   ├── config
│   │   └── db.js
│   ├── controllers
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   └── userController.js
│   ├── middlewares
│   │   ├── authMiddleware.js
│   │   └── errorHandler.js
│   ├── models
│   │   ├── admin.js
│   │   ├── user.js
│   │   └── index.js
│   ├── routes
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   └── userRoutes.js
│   ├── utils
│   │   └── jwt.js
│   ├── app.js
│   └── server.js
├── package.json
└── README.md
```

## Setup Instructions

1. **Clone the repository:**
   ```
   git clone <repository-url>
   cd backend-app
   ```

2. **Install dependencies:**
   ```
   npm install
   ```

3. **Set up environment variables:**
   Create a `.env` file in the root directory and add the following:
   ```
   MONGODB_URI=<your_mongodb_connection_string>
   JWT_SECRET=<your_jwt_secret>
   ```

4. **Run the application:**
   ```
   npm start
   ```

## Usage

- **Authentication:**
  - Register a new user: `POST /api/auth/register`
  - Login: `POST /api/auth/login`
  - Logout: `POST /api/auth/logout`

- **Admin Routes:**
  - Admin login: `POST /api/admin/login`
  - View users: `GET /api/admin/users`
  - Block/Unblock user: `PATCH /api/admin/users/:id/block`

- **User Routes:**
  - View profile: `GET /api/user/profile`
  - Update profile: `PUT /api/user/profile`

## Contributing

Feel free to submit issues or pull requests for improvements or bug fixes. 

## License

This project is licensed under the MIT License.