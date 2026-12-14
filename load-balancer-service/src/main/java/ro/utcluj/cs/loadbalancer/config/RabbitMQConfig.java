package ro.utcluj.cs.loadbalancer.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.connection.CachingConnectionFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import java.util.ArrayList;
import java.util.List;

@Configuration
public class RabbitMQConfig {

    @Value("${rabbitmq.data.host}")
    private String host;

    @Value("${rabbitmq.data.port}")
    private int port;

    @Value("${rabbitmq.data.username}")
    private String username;

    @Value("${rabbitmq.data.password}")
    private String password;

    @Value("${rabbitmq.queue.device-data}")
    private String deviceDataQueue;

    @Value("${rabbitmq.exchange.data}")
    private String dataExchange;

    @Value("${rabbitmq.exchange.ingest}")
    private String ingestExchange;

    @Value("${monitoring.replicas}")
    private int replicas;

    @Bean
    public ConnectionFactory connectionFactory() {
        CachingConnectionFactory factory = new CachingConnectionFactory(host, port);
        factory.setUsername(username);
        factory.setPassword(password);
        return factory;
    }

    @Bean
    @Primary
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
    public RabbitAdmin rabbitAdmin(ConnectionFactory connectionFactory) {
        return new RabbitAdmin(connectionFactory);
    }

    @Bean
    public Queue deviceDataQueue() {
        return QueueBuilder.durable(deviceDataQueue).build();
    }

    @Bean
    public FanoutExchange dataExchange() {
        return new FanoutExchange(dataExchange);
    }

    @Bean
    public Binding deviceDataBinding(Queue deviceDataQueue, FanoutExchange dataExchange) {
        return BindingBuilder.bind(deviceDataQueue).to(dataExchange);
    }

    // Direct exchange for routing to specific replica queues
    @Bean
    public DirectExchange ingestExchange() {
        return new DirectExchange(ingestExchange);
    }

    // Declare ingest.queue.1 ... ingest.queue.N at startup
    @Bean
    public List<Queue> ingestQueues(RabbitAdmin rabbitAdmin, DirectExchange ingestExchange) {
        List<Queue> queues = new ArrayList<>();
        for (int i = 1; i <= replicas; i++) {
            String queueName = "ingest.queue." + i;
            Queue queue = QueueBuilder.durable(queueName).build();
            rabbitAdmin.declareQueue(queue);
            rabbitAdmin.declareBinding(BindingBuilder.bind(queue).to(ingestExchange).with(queueName));
            queues.add(queue);
        }
        return queues;
    }

    @Bean
    public SimpleRabbitListenerContainerFactory rabbitListenerContainerFactory(ConnectionFactory connectionFactory) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        factory.setConnectionFactory(connectionFactory);
        factory.setMessageConverter(messageConverter());
        return factory;
    }
}
