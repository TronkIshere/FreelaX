package com.misa.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

/** Golden figures of the Avalanche-rail tax certificate (20 USD x 25,729.72 = 514,594 VND taxable income). */
class TaxEngineServiceDecree117Test {

    private final TaxEngineService engine = taxable -> BigDecimal.ZERO;

    @Test
    void decree117WithholdsPit2AndVat5PercentRoundedToWholeVnd() {
        BigDecimal taxable = new BigDecimal("514594");
        assertThat(engine.calculateTaxWithheld(taxable, TaxScheme.DECREE_117_SERVICES)).isEqualByComparingTo("10292");
        assertThat(engine.calculateVatWithheld(taxable, TaxScheme.DECREE_117_SERVICES)).isEqualByComparingTo("25730");
    }

    @Test
    void noSchemeKeepsTheLegacyRateAndNoVat() {
        assertThat(engine.calculateTaxWithheld(new BigDecimal("514594"), null)).isEqualByComparingTo("0");
        assertThat(engine.calculateVatWithheld(new BigDecimal("514594"), null)).isNull();
    }
}
