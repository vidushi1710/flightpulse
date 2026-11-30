package com.flightpulse.backend.controller;

import java.util.Map;

import com.flightpulse.backend.service.PythonMlService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/airports")
public class AirportController {

    private final PythonMlService pythonMlService;

    public AirportController(PythonMlService pythonMlService) {
        this.pythonMlService = pythonMlService;
    }

    @GetMapping
    public Map<String, Object> getAirports() {
        return pythonMlService.getAirports();
    }
}
