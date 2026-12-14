package ro.utcluj.cs.chatservice.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.connection.CachingConnectionFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class RabbitMQConfig {

    @Value("${rabbitmq.sync.host}")
    private String host;

    @Value("${rabbitmq.sync.port}")
    private int port;

    @Value("${rabbitmq.sync.username}")
    private String username;

    @Value("${rabbitmq.sync.password}")
    private String password;

    @Value("${rabbitmq.queue.alerts}")
    private String alertsQueue;

    @Value("${rabbitmq.exchange.alerts}")
    private String alertsExchange;

    @Bean
    public ConnectionFactory connectionFactory() {
        CachingConnectionFactory factory = new CachingConnectionFactory(host, port);
        factory.setUsername(username);
        factory.setPassword(password);
        return factory;
    }

    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper();
    }

    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(messageConverter());
        return template;
    }

    @Bean
    public Queue alertsQueue() {
        return QueueBuilder.durable(alertsQueue).build();
    }

    @Bean
    public FanoutExchange alertsExchange() {
        return new FanoutExchange(alertsExchange);
    }

    @Bean
    public Binding alertsBinding(Queue alertsQueue, FanoutExchange alertsExchange) {
        return BindingBuilder.bind(alertsQueue).to(alertsExchange);
    }

    @Bean
    public SimpleRabbitListenerContainerFactory rabbitListenerContainerFactory(ConnectionFactory connectionFactory) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        factory.setConnectionFactory(connectionFactory);
        factory.setMessageConverter(messageConverter());
        return factory;
    }

    @Bean
    public WebClient.Builder webClientBuilder() {
        return WebClient.builder();
    }
}
