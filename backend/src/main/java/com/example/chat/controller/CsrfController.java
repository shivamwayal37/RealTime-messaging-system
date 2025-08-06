package com.example.chat.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequiredArgsConstructor
public class CsrfController {

    private final CsrfTokenRepository csrfTokenRepository;
    
    private static final String CSRF_COOKIE_NAME = "XSRF-TOKEN";
    private static final String CSRF_HEADER_NAME = "X-XSRF-TOKEN";
    private static final long MAX_AGE_SECONDS = 24 * 60 * 60; // 24 hours

    @GetMapping("/api/auth/csrf-token")
    public ResponseEntity<?> getCsrfToken(HttpServletRequest request, HttpServletResponse response) {
        String requestId = UUID.randomUUID().toString();
        String origin = request.getHeader("Origin");
        
        try {
            // Set CORS headers
            response.setHeader("Access-Control-Allow-Origin", origin != null ? origin : "*");
            response.setHeader("Access-Control-Allow-Credentials", "true");
            response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Requested-With, X-CSRF-TOKEN, X-XSRF-TOKEN, Authorization");
            response.setHeader("Access-Control-Expose-Headers", "X-CSRF-TOKEN, X-XSRF-TOKEN");
            
            // Handle preflight OPTIONS request
            if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
                log.debug("Handling preflight request for CSRF token endpoint");
                return ResponseEntity.ok().build();
            }
            
            log.debug("Generating new CSRF token for request ID: {}", requestId);
            
            // Generate and save the CSRF token
            CsrfToken token = csrfTokenRepository.generateToken(request);
            if (token == null) {
                throw new IllegalStateException("Failed to generate CSRF token");
            }
            
            csrfTokenRepository.saveToken(token, request, response);
            
            // Create a simple response
            Map<String, Object> responseBody = new HashMap<>();
            responseBody.put("status", "success");
            responseBody.put("requestId", requestId);
            responseBody.put("timestamp", Instant.now().toString());
            
            Map<String, String> tokenData = new HashMap<>();
            tokenData.put("token", token.getToken());
            tokenData.put("headerName", CSRF_HEADER_NAME);
            tokenData.put("parameterName", token.getParameterName());
            tokenData.put("expiresIn", String.format("%d seconds", MAX_AGE_SECONDS));
            
            responseBody.put("data", tokenData);
            
            // Set the CSRF token in the response headers
            response.setHeader(CSRF_HEADER_NAME, token.getToken());
            response.setHeader("X-XSRF-TOKEN", token.getToken());
            
            // Set the token in a cookie
            ResponseCookie cookie = ResponseCookie.from(CSRF_COOKIE_NAME, token.getToken())
                .httpOnly(false) // Must be accessible to JavaScript
                .secure(request.isSecure())
                .path("/")
                .maxAge(Duration.ofSeconds(MAX_AGE_SECONDS))
                .sameSite("Lax")
                .build();
                
            response.setHeader(HttpHeaders.SET_COOKIE, cookie.toString());
            
            log.debug("Successfully generated CSRF token for request ID: {}", requestId);
            
            return ResponseEntity.ok()
                .header("X-Request-ID", requestId)
                .body(responseBody);
                
        } catch (Exception e) {
            log.error("Error generating CSRF token for request ID {}: {}", requestId, e.getMessage(), e);
            
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("status", "error");
            errorResponse.put("requestId", requestId);
            errorResponse.put("timestamp", Instant.now().toString());
            errorResponse.put("message", "Failed to generate CSRF token");
            errorResponse.put("details", e.getMessage());
            
            return ResponseEntity.status(HttpServletResponse.SC_INTERNAL_SERVER_ERROR)
                .header("X-Request-ID", requestId)
                .body(errorResponse);
        }
    }
    
    private ResponseEntity<Map<String, Object>> createErrorResponse(int status, String message, String requestId) {
        Map<String, Object> errorResponse = new HashMap<>();
        errorResponse.put("status", "error");
        errorResponse.put("message", message);
        errorResponse.put("requestId", requestId);
        errorResponse.put("timestamp", System.currentTimeMillis());
        
        return ResponseEntity.status(status).body(errorResponse);
    }
}