package com.example.chat.controller;

import com.example.chat.dto.MessageDto;
import com.example.chat.model.ChatMessage;
import com.example.chat.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/messages/{senderId}/{recipientId}")
    public ResponseEntity<List<MessageDto>> getChatMessages(
            @PathVariable String senderId,
            @PathVariable String recipientId) {
        return ResponseEntity.ok(chatService.getChatMessages(senderId, recipientId));
    }

    @GetMapping("/messages/{chatId}")
    public ResponseEntity<List<MessageDto>> getChatHistory(@PathVariable String chatId) {
        return ResponseEntity.ok(chatService.getChatHistory(chatId));
    }

    @PutMapping("/messages/{messageId}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable String messageId,
            @AuthenticationPrincipal UserDetails userDetails) {
        chatService.updateMessageStatus(messageId, ChatMessage.MessageStatus.READ);
        return ResponseEntity.ok().build();
    }
}
