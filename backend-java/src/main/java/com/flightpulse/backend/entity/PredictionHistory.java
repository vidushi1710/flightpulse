package com.flightpulse.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "prediction_history")
public class PredictionHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String origin;
    private String destination;
    private String airline;
    private Double probability;
    private String risk;
    private String date;

    public PredictionHistory() {}

    public PredictionHistory(String origin, String destination,
            String airline, Double probability, String risk, String date) {
        this.origin = origin;
        this.destination = destination;
        this.airline = airline;
        this.probability = probability;
        this.risk = risk;
        this.date = date;
    }

    public Long getId() { return id; }
    public String getOrigin() { return origin; }
    public String getDestination() { return destination; }
    public String getAirline() { return airline; }
    public Double getProbability() { return probability; }
    public String getRisk() { return risk; }
    public String getDate() { return date; }
}
