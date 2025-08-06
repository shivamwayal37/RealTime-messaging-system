package com.example.chat.controller;

import com.example.chat.dto.MessageDto;
import com.example.chat.model.ChatMessage;
import com.example.chat.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;

@Slf4j
@RestController
@RequiredArgsConstructor
public class WebSocketController {

    private final SimpMessagingTemplate messagingTemplate;
    private final ChatService chatService;
    private final KafkaTemplate<String, MessageDto> kafkaTemplate;

    private static final String KAFKA_TOPIC = "chat-messages";

    @MessageMapping("/chat.sendMessage")
    public void sendMessage(@Payload MessageDto message, Principal principal) {
        try {
            // Set sender from authentication
            message.setSenderId(principal.getName());
            message.setStatus(ChatMessage.MessageStatus.DELIVERED);
            message.setTimestamp(java.time.LocalDateTime.now());
            
            // Save to database
            ChatMessage savedMessage = chatService.saveMessage(message);
            message.setId(savedMessage.getId());
            
            // Send to Kafka for processing
            kafkaTemplate.send(KAFKA_TOPIC, message);
            
            // Send to the receiver's private queue
            String destination = "/queue/private/" + message.getReceiverId();
            messagingTemplate.convertAndSendToUser(
                message.getReceiverId(),
                destination,
                message
            );
            
            log.info("Message sent to {}: {}", message.getReceiverId(), message.getContent());
            
        } catch (Exception e) {
            log.error("Error sending message: {}", e.getMessage(), e);
        }
    }

    @MessageMapping("/chat.addUser")
    public void addUser(@Payload MessageDto message, SimpMessageHeaderAccessor headerAccessor) {
        // Add username in web socket session
        if (headerAccessor.getSessionAttributes() != null) {
            headerAccessor.getSessionAttributes().put("username", message.getSenderName());
            log.info("User connected: {}", message.getSenderName());
        }
    }

    @MessageMapping("/chat/{chatId}/typing")
    public void typingStatus(
            @DestinationVariable String chatId,
            @Payload String username,
            Principal principal) {
        String typingMessage = username + " is typing...";
        messagingTemplate.convertAndSend(
                String.format("/topic/%s/typing", chatId),
                typingMessage);
    }
}
