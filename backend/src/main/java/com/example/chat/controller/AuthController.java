package com.example.chat.controller;

import com.example.chat.exception.AppException;
import com.example.chat.dto.JwtAuthResponse;
import com.example.chat.dto.LoginRequest;
import com.example.chat.dto.SignUpRequest;
import com.example.chat.security.JwtTokenProvider;
import com.example.chat.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final JwtTokenProvider tokenProvider;

    @PostMapping("/signin")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        try {
            log.info("Login attempt for user: {}", loginRequest.getUsernameOrEmail());
            String token = authService.authenticateUser(loginRequest);
            log.info("Login successful for user: {}", loginRequest.getUsernameOrEmail());
            return ResponseEntity.ok(new JwtAuthResponse(token, "Bearer"));
        } catch (Exception e) {
            log.error("Login error: {}", e.getMessage());
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("message", "Invalid username or password");
            errorResponse.put("status", "error");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorResponse);
        }
    }

    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@Valid @RequestBody SignUpRequest signUpRequest) {
        String requestId = UUID.randomUUID().toString();
        log.info("[{}] Received registration request for user: {}", requestId, signUpRequest.getEmail());
        
        try {
            log.debug("[{}] Processing registration for username: {}, email: {}", 
                requestId, signUpRequest.getUsername(), signUpRequest.getEmail());
                
            // Log the incoming request data
            log.debug("[{}] Registration data - Name: {}, Username: {}, Email: {}", 
                requestId, signUpRequest.getName(), signUpRequest.getUsername(), signUpRequest.getEmail());
            
            // Process registration
            ResponseEntity<?> response = authService.registerUser(signUpRequest);
            log.info("[{}] Registration successful for user: {}", requestId, signUpRequest.getEmail());
            return response;
            
        } catch (AppException e) {
            log.warn("[{}] Registration validation failed: {}", requestId, e.getMessage());
            
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("status", "error");
            errorResponse.put("message", e.getMessage());
            errorResponse.put("requestId", requestId);
            
            return ResponseEntity.badRequest().body(errorResponse);
            
        } catch (Exception e) {
            log.error("[{}] Unexpected error during user registration: {}", requestId, e.getMessage(), e);
            
            // More detailed error message for debugging
            String errorMessage = e.getCause() != null ? 
                e.getCause().getMessage() : e.getMessage();
                
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("status", "error");
            errorResponse.put("message", "An unexpected error occurred: " + errorMessage);
            errorResponse.put("requestId", requestId);
            errorResponse.put("errorType", e.getClass().getSimpleName());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }
}
