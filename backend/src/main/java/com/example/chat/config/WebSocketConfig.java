package com.example.chat.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Value("${app.websocket.endpoint}")
    private String websocketEndpoint;

    @Value("${app.websocket.broker.destination-prefix}")
    private String brokerDestinationPrefix;

    @Value("${app.websocket.app.destination-prefix}")
    private String applicationDestinationPrefix;

    @Value("${app.websocket.topic.public}")
    private String publicTopic;

    @Value("${app.websocket.topic.user}")
    private String userTopic;


    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker(
            brokerDestinationPrefix,
            publicTopic,
            userTopic
        );
        config.setApplicationDestinationPrefixes(applicationDestinationPrefix);
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint(websocketEndpoint)
               .setAllowedOriginPatterns("*")
               .withSockJS();
    }
}
