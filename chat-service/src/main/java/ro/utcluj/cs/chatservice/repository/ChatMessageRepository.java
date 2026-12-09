package ro.utcluj.cs.chatservice.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ro.utcluj.cs.chatservice.entity.ChatMessage;

import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {

    List<ChatMessage> findBySessionIdOrderByTimestampAsc(UUID sessionId);

    @Query("SELECT DISTINCT m.sessionId FROM ChatMessage m WHERE m.userId = :userId ORDER BY m.sessionId")
    List<UUID> findSessionIdsByUserId(@Param("userId") UUID userId);

    @Query("""
        SELECT m FROM ChatMessage m
        WHERE m.sessionId IN (
            SELECT DISTINCT m2.sessionId FROM ChatMessage m2
        )
        AND m.timestamp = (
            SELECT MAX(m3.timestamp) FROM ChatMessage m3 WHERE m3.sessionId = m.sessionId
        )
        ORDER BY m.timestamp DESC
    """)
    List<ChatMessage> findLatestMessagePerSession();

    @Query("SELECT DISTINCT m.sessionId FROM ChatMessage m")
    List<UUID> findAllDistinctSessionIds();

    @Query("SELECT m.userId FROM ChatMessage m WHERE m.sessionId = :sessionId ORDER BY m.timestamp ASC LIMIT 1")
    UUID findUserIdBySessionId(@Param("sessionId") UUID sessionId);
}
