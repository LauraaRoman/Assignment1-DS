package ro.utcluj.cs.chatservice.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class ChatbotService {

    private static final Logger log = LoggerFactory.getLogger(ChatbotService.class);

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${gemini.api.url}")
    private String geminiApiUrl;

    private final WebClient webClient;

    private static final List<Rule> RULES = List.of(
        new Rule(List.of("hello", "hi", "hey", "buna", "salut"),
            "Hello! I'm the EMS support assistant. How can I help you today?"),
        new Rule(List.of("energy", "consumption", "kwh", "usage", "consum"),
            "You can view your energy consumption on the Energy Chart page. Select a date and device to see hourly usage."),
        new Rule(List.of("overconsumption", "limit", "exceeded", "alert", "depasit"),
            "When your device exceeds its hourly energy limit, you receive a real-time alert. You can adjust device limits in the Devices section."),
        new Rule(List.of("device", "add device", "new device", "dispozitiv"),
            "Devices are managed by administrators. Contact your admin to add or update devices assigned to your account."),
        new Rule(List.of("password", "parola", "change password", "reset"),
            "To change your password, please contact the system administrator. Self-service password reset is not yet available."),
        new Rule(List.of("account", "profile", "user", "cont"),
            "Your account details are managed by the administrator. Contact support if you need changes to your profile."),
        new Rule(List.of("chart", "graph", "vizualizare", "grafic"),
            "The Energy Chart shows hourly consumption for your devices. Navigate to the Energy tab and select a date to explore your data."),
        new Rule(List.of("simulator", "demo", "test data", "backfill"),
            "Demo data can be generated using the 'Fill Demo Data' button on the Energy Chart page. This simulates 24 hours of device readings."),
        new Rule(List.of("admin", "administrator"),
            "Administrators have full access to manage users and devices. If you need admin assistance, they will respond here shortly."),
        new Rule(List.of("logout", "sign out", "deconectare"),
            "To log out, click the Logout button in the top-right corner of the application."),
        new Rule(List.of("help", "ajutor", "support", "problem", "issue"),
            "I'm here to help! You can ask me about energy consumption, devices, your account, or any EMS feature. If I can't answer, an admin will assist you."),
        new Rule(List.of("bye", "goodbye", "la revedere", "ciao"),
            "Goodbye! Feel free to come back if you have any more questions.")
    );

    public ChatbotService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    public Optional<String> tryRuleBasedResponse(String message) {
        String lower = message.toLowerCase().trim();
        return RULES.stream()
                .filter(rule -> rule.keywords().stream().anyMatch(lower::contains))
                .map(Rule::response)
                .findFirst();
    }

    public String getAiResponse(String userMessage) {
        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            return "I'm sorry, I couldn't find an answer to your question. An administrator will assist you shortly.";
        }
        try {
            Map<String, Object> body = Map.of(
                "contents", List.of(Map.of(
                    "parts", List.of(Map.of(
                        "text", "You are a helpful customer support assistant for an Energy Management System. " +
                                "Answer concisely and helpfully. User message: " + userMessage
                    ))
                ))
            );
            Map<?, ?> response = webClient.post()
                    .uri(geminiApiUrl + "?key=" + geminiApiKey)
                    .header("Content-Type", "application/json")
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (response != null && response.containsKey("candidates")) {
                List<?> candidates = (List<?>) response.get("candidates");
                if (!candidates.isEmpty()) {
                    Map<?, ?> candidate = (Map<?, ?>) candidates.get(0);
                    Map<?, ?> content = (Map<?, ?>) candidate.get("content");
                    List<?> parts = (List<?>) content.get("parts");
                    Map<?, ?> part = (Map<?, ?>) parts.get(0);
                    return (String) part.get("text");
                }
            }
        } catch (Exception e) {
            log.error("Gemini API call failed: {}", e.getMessage());
        }
        return "I'm sorry, I couldn't find an answer to your question. An administrator will assist you shortly.";
    }

    public String getResponse(String message) {
        return tryRuleBasedResponse(message)
                .orElseGet(() -> getAiResponse(message));
    }

    private record Rule(List<String> keywords, String response) {}
}
