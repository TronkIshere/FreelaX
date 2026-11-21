package com.freelax.avalanchegateway.signer;

import com.freelax.avalanchegateway.applicationException.EnvironmentErrorDefinitions;
import com.freelax.avalanchegateway.applicationException.EnvironmentGuardException;
import com.freelax.avalanchegateway.env.AvalancheEnvironment;
import java.io.File;
import java.math.BigInteger;
import java.util.EnumMap;
import org.bouncycastle.crypto.ec.CustomNamedCurves;
import org.web3j.crypto.Credentials;
import org.web3j.crypto.ECKeyPair;
import org.web3j.crypto.Keys;
import org.web3j.crypto.Sign;
import org.web3j.crypto.WalletUtils;
import org.web3j.utils.Numeric;

/**
 * Owner decision 2026-11-22 (M2 amended for this one case): the AUTHORIZATION signer on AVALANCHE_FUJI, loaded from an
 * encrypted keystore that the owner created and holds. It signs EIP-712 terms only; by D3 that role can never move funds,
 * resolve a dispute, pause or change roles. The gateway never generates, writes, logs or exposes the key; the keystore file
 * and its password come from the operator's environment and are never committed. No other role and no other environment.
 */
final class KeystoreAuthorizationSigner implements Signer {

    private static final BigInteger HALF_CURVE_ORDER = CustomNamedCurves.getByName("secp256k1").getN().shiftRight(1);
    static final long FUJI_CHAIN_ID = 43113;

    private final ECKeyPair keyPair;
    private final String address;

    private KeystoreAuthorizationSigner(ECKeyPair keyPair) {
        this.keyPair = keyPair;
        this.address = Keys.toChecksumAddress(Keys.getAddress(keyPair.getPublicKey()));
    }

    /** Builds a registry holding only this signer. Refused outside AVALANCHE_FUJI / 43113 or when the keystore cannot be opened. */
    static SignerRegistry registry(AvalancheEnvironment environment, long chainId, String keystorePath, String password) {
        if (environment != AvalancheEnvironment.AVALANCHE_FUJI || chainId != FUJI_CHAIN_ID) {
            throw new EnvironmentGuardException(EnvironmentErrorDefinitions.SIGNER_FORBIDDEN_ENVIRONMENT,
                    "the keystore authorization signer exists only in AVALANCHE_FUJI (43113); " + environment + " is refused");
        }
        if (keystorePath == null || keystorePath.isBlank() || password == null) {
            throw new EnvironmentGuardException(EnvironmentErrorDefinitions.SIGNER_FORBIDDEN_ENVIRONMENT,
                    "the keystore authorization signer needs a keystore path and a password");
        }
        Credentials credentials;
        try {
            credentials = WalletUtils.loadCredentials(password, new File(keystorePath));
        } catch (Exception e) {
            // the cause can name the file or the decryption failure; it never carries the key or the password
            throw new EnvironmentGuardException(EnvironmentErrorDefinitions.SIGNER_FORBIDDEN_ENVIRONMENT,
                    "the authorization keystore could not be opened (" + e.getClass().getSimpleName() + ")");
        }
        EnumMap<SignerRole, Signer> signers = new EnumMap<>(SignerRole.class);
        signers.put(SignerRole.AUTHORIZATION, new KeystoreAuthorizationSigner(credentials.getEcKeyPair()));
        return new SignerRegistry(signers);
    }

    @Override
    public SignerRole role() {
        return SignerRole.AUTHORIZATION;
    }

    @Override
    public String address() {
        return address;
    }

    @Override
    public AvalancheEnvironment environment() {
        return AvalancheEnvironment.AVALANCHE_FUJI;
    }

    @Override
    public long chainId() {
        return FUJI_CHAIN_ID;
    }

    @Override
    public Signature sign(byte[] digest32) {
        if (digest32 == null || digest32.length != 32) {
            throw new IllegalArgumentException("a signer signs exactly one 32-byte digest");
        }
        Sign.SignatureData data = Sign.signMessage(digest32, keyPair, false);
        if (Numeric.toBigInt(data.getS()).compareTo(HALF_CURVE_ORDER) > 0) {
            throw new IllegalStateException("produced a high-s signature, which contracts reject");
        }
        return new Signature(data.getR(), data.getS(), data.getV()[0] & 0xff);
    }

    @Override
    public String toString() {
        return "KeystoreAuthorizationSigner[address=" + address + ", environment=AVALANCHE_FUJI]";
    }
}
