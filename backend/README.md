# Real-Time Chat Application - Backend

This is the backend service for a real-time chat application built with Spring Boot, WebSockets, Kafka, and MongoDB.

## Prerequisites

- Java 17 or higher
- Maven
- MongoDB
- Apache Kafka
- Node.js and npm (for frontend)

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd realtime-chat-app/backend
```

### 2. Configure the application

Copy the `application.yml` file and update the configuration as needed:

```yaml
# application.yml
spring:
  data:
    mongodb:
      uri: mongodb://localhost:27017/chatdb
  kafka:
    bootstrap-servers: localhost:9092

jwt:
  secret: your-secret-key-here-please-change-this-in-production
  expiration: 86400000 # 24 hours in milliseconds
```

### 3. Build the application

```bash
./mvnw clean package
```

### 4. Run the application

```bash
java -jar target/chat-app-backend-0.0.1-SNAPSHOT.jar
```

The application will be available at `http://localhost:8080`

## API Documentation

Once the application is running, you can access the API documentation at:
- Swagger UI: http://localhost:8080/swagger-ui.html
- OpenAPI JSON: http://localhost:8080/v3/api-docs

## WebSocket Endpoints

- WebSocket Connection: `ws://localhost:8080/ws`
- Public chat endpoint: `/app/chat.sendMessage`
- Private message endpoint: `/app/chat.sendPrivateMessage`
- User subscription: `/user/queue/private`
- Public subscription: `/topic/public`

## Features

- JWT-based authentication
- Real-time messaging using WebSockets
- Message persistence with MongoDB
- Message broadcasting with Kafka
- User presence tracking
- Typing indicators
- Message status (sent, delivered, read)
- User search and profiles

## Project Structure

```
src/main/java/com/example/chat/
├── config/               # Configuration classes
├── controller/           # REST and WebSocket controllers
├── dto/                  # Data Transfer Objects
├── exception/            # Custom exceptions
├── model/                # MongoDB document models
├── repository/           # MongoDB repositories
├── security/             # Security configuration and JWT
├── service/              # Business logic services
└── websocket/            # WebSocket configuration and handlers
```

## Testing

Run the tests with:

```bash
./mvnw test
```

## Deployment

### Docker

Build and run the application with Docker:

```bash
docker-compose up --build
```

### Kubernetes

For Kubernetes deployment, see the `k8s/` directory for example configurations.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
