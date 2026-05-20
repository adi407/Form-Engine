package com.formengine;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class FormEngineApplication {

    public static void main(String[] args) {
        SpringApplication.run(FormEngineApplication.class, args);
    }
}
