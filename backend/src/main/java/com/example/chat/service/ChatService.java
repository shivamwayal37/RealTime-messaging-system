package com.example.chat.service;

import com.example.chat.dto.MessageDto;
import com.example.chat.model.ChatMessage;
import com.example.chat.repository.ChatMessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public ChatMessage saveMessage(MessageDto messageDto) {
        ChatMessage message = ChatMessage.builder()
                .content(messageDto.getContent())
                .senderId(messageDto.getSenderId())
                .senderName(messageDto.getSenderName())
                .receiverId(messageDto.getReceiverId())
                .chatId(messageDto.getChatId())
                .type(messageDto.getType())
                .timestamp(LocalDateTime.now())
                .status(ChatMessage.MessageStatus.DELIVERED)
                .build();
        
        return chatMessageRepository.save(message);
    }

    @Transactional(readOnly = true)
    public List<MessageDto> getChatMessages(String senderId, String recipientId) {
        return chatMessageRepository
                .findBySenderIdAndReceiverIdOrReceiverIdAndSenderIdOrderByTimestampAsc(
                        senderId, recipientId, senderId, recipientId)
                .stream()
                .map(MessageDto::fromChatMessage)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<MessageDto> getChatHistory(String chatId) {
        return chatMessageRepository.findByChatIdOrderByTimestampAsc(chatId)
                .stream()
                .map(MessageDto::fromChatMessage)
                .collect(Collectors.toList());
    }

    @Transactional
    public void updateMessageStatus(String messageId, ChatMessage.MessageStatus status) {
        chatMessageRepository.findById(messageId).ifPresent(message -> {
            message.setStatus(status);
            chatMessageRepository.save(message);
        });
    }

    @KafkaListener(topics = "chat-messages", groupId = "chat-group")
    public void consumeMessage(MessageDto message) {
        log.info("Consumed message: {}", message);
        // Additional processing can be done here
    }
}
