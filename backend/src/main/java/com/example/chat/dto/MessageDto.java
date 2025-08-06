package com.example.chat.dto;

import com.example.chat.model.ChatMessage;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MessageDto {
    private String id;
    private String content;
    private String senderId;
    private String senderName;
    private String receiverId;
    private String chatId;
    private ChatMessage.MessageType type;
    private LocalDateTime timestamp;
    private ChatMessage.MessageStatus status;

    public static MessageDto fromChatMessage(ChatMessage message) {
        return MessageDto.builder()
                .id(message.getId())
                .content(message.getContent())
                .senderId(message.getSenderId())
                .senderName(message.getSenderName())
                .receiverId(message.getReceiverId())
                .chatId(message.getChatId())
                .type(message.getType())
                .timestamp(message.getTimestamp())
                .status(message.getStatus())
                .build();
    }
}
