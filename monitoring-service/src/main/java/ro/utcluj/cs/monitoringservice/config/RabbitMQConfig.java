package ro.utcluj.cs.monitoringservice.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.connection.CachingConnectionFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

@Configuration
public class RabbitMQConfig {

    @Value("${rabbitmq.sync.host}")
    private String syncHost;
    @Value("${rabbitmq.sync.port}")
    private int syncPort;
    @Value("${rabbitmq.sync.username}")
    private String syncUser;
    @Value("${rabbitmq.sync.password}")
    private String syncPass;

    @Value("${rabbitmq.data.host}")
    private String dataHost;
    @Value("${rabbitmq.data.port}")
    private int dataPort;
    @Value("${rabbitmq.data.username}")
    private String dataUser;
    @Value("${rabbitmq.data.password}")
    private String dataPass;

    @Value("${rabbitmq.exchange.sync}")
    private String syncExchange;

    @Value("${rabbitmq.exchange.ingest}")
    private String ingestExchange;

    @Value("${rabbitmq.queue.alerts}")
    private String alertsQueue;
    @Value("${rabbitmq.exchange.alerts}")
    private String alertsExchange;

    // ── Sync broker (rabbitmq-sync) ──────────────────────────────────────────

    @Primary
    @Bean(name = "syncConnectionFactory")
    public ConnectionFactory syncConnectionFactory() {
        CachingConnectionFactory cf = new CachingConnectionFactory(syncHost, syncPort);
        cf.setUsername(syncUser);
        cf.setPassword(syncPass);
        return cf;
    }

    @Bean(name = "syncRabbitAdmin")
    public RabbitAdmin syncRabbitAdmin(@Qualifier("syncConnectionFactory") ConnectionFactory cf) {
        return new RabbitAdmin(cf);
    }

    @Bean
    public FanoutExchange syncFanoutExchange() {
        return new FanoutExchange(syncExchange);
    }

    /**
     * Each replica gets its own sync queue bound to the fanout exchange.
     * This ensures ALL replicas receive every sync message (device created/updated),
     * so each replica's DeviceReference table stays up to date.
     * Queue name: sync.queue.monitoring-service.{replicaId}
     */
    @Bean
    public Queue syncQueueBean(int replicaId) {
        return QueueBuilder.durable("sync.queue.monitoring-service." + replicaId).build();
    }

    @Bean
    public Binding syncBinding(Queue syncQueueBean, FanoutExchange syncFanoutExchange) {
        return BindingBuilder.bind(syncQueueBean).to(syncFanoutExchange);
    }

    // Alerts exchange & queue on sync broker — chat-service listens here
    @Bean
    public FanoutExchange alertsFanoutExchange() {
        return new FanoutExchange(alertsExchange);
    }

    @Bean
    public Queue alertsQueueBean() {
        return QueueBuilder.durable(alertsQueue).build();
    }

    @Bean
    public Binding alertsBinding(Queue alertsQueueBean, FanoutExchange alertsFanoutExchange) {
        return BindingBuilder.bind(alertsQueueBean).to(alertsFanoutExchange);
    }

    @Bean(name = "syncListenerContainerFactory")
    public SimpleRabbitListenerContainerFactory syncListenerContainerFactory(
            @Qualifier("syncConnectionFactory") ConnectionFactory cf) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        factory.setConnectionFactory(cf);
        factory.setMessageConverter(messageConverter());
        return factory;
    }

    @Bean
    public RabbitTemplate rabbitTemplate(@Qualifier("syncConnectionFactory") ConnectionFactory cf) {
        RabbitTemplate template = new RabbitTemplate(cf);
        template.setMessageConverter(messageConverter());
        return template;
    }

    // ── Data broker (rabbitmq-data) — ingest queue per replica ───────────────

    @Bean(name = "dataConnectionFactory")
    public ConnectionFactory dataConnectionFactory() {
        CachingConnectionFactory cf = new CachingConnectionFactory(dataHost, dataPort);
        cf.setUsername(dataUser);
        cf.setPassword(dataPass);
        return cf;
    }

    @Bean(name = "dataRabbitAdmin")
    public RabbitAdmin dataRabbitAdmin(@Qualifier("dataConnectionFactory") ConnectionFactory cf) {
        return new RabbitAdmin(cf);
    }

    @Bean
    public DirectExchange ingestDirectExchange() {
        return new DirectExchange(ingestExchange);
    }

    /**
     * Each replica declares and consumes from its own ingest queue: ingest.queue.{replicaId}
     * The load balancer routes messages here via consistent hashing on deviceId.
     */
    @Bean
    public Queue ingestQueueBean(int replicaId) {
        return QueueBuilder.durable("ingest.queue." + replicaId).build();
    }

    @Bean
    public Binding ingestBinding(Queue ingestQueueBean, DirectExchange ingestDirectExchange) {
        return BindingBuilder.bind(ingestQueueBean).to(ingestDirectExchange).with(ingestQueueBean.getName());
    }

    @Bean(name = "dataListenerContainerFactory")
    public SimpleRabbitListenerContainerFactory dataListenerContainerFactory(
            @Qualifier("dataConnectionFactory") ConnectionFactory cf) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        factory.setConnectionFactory(cf);
        factory.setMessageConverter(messageConverter());
        return factory;
    }

    // ── Shared ───────────────────────────────────────────────────────────────

    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper();
    }

    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
