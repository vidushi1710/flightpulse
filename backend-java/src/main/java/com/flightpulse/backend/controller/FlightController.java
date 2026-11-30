package com.flightpulse.backend.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.flightpulse.backend.entity.PredictionHistory;
import com.flightpulse.backend.repository.PredictionHistoryRepository;
import com.flightpulse.backend.service.PythonMlService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/flights")
public class FlightController {

    private final PythonMlService pythonMlService;
    private final PredictionHistoryRepository historyRepository;

    public FlightController(
            PythonMlService pythonMlService,
            PredictionHistoryRepository historyRepository) {
        this.pythonMlService = pythonMlService;
        this.historyRepository = historyRepository;
    }

    @GetMapping("/live")
    public Map<String, Object> getLiveFlights(
            @RequestParam(defaultValue = "JFK") String airport,
            @RequestParam(defaultValue = "10") int limit) {

        if (!airport.matches("(?i)[a-z]{3}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Airport must be a three-letter IATA code.");
        }

        if (limit < 1 || limit > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Limit must be between 1 and 100.");
        }

        return pythonMlService.getLiveFlights(airport.toUpperCase(), limit);
    }

    @PostMapping("/predict")
    public Map<String, Object> predictFlight(
            @RequestBody Map<String, Object> flightData) {

        Map<String, Object> result = pythonMlService.predictFlight(flightData);

        try {
            Double probability = Double.valueOf(
                    result.get("delay_percentage").toString());

            String risk = String.valueOf(result.get("risk_level"));

            String date = flightData.get("DATE") != null
                    ? String.valueOf(flightData.get("DATE"))
                    : LocalDateTime.now().toString();

            PredictionHistory entry = new PredictionHistory(
                    String.valueOf(flightData.get("ORIGIN_AIRPORT")),
                    String.valueOf(flightData.get("DESTINATION_AIRPORT")),
                    String.valueOf(flightData.get("AIRLINE")),
                    probability,
                    risk,
                    date
            );

            historyRepository.save(entry);
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Prediction succeeded but could not be saved to history.");
        }

        return result;
    }

    @GetMapping("/history")
    public List<PredictionHistory> getHistory() {
        return historyRepository.findTop30ByOrderByIdDesc();
    }

    @DeleteMapping("/history")
    public Map<String, String> clearHistory() {
        historyRepository.deleteAll();
        return Map.of("message", "Prediction history cleared.");
    }
}
