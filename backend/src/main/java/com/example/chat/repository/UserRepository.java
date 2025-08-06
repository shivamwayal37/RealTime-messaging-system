package com.example.chat.repository;

import com.example.chat.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    Boolean existsByUsername(String username);
    Boolean existsByEmail(String email);
    
    @Query("{'$or':[{'username':{$regex:?0,$options:'i'}},{'name':{$regex:?1,$options:'i'}}]}")
    List<User> findByUsernameContainingOrNameContainingIgnoreCase(String usernameQuery, String nameQuery);
}
