# Real-Time Messaging System

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Java](https://img.shields.io/badge/Java-17%2B-blue.svg)](https://www.java.com/)
[![React](https://img.shields.io/badge/React-18.2.0-61DAFB.svg)](https://reactjs.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.4-6DB33F.svg)](https://spring.io/projects/spring-boot)

A modern, real-time messaging application built with Spring Boot and React, featuring instant messaging, user presence, and secure authentication.

## ✨ Features

- 🔐 JWT Authentication
- 💬 Real-time messaging with WebSocket
- 👥 User presence and online status
- 📱 Responsive design
- 🔄 Message read receipts
- 🔍 Search functionality
- 🎨 Dark/Light mode
- 📱 Mobile-friendly interface

## 🚀 Tech Stack

**Frontend:**
- React 18
- Redux Toolkit
- Material-UI
- Socket.IO Client
- Axios

**Backend:**
- Java 17
- Spring Boot 3.2.4
- Spring Security
- WebSocket
- JPA/Hibernate
- PostgreSQL/MySQL
- JWT Authentication

## 🛠️ Prerequisites

- JDK 17 or higher
- Node.js 16+ and npm 8+
- MySQL 8.0+ or PostgreSQL 14+
- Maven 3.8+ or Gradle 8.4+

## 🚀 Getting Started

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Configure the database in `application.properties`

3. Build and run:
   ```bash
   ./gradlew bootRun
   ```
   The backend will be available at `http://localhost:8080`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```
   The frontend will be available at `http://localhost:3000`

## 🔧 Environment Variables

Create a `.env` file in the frontend directory:

```env
REACT_APP_API_URL=http://localhost:8080/api
REACT_APP_WS_URL=ws://localhost:8080/ws
```

## 🌐 API Documentation

API documentation is available at `http://localhost:8080/swagger-ui.html` when the backend is running.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📧 Contact

Your Name - [@yourtwitter](https://twitter.com/yourtwitter) - your.email@example.com

Project Link: [https://github.com/yourusername/real-time-messaging-system](https://github.com/yourusername/real-time-messaging-system)

## 🙏 Acknowledgments

- [Spring Boot](https://spring.io/projects/spring-boot)
- [React](https://reactjs.org/)
- [Material-UI](https://mui.com/)
- [Socket.IO](https://socket.io/)
- [JWT](https://jwt.io/)
