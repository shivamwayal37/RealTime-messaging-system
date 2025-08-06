package com.example.chat.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "messages")
public class ChatMessage {
    @Id
    private String id;
    private String content;
    private String senderId;
    private String senderName;
    private String receiverId;
    private String chatId; // For group chats or direct messages
    private MessageType type;
    private LocalDateTime timestamp;
    private MessageStatus status;

    public enum MessageType {
        CHAT, JOIN, LEAVE, TYPING
    }

    public enum MessageStatus {
        SENT, DELIVERED, READ
    }
}
