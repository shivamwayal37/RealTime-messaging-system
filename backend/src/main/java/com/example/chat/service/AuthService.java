package com.example.chat.service;

import com.example.chat.dto.LoginRequest;
import com.example.chat.dto.SignUpRequest;
import com.example.chat.security.JwtTokenProvider;
import com.example.chat.exception.AppException;
import com.example.chat.model.Role;
import com.example.chat.model.User;
import com.example.chat.repository.UserRepository;
import com.example.chat.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    
    private ResponseEntity<?> createSuccessResponse(User savedUser) {
        try {
            // Generate JWT token
            String token = tokenProvider.generateToken(
                new UsernamePasswordAuthenticationToken(
                    savedUser.getEmail(),
                    savedUser.getPassword()
                )
            );
            
            // Create response
            Map<String, Object> response = new HashMap<>();
            response.put("token", token);
            
            // Add user details to response
            Map<String, Object> userResponse = new HashMap<>();
            userResponse.put("id", savedUser.getId());
            userResponse.put("name", savedUser.getName());
            userResponse.put("username", savedUser.getUsername());
            userResponse.put("email", savedUser.getEmail());
            userResponse.put("roles", savedUser.getRoles());
            
            response.put("user", userResponse);
            
            log.debug("Registration successful for user: {}", savedUser.getEmail());
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            log.error("Error creating success response: {}", e.getMessage(), e);
            throw new AppException("Error creating user response");
        }
    }

    public String authenticateUser(LoginRequest loginRequest) {
        try {
            log.debug("Attempting to authenticate user: {}", loginRequest.getUsernameOrEmail());
            
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            loginRequest.getUsernameOrEmail(),
                            loginRequest.getPassword()
                    )
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);
            String token = tokenProvider.generateToken(authentication);
            log.info("Successfully authenticated user: {}", loginRequest.getUsernameOrEmail());
            return token;
            
        } catch (BadCredentialsException e) {
            log.warn("Authentication failed - bad credentials for user: {}", loginRequest.getUsernameOrEmail());
            throw new AppException("Invalid username or password");
        } catch (AuthenticationException e) {
            log.error("Authentication error for user {}: {}", loginRequest.getUsernameOrEmail(), e.getMessage(), e);
            throw new AppException("Authentication failed: " + e.getMessage());
        }
    }

    public ResponseEntity<?> registerUser(SignUpRequest signUpRequest) {
        log.info("Starting user registration for email: {}", signUpRequest.getEmail());
        log.debug("Registration request details - Name: {}, Username: {}, Email: {}", 
            signUpRequest.getName(), signUpRequest.getUsername(), signUpRequest.getEmail());
        
        try {
            log.info("Validating registration request");
            // Validate input
            if (signUpRequest.getName() == null || signUpRequest.getName().trim().isEmpty()) {
                throw new AppException("Name cannot be empty");
            }
            
            if (signUpRequest.getUsername() == null || signUpRequest.getUsername().trim().isEmpty()) {
                throw new AppException("Username cannot be empty");
            }
            
            if (signUpRequest.getEmail() == null || signUpRequest.getEmail().trim().isEmpty()) {
                throw new AppException("Email cannot be empty");
            }
            
            if (signUpRequest.getPassword() == null || signUpRequest.getPassword().trim().isEmpty()) {
                throw new AppException("Password cannot be empty");
            }
            
            // Check if username is already taken
            if (userRepository.existsByUsername(signUpRequest.getUsername())) {
                log.warn("Registration failed - username already taken: {}", signUpRequest.getUsername());
                throw new AppException("Username is already taken!");
            }
            
            // Check if email is already in use
            if (userRepository.existsByEmail(signUpRequest.getEmail())) {
                log.warn("Registration failed - email already in use: {}", signUpRequest.getEmail());
                throw new AppException("Email is already in use!");
            }

            // Create user's account
            log.debug("Creating new user entity");
            try {
                User user = new User();
                user.setName(signUpRequest.getName());
                user.setUsername(signUpRequest.getUsername());
                user.setEmail(signUpRequest.getEmail());
                user.setPassword(passwordEncoder.encode(signUpRequest.getPassword()));
                user.setRoles(Collections.singleton(Role.ROLE_USER));

                log.debug("Saving user to database");
                User savedUser = userRepository.save(user);
                log.info("User registered successfully with ID: {}", savedUser.getId());
                
                // Verify the user was saved
                if (savedUser.getId() == null) {
                    log.error("Failed to save user - ID is null");
                    throw new AppException("Failed to save user");
                }
                
                return createSuccessResponse(savedUser);
                
            } catch (DataIntegrityViolationException e) {
                log.error("Database integrity violation: {}", e.getMessage(), e);
                throw new AppException("Username or email already exists");
            } catch (Exception e) {
                log.error("Error saving user: {}", e.getMessage(), e);
                throw new AppException("Failed to save user: " + e.getMessage());
            }
            
            // This code is unreachable due to the return in the try block above
            
        } catch (AppException e) {
            log.warn("Registration validation failed: {}", e.getMessage());
            throw e;
        } catch (Exception e) {
            log.error("Unexpected error during user registration: {}", e.getMessage(), e);
            throw new AppException("An unexpected error occurred during registration");
        }
    }

    public User getCurrentUser() {
        UserPrincipal userPrincipal = (UserPrincipal) SecurityContextHolder.getContext()
                .getAuthentication().getPrincipal();
        return userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new AppException("User not found"));
    }
}
