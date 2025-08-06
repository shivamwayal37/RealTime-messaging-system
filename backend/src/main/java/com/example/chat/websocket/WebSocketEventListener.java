package com.example.chat.websocket;

import com.example.chat.dto.MessageDto;
import com.example.chat.model.ChatMessage;
import com.example.chat.service.ChatService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

@Slf4j
@Component
public class WebSocketEventListener {

    private final SimpMessageSendingOperations messagingTemplate;
    private final ChatService chatService;

    public WebSocketEventListener(SimpMessageSendingOperations messagingTemplate, ChatService chatService) {
        this.messagingTemplate = messagingTemplate;
        this.chatService = chatService;
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String username = headerAccessor.getUser() != null ? headerAccessor.getUser().getName() : "anonymous";
        
        log.info("Received a new web socket connection from: {}", username);
        
        // Notify others about the new user
        MessageDto message = new MessageDto();
        message.setType(ChatMessage.MessageType.JOIN);
        message.setSenderId(username);
        message.setContent(username + " joined the chat");
        
        messagingTemplate.convertAndSend("/topic/public", message);
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        
        if (username != null) {
            log.info("User Disconnected: {}", username);
            
            // Notify others about user leaving
            MessageDto message = new MessageDto();
            message.setType(ChatMessage.MessageType.LEAVE);
            message.setSenderId(username);
            message.setContent(username + " left the chat");
            
            messagingTemplate.convertAndSend("/topic/public", message);
        }
    }
}
