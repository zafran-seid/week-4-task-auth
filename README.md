Authenticated Tasks API

This is a simple backend API built with Fastify, Prisma, and PostgreSQL. It allows users to register and log in securely, then create and manage their own tasks. Authentication is handled using JSON Web Tokens, and passwords are stored safely using hashing.

The API provides endpoints for user registration and login, along with protected task routes. Once authenticated, a user can create tasks, view only their own tasks, update them, and delete them. Each task is linked to the user who created it, ensuring that no user can access another user’s data.

This project demonstrates basic authentication, authorization, and database integration in a clean and minimal setup.
