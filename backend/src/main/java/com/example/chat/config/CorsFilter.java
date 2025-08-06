package com.example.chat.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.List;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@Slf4j
@RequiredArgsConstructor
public class CorsFilter implements Filter {

    private static final List<String> DEFAULT_ALLOWED_ORIGINS = List.of("*");
    private static final List<String> DEFAULT_ALLOWED_METHODS = List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH");
    private static final List<String> DEFAULT_ALLOWED_HEADERS = List.of(
        "Authorization", "Content-Type", "X-Requested-With", "Accept", "Origin", 
        "Access-Control-Request-Method", "Access-Control-Request-Headers",
        "X-CSRF-TOKEN", "X-XSRF-TOKEN"
    );
    private static final List<String> DEFAULT_EXPOSED_HEADERS = List.of(
        "Authorization", "Content-Type", "X-Requested-With", "Origin", "Accept",
        "X-CSRF-TOKEN", "X-XSRF-TOKEN"
    );
    
    @Value("#{'${app.cors.allowed-origins:*}'.split(',')}")
    private List<String> allowedOrigins = DEFAULT_ALLOWED_ORIGINS;
    
    @Value("#{'${app.cors.allowed-methods:GET,POST,PUT,DELETE,OPTIONS,PATCH}'.split(',')}")
    private List<String> allowedMethods = DEFAULT_ALLOWED_METHODS;
    
    @Value("#{'${app.cors.allowed-headers:Authorization,Content-Type,X-Requested-With,Accept,Origin,Access-Control-Request-Method,Access-Control-Request-Headers,X-CSRF-TOKEN,X-XSRF-TOKEN}'.split(',')}")
    private List<String> allowedHeaders = DEFAULT_ALLOWED_HEADERS;
    
    @Value("#{'${app.cors.exposed-headers:Authorization,Content-Type,X-Requested-With,Origin,Accept,X-CSRF-TOKEN,X-XSRF-TOKEN}'.split(',')}")
    private List<String> exposedHeaders = DEFAULT_EXPOSED_HEADERS;
    
    @Value("${app.cors.allow-credentials:true}")
    private boolean allowCredentials = true;
    
    @Value("${app.cors.max-age:3600}")
    private long maxAge = 3600;

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) 
            throws IOException, ServletException {
        HttpServletResponse response = (HttpServletResponse) res;
        HttpServletRequest request = (HttpServletRequest) req;
        
        String origin = request.getHeader("Origin");
        String requestMethod = request.getMethod();
        
        // Log the incoming request for debugging
        log.debug("Incoming request - Method: {}, Origin: {}, Path: {}", 
                requestMethod, origin, request.getRequestURI());
        
        // Always set Vary header to prevent caching of CORS responses
        response.setHeader("Vary", "Origin, Access-Control-Request-Method, Access-Control-Request-Headers");
        
        // Determine allowed origin
        String allowedOrigin = determineAllowedOrigin(origin);
        
        // Set CORS headers
        response.setHeader("Access-Control-Allow-Origin", allowedOrigin);
        response.setHeader("Access-Control-Allow-Methods", String.join(", ", allowedMethods));
        response.setHeader("Access-Control-Allow-Headers", String.join(", ", allowedHeaders));
        response.setHeader("Access-Control-Expose-Headers", String.join(", ", exposedHeaders));
        response.setHeader("Access-Control-Allow-Credentials", String.valueOf(allowCredentials));
        response.setHeader("Access-Control-Max-Age", String.valueOf(maxAge));
        
        // Handle preflight OPTIONS request
        if ("OPTIONS".equalsIgnoreCase(requestMethod)) {
            response.setStatus(HttpServletResponse.SC_OK);
            log.debug("Preflight request handled successfully for origin: {}", origin);
            return;
        }
        
        // Continue the filter chain
        chain.doFilter(request, response);
    }
    
    private String determineAllowedOrigin(String requestOrigin) {
        if (requestOrigin == null || requestOrigin.isEmpty()) {
            return "*";
        }
        
        // If we're allowing all origins or the specific origin is in the allowed list
        if (allowedOrigins.contains("*") || allowedOrigins.contains(requestOrigin)) {
            return requestOrigin;
        }
        
        // Try to match with a wildcard pattern (e.g., "*.example.com")
        for (String allowedOrigin : allowedOrigins) {
            if (allowedOrigin.startsWith("*.") && 
                requestOrigin.endsWith(allowedOrigin.substring(1))) {
                return requestOrigin;
            }
        }
        
        log.warn("Origin '{}' not in allowed origins: {}", requestOrigin, allowedOrigins);
        return ""; // Return empty string to indicate origin not allowed
    }
    
    @Override
    public void init(FilterConfig filterConfig) {
        // Not needed
    }

    @Override
    public void destroy() {
        // Not needed
    }
}
