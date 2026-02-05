# Chat App

This is a Next.js chat application using Shadcn UI and MongoDB.

## Getting Started

1.  **Start MongoDB with Docker**:
    Ensure you have Docker installed, then run:
    ```bash
    npm run docker:up
    ```
    This starts MongoDB at `localhost:27017` and Mongo Express at `localhost:8081`.

2.  **Environment Setup**:
    The project requires a MongoDB connection string. A default one is set in `.env.local`:
    ```
    MONGODB_URI=mongodb://localhost:27017/chat-app
    ```
    If you have a remote MongoDB (e.g., Atlas), update this file.

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Run the Development Server**:
    ```bash
    npm run dev
    ```

4.  **Open the App**:
    Open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

-   **Real-time-ish Messaging**: Polling mechanism to fetch new messages.
-   **User Identity**: Simple username-based login.
-   **Modern UI**: Built with Shadcn UI and Tailwind CSS.