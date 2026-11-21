package com.freelax.avalanchegateway.config;

import com.freelax.avalanchegateway.applicationException.EnvironmentErrorDefinitions;
import com.freelax.avalanchegateway.applicationException.EnvironmentGuardException;
import com.freelax.avalanchegateway.contract.DeploymentHolder;
import com.freelax.avalanchegateway.env.EnvironmentGuard;
import com.freelax.avalanchegateway.signer.DevSignerFactory;
import com.freelax.avalanchegateway.signer.SignerRegistry;
import com.freelax.avalanchegateway.signer.SignerRole;
import com.freelax.avalanchegateway.startup.EnvironmentStartupValidator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SignerConfig {

    private static final Logger log = LoggerFactory.getLogger(SignerConfig.class);

    /** Exists only when explicitly enabled. Enabling it outside LOCAL_SIMULATION aborts startup before any network call. */
    @Bean
    @ConditionalOnProperty(name = "avalanche.signers.enabled", havingValue = "true")
    SignerRegistry signerRegistry(AvalancheProperties properties, EnvironmentStartupValidator validator) {
        EnvironmentGuard.requireSignerEnvironment(properties.environment());
        SignerRegistry registry = DevSignerFactory.createRegistry(validator.validated());
        log.info("Ephemeral development signers created for LOCAL_SIMULATION (in memory only, never persisted): {}",
                registry.addresses());
        return registry;
    }

    /**
     * Owner decision 2026-11-22 (M2 amended for this case only): on AVALANCHE_FUJI, an AUTHORIZATION-only signer from the owner's
     * encrypted keystore. Any other environment aborts startup; the address must be the manifest's authSigner. Never together
     * with the development signers (both would be a SignerRegistry), and never a transaction-sending role.
     */
    @Bean
    @ConditionalOnProperty(name = "avalanche.fuji-authorization.enabled", havingValue = "true")
    SignerRegistry fujiAuthorizationRegistry(AvalancheProperties properties, EnvironmentStartupValidator validator,
                                             org.springframework.core.env.Environment env, ObjectProvider<DeploymentHolder> deployment) {
        if (Boolean.parseBoolean(env.getProperty("avalanche.signers.enabled", "false"))) {
            throw new EnvironmentGuardException(EnvironmentErrorDefinitions.SIGNER_FORBIDDEN_ENVIRONMENT,
                    "development signers and the Fuji authorization keystore are mutually exclusive");
        }
        SignerRegistry registry = DevSignerFactory.fujiAuthorizationRegistry(validator.validated(),
                env.getProperty("avalanche.fuji-authorization.keystore-path"), env.getProperty("avalanche.fuji-authorization.keystore-password"));
        String address = registry.get(SignerRole.AUTHORIZATION).address();
        DeploymentHolder holder = deployment.getIfAvailable();
        if (holder != null && holder.deployment() != null && !address.equalsIgnoreCase(holder.deployment().manifest().authSigner())) {
            throw new EnvironmentGuardException(EnvironmentErrorDefinitions.SIGNER_FORBIDDEN_ENVIRONMENT,
                    "the keystore address is not the manifest's authSigner");
        }
        log.info("Fuji AUTHORIZATION signer loaded from the operator keystore (key never logged or persisted): {}", address);
        return registry;
    }
}
