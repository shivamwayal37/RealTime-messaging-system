package com.example.chat.service;

import com.example.chat.dto.UserProfile;
import com.example.chat.security.UserPrincipal;

import java.util.List;

public interface UserService {
    UserProfile getCurrentUserProfile(UserPrincipal currentUser);
    List<UserProfile> getAllUsers();
    UserProfile getUserProfile(String username);
    List<UserProfile> searchUsers(String query);
}
