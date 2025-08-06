package com.example.chat.controller;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/test")
@Slf4j
public class TestController {

    @GetMapping("/public")
    public ResponseEntity<Map<String, Object>> publicEndpoint() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "This is a public endpoint");
        response.put("timestamp", Instant.now().toString());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/protected")
    public ResponseEntity<Map<String, Object>> protectedEndpoint(
            HttpServletRequest request,
            @RequestHeader(value = "X-XSRF-TOKEN", required = false) String csrfToken) {
        
        log.info("Protected endpoint called with CSRF token: {}", csrfToken);
        
        Map<String, Object> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "This is a protected endpoint");
        response.put("timestamp", Instant.now().toString());
        response.put("csrfTokenReceived", csrfToken != null);
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/user-agent")
    public ResponseEntity<Map<String, Object>> getUserAgent(
            @RequestHeader("User-Agent") String userAgent) {
        
        Map<String, Object> response = new HashMap<>();
        response.put("status", "success");
        response.put("userAgent", userAgent);
        response.put("timestamp", Instant.now().toString());
        
        return ResponseEntity.ok(response);
    }
}
