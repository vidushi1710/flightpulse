package com.flightpulse.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.flightpulse.backend.entity.PredictionHistory;

public interface PredictionHistoryRepository
        extends JpaRepository<PredictionHistory, Long> {

    List<PredictionHistory> findTop30ByOrderByIdDesc();
}
