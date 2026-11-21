package com.freelax.avalanchegateway.config;

import com.freelax.avalanchegateway.alert.OperatorAlertMonitor;
import com.freelax.avalanchegateway.chain.ChainClient;
import com.freelax.avalanchegateway.repository.TxRepository;
import com.freelax.avalanchegateway.service.GatewayStatusService;
import com.freelax.avalanchegateway.startup.ValidatedEnvironment;
import com.freelax.avalanchegateway.tx.SecondaryProvider;
import java.time.Clock;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Upgrade item 8: operator alerts, opt-in. Transaction checks need {@code avalanche.tx.enabled}; the rest work without it. */
@Configuration
@ConditionalOnProperty(name = "avalanche.alerts.enabled", havingValue = "true")
public class AlertConfig {

    @Bean(initMethod = "start", destroyMethod = "close")
    OperatorAlertMonitor operatorAlertMonitor(AlertProperties properties, ValidatedEnvironment validatedEnvironment,
                                              ObjectProvider<TxRepository> txRepository, GatewayStatusService statusService,
                                              ChainClient chainClient, ObjectProvider<SecondaryProvider> secondaryProvider,
                                              ObjectProvider<Clock> clock) {
        SecondaryProvider secondary = secondaryProvider.getIfAvailable();
        return new OperatorAlertMonitor(properties, validatedEnvironment, txRepository.getIfAvailable(), statusService, chainClient,
                secondary == null ? null : secondary.client(), clock.getIfAvailable(Clock::systemUTC));
    }
}
