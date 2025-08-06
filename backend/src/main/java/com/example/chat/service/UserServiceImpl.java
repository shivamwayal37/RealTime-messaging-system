package com.example.chat.service;

import com.example.chat.dto.UserProfile;
import com.example.chat.exception.ResourceNotFoundException;
import com.example.chat.model.User;
import com.example.chat.repository.UserRepository;
import com.example.chat.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;

    @Override
    public UserProfile getCurrentUserProfile(UserPrincipal currentUser) {
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUser.getId()));
        return mapToProfile(user);
    }

    @Override
    public List<UserProfile> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToProfile)
                .collect(Collectors.toList());
    }

    @Override
    public UserProfile getUserProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));
        return mapToProfile(user);
    }

    @Override
    public List<UserProfile> searchUsers(String query) {
        return userRepository.findByUsernameContainingOrNameContainingIgnoreCase(query, query).stream()
                .map(this::mapToProfile)
                .collect(Collectors.toList());
    }

    private UserProfile mapToProfile(User user) {
        return UserProfile.builder()
                .id(user.getId())
                .name(user.getName())
                .username(user.getUsername())
                .email(user.getEmail())
                .profilePicture(user.getProfilePicture())
                .build();
    }
}
