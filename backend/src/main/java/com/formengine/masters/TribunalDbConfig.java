package com.formengine.masters;

import com.formengine.config.AppProperties;
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;

@Configuration
@ConditionalOnProperty(name = "app.tribunal.enabled", havingValue = "true")
public class TribunalDbConfig {

    private final AppProperties.Tribunal.Datasource datasource;

    public TribunalDbConfig(AppProperties appProperties) {
        this.datasource = appProperties.getTribunal().getDatasource();
    }

    @Bean("tribunalDataSource")
    public DataSource tribunalDataSource() {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(datasource.getUrl());
        config.setUsername(datasource.getUsername());
        config.setPassword(datasource.getPassword());
        config.setDriverClassName("org.postgresql.Driver");
        config.setMaximumPoolSize(5);
        config.setMinimumIdle(1);
        config.setConnectionTimeout(30000);
        config.setPoolName("TribunalHikariPool");
        return new HikariDataSource(config);
    }

    @Bean("tribunalJdbc")
    public JdbcTemplate tribunalJdbcTemplate() {
        return new JdbcTemplate(tribunalDataSource());
    }
}
