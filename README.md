# AI-Powered E-Commerce Platform

An AI-powered e-commerce web application designed to simplify online shopping through conversational product discovery, product search, and comparison.

The platform combines a modern React frontend with a Node.js and Express backend, MongoDB for data management, and an AI shopping assistant prototype powered by Ollama.

## Live Demo

- **Frontend:** https://ai-ecommerce-frontend-lemon.vercel.app/
- **Backend:** https://ai-ecommerce-776l.onrender.com
- **GitHub:** https://github.com/Anish-649/AI-Ecommerce

> Note: The AI assistant currently uses a locally hosted Ollama model. Its AI functionality requires a properly configured AI service to work in the deployed environment.

## Features

### 1. E-Commerce Functionality
- Browse and explore available products.
- View individual product details.
- Add products to the shopping cart.
- Manage cart items.
- Navigate between different sections of the store.

### 2. AI Shopping Assistant (Prototype)
- Conversational interaction with the shopping assistant.
- Search for products using natural language.
- Retrieve relevant products from the product catalog.
- Compare multiple products to help users make purchasing decisions.
- Use an AI model through Ollama for conversational responses.

### 3. Backend and Database
- RESTful API architecture using Node.js and Express.js.
- MongoDB for product and application data management.
- Frontend and backend communication through API endpoints.
- Product retrieval and shopping cart operations.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| AI Integration | Ollama, Qwen3 4B |
| API | REST APIs |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## System Architecture

```text
                 User
                   |
                   v
          React.js Frontend
                   |
                   v
             Express API
                   |
          +--------+--------+
          |                 |
          v                 v
      MongoDB          AI Assistant
          |                 |
          v                 v
    Product Data       Ollama Model
          |
          v
    Product Results
          |
          v
     React Frontend
```

## Project Structure

```text
AI-Ecommerce/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ai/
│   │   │   ├── navbar/
│   │   │   └── ...
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   └── package.json
│
├── backend/
│   ├── controllers/
│   ├── routes/
│   ├── services/
│   ├── models/
│   ├── config/
│   └── package.json
│
└── README.md
```

*The structure above is illustrative; adjust it to match the actual repository.*

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js and npm
- MongoDB or a MongoDB Atlas account
- Ollama (for the local AI assistant prototype)

### 1. Clone the Repository

```bash
git clone https://github.com/Anish-649/AI-Ecommerce.git
cd AI-Ecommerce
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Install Backend Dependencies

Open another terminal:

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create the required `.env` files based on the variables referenced in your backend and frontend configuration.

For example, the frontend API URL is:

```env
VITE_API_URL=http://localhost:5000
```

Configure your MongoDB connection and AI service settings using the actual environment variable names expected by your backend.

Never commit API keys, database credentials, or other secrets to GitHub.

### 5. Run the Application

Start the backend and frontend using the development scripts defined in their respective `package.json` files.

For the local AI prototype, install and run Ollama and make sure the configured model is available.

## Future Enhancements

The following features are planned to make the platform more intelligent, automated, and production-ready.

### Phase 1 — Production-Ready AI Assistant
- Integrate a hosted LLM API so the assistant works without requiring a locally running Ollama server.
- Improve product retrieval using semantic search and vector embeddings.
- Add conversation context and multi-turn memory.
- Improve error handling and AI response reliability.

### Phase 2 — Agentic Shopping Experience
- Build specialized agents for product discovery, comparison, and recommendations.
- Add personalized recommendations based on user preferences and shopping history.
- Implement intelligent upselling and cross-selling.
- Create a shopping workflow that can guide users from product selection to checkout.

### Phase 3 — Voice-Based Shopping
- Add speech-to-text for voice-based product searches.
- Integrate text-to-speech for spoken assistant responses.
- Support conversational product discovery through voice commands.
- Build a hands-free shopping experience.

### Phase 4 — Automated Checkout and Payments
- Integrate a payment gateway such as Razorpay.
- Add order creation and order tracking.
- Implement checkout assistance and payment status verification.
- Introduce secure user authentication and order history.

### Phase 5 — Production Optimization
- Add automated testing for frontend and backend APIs.
- Implement logging, monitoring, and performance tracking.
- Improve API security, validation, and rate limiting.
- Optimize database queries and product search performance.
- Add CI/CD pipelines for automated deployment.

## Project Vision

The long-term goal is to transform a traditional e-commerce platform into an AI-driven shopping experience where users can discover products through natural conversations, receive personalized recommendations, compare options, and complete purchases with minimal manual effort.

## Author

**Anish Raj**

B.Tech — Computer Systems and Business Systems

[GitHub](https://github.com/Anish-649)
